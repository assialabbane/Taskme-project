const Notification = require('../models/Notification');
const { sendEmail } = require('./emailService');
const User = require('../models/User');

/**
 * Creates a notification and sends it via web (Socket.IO) and email
 * @param {Object} options - Notification options
 * @param {String|Array} options.userIds - User ID(s) to notify
 * @param {String} options.message - Notification message
 * @param {String} options.type - Type: 'assignment', 'delegation', 'modification', 'response', 'info', 'alert'
 * @param {String} options.link - Optional link to navigate to
 * @param {String} options.taskId - Optional task reference
 * @param {Array} options.relatedUsers - Optional array of related user IDs
 * @param {Object} options.metadata - Optional additional context
 * @param {String} options.emailSubject - Email subject line
 * @param {String} options.emailText - Plain text email content
 * @param {String} options.emailHtml - HTML email content
 * @param {Object} options.io - Socket.IO instance
 */
const createNotification = async (options) => {
    const {
        userIds,
        message,
        type = 'info',
        link,
        taskId,
        relatedUsers,
        metadata,
        emailSubject,
        emailText,
        emailHtml,
        io
    } = options;

    // Ensure userIds is an array
    const users = Array.isArray(userIds) ? userIds : [userIds];

    const notifications = [];

    for (const userId of users) {
        try {
            // Create notification in database
            const notif = await Notification.create({
                user: userId,
                message,
                type,
                link,
                task: taskId,
                relatedUsers,
                metadata
            });

            notifications.push(notif);

            // Emit real-time notification via Socket.IO
            if (io) {
                io.to(userId.toString()).emit('notification', notif);
                console.log(`[NotificationService] Socket notification sent to user ${userId}`);
            }

            // Send email notification
            if (emailSubject && (emailText || emailHtml)) {
                const user = await User.findById(userId);
                if (user && user.email) {
                    await sendEmail(
                        user.email,
                        emailSubject,
                        emailText || message,
                        emailHtml || `<p>${message}</p><p><a href="http://localhost:5000/api/tasks/${taskId}/pdf">Consulter le dossier PDF</a></p>`
                    );
                    console.log(`[NotificationService] Email sent to ${user.email}`);
                }
            }
        } catch (error) {
            console.error(`[NotificationService] Error creating notification for user ${userId}:`, error);
        }
    }

    return notifications;
};

/**
 * Notify coordinators and super admins
 * @param {String} message - Notification message
 * @param {String} type - Notification type
 * @param {Object} options - Additional options (link, taskId, etc.)
 * @param {Object} io - Socket.IO instance
 */
const notifyCoordinators = async (message, type, options = {}, io) => {
    try {
        const coordinators = await User.find({
            role: { $in: ['coordinateur', 'superAdmin'] },
            active: { $ne: false }
        });

        const coordinatorIds = coordinators.map(c => c._id);

        if (coordinatorIds.length > 0) {
            await createNotification({
                userIds: coordinatorIds,
                message,
                type,
                io,
                ...options
            });
        }
    } catch (error) {
        console.error('[NotificationService] Error notifying coordinators:', error);
    }
};

module.exports = {
    createNotification,
    notifyCoordinators
};
