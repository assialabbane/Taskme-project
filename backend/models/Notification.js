const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['assignment', 'delegation', 'modification', 'response', 'info', 'alert'], default: 'info' },
    link: { type: String }, // Optional link to task or page
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' }, // Reference to related task
    relatedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Other users involved
    metadata: { type: mongoose.Schema.Types.Mixed }, // Additional context (taskName, actionType, etc.)
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', notificationSchema);
