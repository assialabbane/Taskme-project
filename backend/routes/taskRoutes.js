const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const User = require('../models/User');
const { sendEmail } = require('../services/emailService');
const History = require('../models/History');

const authorize = require('../middlewares/authorize');

// Récupérer toutes les tâches (Tout le monde connecté peut voir ?) -> OUI
// Récupérer toutes les tâches (Filtré pour les auditeurs)
router.get('/', authorize(), async (req, res, next) => {
  try {
    let query = {};

    // Si l'utilisateur est un simple auditeur ("user"), on filtre
    // pour ne renvoyer que les tâches où il est dans "assignedTo"
    if (req.user.role === 'user') {
      query = { assignedTo: req.user.userId };
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'username grade') // Populate username and grade
      .populate('delegation.targetUser', 'username'); // Populate delegatee name

    res.json({ success: true, data: tasks });
  } catch (err) {
    next(err);
  }
});

// Récupérer une tâche par ID
router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'username grade')
      .populate('delegation.targetUser', 'username');
    if (!task) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      return next(err);
    }
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
});

// Créer une nouvelle tâche (Admin/Coordinator Only)
router.post('/', authorize(['coordinateur', 'superAdmin']), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.body;
    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({ success: false, message: 'La date de début doit être strictement antérieure à la date de fin.' });
    }
    const newTask = new Task(req.body);
    await newTask.save();
    res.status(201).json({ success: true, data: newTask });
  } catch (err) {
    next(err);
  }
});

// Mettre à jour une tâche (Admin/Coordinator Only)
router.put('/:id', authorize(['coordinateur', 'superAdmin']), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.body;
    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({ success: false, message: 'La date de début doit être strictement antérieure à la date de fin.' });
    }

    let updatedTask = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('assignedTo', 'username grade')
      .populate('delegation.targetUser', 'username');

    if (!updatedTask) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      return next(err);
    }

    // Ensure we send back an object with an 'id' field as expected by the frontend mapping
    const taskData = updatedTask.toObject();
    taskData.id = taskData._id;

    res.json({ success: true, data: taskData });

    // Send notifications to assignees if task is modified
    if (updatedTask.assignedTo && updatedTask.assignedTo.length > 0) {
      const notificationService = require('../services/notificationService');
      await notificationService.createNotification({
        userIds: updatedTask.assignedTo,
        message: `La tâche "${updatedTask.taskName}" a été modifiée`,
        type: 'modification',
        link: `/tasks/${updatedTask._id}`,
        taskId: updatedTask._id,
        metadata: { taskName: updatedTask.taskName, action: 'modification' },
        emailSubject: 'Modification de tâche - TaskMe',
        emailText: `La tâche "${updatedTask.taskName}" a été modifiée. Connectez-vous pour voir les changements.`,
        emailHtml: `<p>Bonjour,</p><p>La tâche <strong>${updatedTask.taskName}</strong> a été mise à jour.</p><p><a href="http://localhost:3000/tasks">Voir les changements</a></p>`,
        io: req.io
      });
    }
  } catch (err) {
    next(err);
  }
});

// Supprimer une tâche (Admin/Coordinator Only)
router.delete('/:id', authorize(['coordinateur', 'superAdmin']), async (req, res, next) => {
  try {
    const deletedTask = await Task.findByIdAndDelete(req.params.id);
    if (!deletedTask) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      return next(err);
    }
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
});




const pdfService = require('../services/pdfService');

// ... (other routes)

// GET /api/tasks/:id/pdf
router.get('/:id/pdf', authorize(['user', 'coordinateur', 'superAdmin']), async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('assignedTo');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Autoriser si l'utilisateur est coordinateur/admin OU s'il est affecté à la tâche
    const isAssigned = task.assignedTo.some(u => u._id.toString() === req.user.userId);
    const isSpecialRole = ['coordinateur', 'superAdmin'].includes(req.user.role);

    if (!isAssigned && !isSpecialRole) {
      return res.status(403).json({ message: 'Accès refusé. Vous n\'êtes pas affecté à cette tâche.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=dossier_${task.taskName}.pdf`);

    pdfService.generateAdministrativeFile(task, res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
