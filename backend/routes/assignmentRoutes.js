const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const User = require('../models/User');
const dayjs = require('dayjs');
const History = require('../models/History');
const Notification = require('../models/Notification');
const mongoose = require('mongoose');
const authorize = require('../middlewares/authorize');
const selectionService = require('../services/selectionService');
const aiService = require('../services/aiService');
const { sendEmail } = require('../services/emailService');
const notificationService = require('../services/notificationService');


// Helper: Check for time overlap
// Returns true if there is an overlap
const checkOverlap = async (userId, startDate, endDate, excludeTaskId = null) => {
    const query = {
        assignedTo: userId,
        taskStatus: { $ne: 'terminée' }, // Ignorer les tâches terminées ? (Spec: "périodes interférées" -> on suppose tâches actives)
        $or: [
            { startDate: { $lt: endDate }, endDate: { $gt: startDate } } // Overlap logic
        ]
    };
    if (excludeTaskId) {
        query._id = { $ne: excludeTaskId };
    }
    const conflictingTask = await Task.findOne(query);
    return !!conflictingTask;
};

// 1. Manuel Assignment
// PUT /api/assignments/:taskId/assign
router.put('/:taskId/assign', authorize(['coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { userIds, justification } = req.body; // array of IDs
        const { taskId } = req.params;

        const task = await Task.findById(taskId);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return res.status(400).json({ message: 'Veuillez sélectionner au moins un auditeur.' });
        }

        if (userIds.length > task.places) {
            return res.status(400).json({ message: `Trop d'auditeurs sélectionnés. Places disponibles: ${task.places}` });
        }

        // Check availability for all
        for (const userId of userIds) {
            const isOverlap = await checkOverlap(userId, task.startDate, task.endDate, taskId);
            if (isOverlap) {
                const user = await User.findById(userId);
                return res.status(400).json({ message: `L'auditeur ${user?.username || userId} a déjà une tâche sur cette période.` });
            }
        }

        task.assignedTo = userIds;
        // If mode is provided (e.g., confirming a semi-auto proposal), use it. Otherwise default to manual.
        if (req.body.mode) task.mode = req.body.mode;
        else if (!task.mode) task.mode = 'manuel'; // Fallback if not set

        task.taskStatus = 'distribuée';
        task.assignedAt = Date.now();
        task.assignmentJustification = justification;
        await task.save();

        // Fetch usernames for history logging
        const assignedUsers = await User.find({ _id: { $in: userIds } }, 'username');
        const assignedUsernames = assignedUsers.map(u => u.username).join(', ');

        const historyAction = task.mode === 'auto' ? 'assignment_auto' : 'assignment_manual';
        const historyDetails = task.mode === 'auto' || task.mode === 'semi-auto'
            ? `Algorithm Report: ${justification}. Assigned to: ${assignedUsernames}`
            : `Manual Assignment. Assigned to: ${assignedUsernames}. Justification: ${justification}`;

        await History.create({
            task: task._id,
            user: req.user.userId,
            action: historyAction,
            details: historyDetails
        });

        // Notifications
        for (const userId of userIds) {
            const notif = await Notification.create({
                user: userId,
                message: `Vous avez été affecté à la tâche: ${task.taskName}`,
                type: 'assignment',
                link: `/tasks/${task._id}`
            });
            if (req.io) req.io.to(userId).emit('notification', notif);

            // Email Notification
            const user = await User.findById(userId);
            if (user && user.email) {
                await sendEmail(
                    user.email,
                    'Nouvelle affectation de tâche - TaskMe',
                    `Vous avez été affecté à la tâche "${task.taskName}". Connectez-vous pour voir les détails.`,
                    `<p>Bonjour ${user.username},</p><p>Vous avez été affecté à la tâche <strong>${task.taskName}</strong>.</p><p><a href="http://localhost:5000/api/tasks/${task._id}/pdf">Télécharger mon dossier de mission (PDF)</a></p>`
                );
            }
        }

        res.json({ success: true, data: task });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. Semi-Automated Proposal
// GET /api/assignments/:taskId/propose
router.get('/:taskId/propose', authorize(['coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { taskId } = req.params;
        console.log(`[ASSIGNMENT] Requesting Algo proposal for task: ${taskId}`);
        const result = await selectionService.findBestAuditors(taskId);

        res.json({
            success: true,
            data: result.users.map((u, i) => ({
                user: u,
                score: 100 - (i * 10),
                reason: result.justification.split(';')[i] || result.justification
            })),
            systemJustification: result.justification
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2.5 Automated (IA) Proposal
// GET /api/assignments/:taskId/propose-ai
router.get('/:taskId/propose-ai', authorize(['coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { taskId } = req.params;
        console.log(`[ASSIGNMENT] Requesting AI proposal for task: ${taskId}`);
        const result = await aiService.findBestCandidatesIA(taskId);

        res.json({
            success: true,
            data: result.users.map((u, i) => ({
                user: u,
                score: 100 - (i * 5),
                reason: result.justification.split('|')[i] || result.justification
            })),
            systemJustification: result.justification
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


// 3. Respond to Assignment (Auditor Action)
router.put('/:taskId/response', authorize(['user', 'coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { taskId } = req.params;
        const { status, justification } = req.body;

        if (!['acceptée', 'refusée'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status.' });
        }

        if (status === 'refusée' && !justification) {
            return res.status(400).json({ message: 'Motif de refus obligatoire.' });
        }

        const task = await Task.findById(taskId);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        if (!task.assignedTo || !task.assignedTo.includes(req.user.userId)) {
            return res.status(403).json({ message: 'Not your task.' });
        }

        const respondingUser = await User.findById(req.user.userId);

        task.taskStatus = status;
        if (status === 'refusée') {
            task.refusalReason = justification;
        }

        await task.save();

        await History.create({
            task: task._id,
            user: req.user.userId,
            action: status === 'acceptée' ? 'response_accepted' : 'response_refused',
            details: `Task status changed to ${status}. ${justification ? 'Reason: ' + justification : ''}`
        });

        // Notify coordinators of the response
        const responseMessage = status === 'acceptée'
            ? `${respondingUser.username} a accepté la tâche "${task.taskName}"`
            : `${respondingUser.username} a refusé la tâche "${task.taskName}"${justification ? ': ' + justification : ''}`;

        await notificationService.notifyCoordinators(
            responseMessage,
            'response',
            {
                link: `/tasks/${task._id}`,
                taskId: task._id,
                relatedUsers: [req.user.userId],
                metadata: { taskName: task.taskName, action: status, username: respondingUser.username },
                emailSubject: `Réponse à une affectation - TaskMe`,
                emailText: responseMessage,
                emailHtml: `<p>Bonjour,</p><p>${responseMessage}</p><p><a href="http://localhost:3000/tasks">Voir la tâche</a></p>`
            },
            req.io
        );

        res.json({ success: true, data: task });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Delegate Task (Simplified for first user in array for now, or specific)
router.put('/:taskId/delegate', authorize(['user', 'coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { taskId } = req.params;
        const { targetUserId } = req.body;

        const task = await Task.findById(taskId);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        if (!task.assignedTo.includes(req.user.userId)) {
            return res.status(403).json({ message: 'Not your task to delegate.' });
        }

        const targetUser = await User.findById(targetUserId);
        if (!targetUser) return res.status(404).json({ message: 'Target user not found' });

        task.delegation = {
            targetUser: targetUserId,
            fromUser: req.user.userId,
            status: 'pending',
            delegatedAt: Date.now()
        };

        task.taskStatus = 'en délégation';
        await task.save();

        await History.create({
            task: task._id,
            user: req.user.userId,
            action: 'delegation_request',
            details: `Delegated to ${targetUser.username}`
        });

        const notif = await Notification.create({
            user: targetUserId,
            message: `Demande de délégation pour la tâche: ${task.taskName}`,
            type: 'delegation',
            link: `/tasks/${task._id}`
        });
        if (req.io) req.io.to(targetUserId).emit('notification', notif);

        // Email Notification to Target
        if (targetUser.email) {
            await sendEmail(
                targetUser.email,
                'Demande de délégation - TaskMe',
                `On vous a proposé une délégation pour la tâche "${task.taskName}".`,
                `<p>Bonjour ${targetUser.username},</p><p>L'auditeur initial souhaite vous déléguer la tâche <strong>${task.taskName}</strong>.</p><p><a href="http://localhost:5000/api/tasks/${task._id}/pdf">Consulter le dossier de mission (PDF)</a></p><p>Veuillez accepter ou refuser dans votre espace.</p>`
            );
        }

        res.json({ success: true, message: 'Delegation requested', data: task });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Respond to Delegation
router.put('/:taskId/delegate-response', authorize(['user', 'coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { taskId } = req.params;
        const { status } = req.body;

        const task = await Task.findById(taskId);
        if (!task || !task.delegation || task.delegation.targetUser.toString() !== req.user.userId) {
            return res.status(403).json({ message: 'Not delegated to you.' });
        }

        const originalAssigneeId = task.delegation.fromUser;
        const respondingUser = await User.findById(req.user.userId);

        if (status === 'accepted') {
            // Replace original user with target user in assignedTo array
            const index = task.assignedTo.indexOf(task.delegation.fromUser);
            if (index > -1) {
                task.assignedTo[index] = req.user.userId;
            } else {
                task.assignedTo.push(req.user.userId);
            }
            task.assignedAt = Date.now();
            task.taskStatus = 'acceptée';
            task.delegation = undefined;
        } else {
            task.taskStatus = 'refusée';
            task.refusalReason = "Délégation refusée par l'auditeur proposé.";
            if (task.delegation) task.delegation.status = 'refused';
        }

        await task.save();

        await History.create({
            task: task._id,
            user: req.user.userId,
            action: `delegation_${status}`,
            details: `Delegation ${status}`
        });

        // Notify original assignee of delegation response
        const delegationMessage = status === 'accepted'
            ? `${respondingUser.username} a accepté la délégation de la tâche "${task.taskName}"`
            : `${respondingUser.username} a refusé la délégation de la tâche "${task.taskName}"`;

        await notificationService.createNotification({
            userIds: originalAssigneeId,
            message: delegationMessage,
            type: 'delegation',
            link: `/tasks/${task._id}`,
            taskId: task._id,
            relatedUsers: [req.user.userId],
            metadata: { taskName: task.taskName, action: `delegation_${status}`, username: respondingUser.username },
            emailSubject: 'Réponse à une délégation - TaskMe',
            emailText: delegationMessage,
            emailHtml: `<p>Bonjour,</p><p>${delegationMessage}</p><p><a href="http://localhost:3000/tasks">Voir la tâche</a></p>`,
            io: req.io
        });

        res.json({ success: true, data: task });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 4. (Renamed) Automated Selection Proposal logic is handled in service for semi-auto
// The automated validation/invalidation routes have been removed.

module.exports = router;
