const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const User = require('../models/User');
const authorize = require('../middlewares/authorize');
const dayjs = require('dayjs');

router.get('/', authorize(['coordinateur', 'superAdmin', 'user']), async (req, res) => {
    try {
        const totalTasks = await Task.countDocuments();
        const paidTasks = await Task.countDocuments({ remuneration: true });
        const unpaidTasks = totalTasks - paidTasks;

        // Tasks per Status
        const statusStats = await Task.aggregate([
            { $group: { _id: "$taskStatus", count: { $sum: 1 } } }
        ]);

        // Analysis based on all users with role 'user' OR users who have tasks assigned
        const userStatsRaw = await Task.aggregate([
            { $match: { assignedTo: { $exists: true, $not: { $size: 0 } } } },
            { $unwind: "$assignedTo" },
            { $group: { _id: "$assignedTo", count: { $sum: 1 } } }
        ]);

        const distinctUserIds = userStatsRaw.map(s => s._id);

        // Fetch users who are auditors OR have tasks assigned
        const allUsers = await User.find({
            $or: [
                { role: 'user' },
                { _id: { $in: distinctUserIds } }
            ]
        }, 'username role');

        // Global Hourly Volume
        const tasks = await Task.find({}, 'startDate endDate assignedTo');
        let totalHours = 0;
        tasks.forEach(t => {
            if (t.startDate && t.endDate) {
                const diffDays = dayjs(t.endDate).diff(dayjs(t.startDate), 'day') + 1;
                const dailyHours = 8;
                const assigneesCount = Array.isArray(t.assignedTo) ? t.assignedTo.length : (t.assignedTo ? 1 : 0);
                totalHours += diffDays * dailyHours * assigneesCount;
            }
        });

        // Equity Indicator (Based on REMUNERATED tasks as per spec)
        const remuneratedStatsRaw = await Task.aggregate([
            { $match: { remuneration: true, assignedTo: { $exists: true, $not: { $size: 0 } } } },
            { $unwind: "$assignedTo" },
            { $group: { _id: "$assignedTo", count: { $sum: 1 } } }
        ]);

        const userStats = allUsers.map(u => {
            const stats = userStatsRaw.find(s => s._id && String(s._id) === String(u._id));
            const paidStats = remuneratedStatsRaw.find(s => s._id && String(s._id) === String(u._id));
            return {
                _id: u._id,
                username: u.username + (u.role !== 'user' ? ` (${u.role})` : ''),
                count: stats ? stats.count : 0,
                paidCount: paidStats ? paidStats.count : 0
            };
        });

        const remuneratedCounts = allUsers.map(u => {
            const stats = remuneratedStatsRaw.find(s => s._id && String(s._id) === String(u._id));
            return stats ? stats.count : 0;
        });

        // Equity Indicators (Variance & Standard Deviation / Ecart-type)
        let variance = 0;
        let stdDev = 0;
        if (remuneratedCounts.length > 0) {
            const mean = remuneratedCounts.reduce((a, b) => a + b, 0) / remuneratedCounts.length;
            variance = remuneratedCounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / remuneratedCounts.length;
            stdDev = Math.sqrt(variance);
        }

        res.json({
            success: true,
            data: {
                totalTasks,
                paidTasks,
                unpaidTasks,
                statusStats,
                userStats,
                totalHours,
                equity: {
                    variance: variance.toFixed(2),
                    stdDev: stdDev.toFixed(2),
                    message: stdDev < 2 ? "Distribution Équitable" : "Déséquilibre détecté"
                }
            }
        });

    } catch (err) {
        console.error("[STATS_ERROR]", err);
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
