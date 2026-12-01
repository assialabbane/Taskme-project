const cron = require('node-cron');
const Task = require('../models/Task');
const History = require('../models/History');
const Notification = require('../models/Notification');
const User = require('../models/User'); // Import User model
const { sendEmail } = require('../services/emailService');
const notificationService = require('../services/notificationService');
const dayjs = require('dayjs');

// Configurer le job pour s'exécuter toutes les heures
// Pour tester plus rapidement, vous pouvez changer '0 * * * *' par '* * * * *' (toutes les minutes)
const startCronJobs = (io) => {
    console.log('Initialisation des tâches planifiées (Cron)...');

    cron.schedule('0 * * * *', async () => {
        console.log(`[CRON] Exécution de la validation automatique... ${new Date().toISOString()}`);

        try {
            const twentyFourHoursAgo = dayjs().subtract(24, 'hour').toDate();

            // 1. Auto-Accept: Tâches distribuées depuis > 24h
            const tasksToAutoAccept = await Task.find({
                taskStatus: 'distribuée',
                assignedAt: { $lt: twentyFourHoursAgo }
            });

            for (const task of tasksToAutoAccept) {
                console.log(`[CRON] Auto-accepting task ${task._id}`);
                task.taskStatus = 'acceptée';
                task.systemJustification = (task.systemJustification || '') + " [Auto-acceptée après 24h]";
                await task.save();

                // History
                await History.create({
                    task: task._id,
                    action: 'auto_accepted',
                    details: 'Tâche acceptée automatiquement après 24h sans réponse.'
                });

                // Notify assignees about auto-acceptance
                if (task.assignedTo && task.assignedTo.length > 0) {
                    await notificationService.createNotification({
                        userIds: task.assignedTo,
                        message: `La tâche "${task.taskName}" a été acceptée automatiquement (délai de 24h écoulé)`,
                        type: 'info',
                        link: `/tasks/${task._id}`,
                        taskId: task._id,
                        metadata: { taskName: task.taskName, action: 'auto_accepted' },
                        emailSubject: 'Validation automatique - TaskMe',
                        emailText: `Votre tâche "${task.taskName}" a été validée automatiquement (délai 24h).`,
                        emailHtml: `<p>Bonjour,</p><p>La tâche <strong>${task.taskName}</strong> a été acceptée automatiquement car le délai de 24h est écoulé.</p><p><a href="http://localhost:3000/tasks">Voir la tâche</a></p>`,
                        io
                    });
                }
            }

            // 2. Delegation Timeout: Tâches en délégation depuis > 24h
            // Si le délégué ne répond pas, la délégation est annulée et la tâche est REFUSÉE par l'auditeur initial (selon spec ?)
            // Spec: "À défaut de confirmation de la part de l’auditeur désigné, la tâche est considérée comme refusée par l’auditeur initial."

            const tasksToTimeoutDelegation = await Task.find({
                taskStatus: 'en délégation',
                'delegation.status': 'pending',
                'delegation.delegatedAt': { $lt: twentyFourHoursAgo }
            });

            for (const task of tasksToTimeoutDelegation) {
                console.log(`[CRON] Delegation timeout for task ${task._id}`);

                // Update task status to Refused
                task.taskStatus = 'refusée';
                task.refusalReason = "Délai de délégation expiré (24h). Considéré comme refus par l'auditeur initial.";

                // Update delegation status
                if (task.delegation) {
                    task.delegation.status = 'refused';
                }

                await task.save();

                await History.create({
                    task: task._id,
                    action: 'delegation_timeout',
                    details: 'Délai de réponse à la délégation dépassé (24h). Tâche refusée.'
                });

                // Notify Initial Auditor about delegation timeout
                if (task.delegation && task.delegation.fromUser) {
                    await notificationService.createNotification({
                        userIds: task.delegation.fromUser,
                        message: `Délai de délégation dépassé pour la tâche "${task.taskName}". La tâche a été marquée comme refusée.`,
                        type: 'alert',
                        link: `/tasks/${task._id}`,
                        taskId: task._id,
                        metadata: { taskName: task.taskName, action: 'delegation_timeout' },
                        emailSubject: 'Échec de délégation - TaskMe',
                        emailText: `Le délai de délégation pour "${task.taskName}" a expiré. Tâche refusée.`,
                        emailHtml: `<p>Bonjour,</p><p>La délégation proposée pour la tâche <strong>${task.taskName}</strong> n'a pas reçu de réponse dans les 24h. La tâche est considérée comme refusée.</p><p><a href="http://localhost:3000/tasks">Voir la tâche</a></p>`,
                        io
                    });
                }
            }

        } catch (err) {
            console.error('[CRON] Erreur lors de l\'exécution du cron:', err);
        }
    });
};

module.exports = startCronJobs;
