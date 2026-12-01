const express = require('express');
const router = express.Router();
const History = require('../models/History');
const authorize = require('../middlewares/authorize');

// GET /api/history - Global history (Admin/Coordinator)
router.get('/', authorize(['coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { limit = 50, action, user } = req.query;
        const query = {};

        if (action) query.action = action;
        if (user) query.user = user;

        const history = await History.find(query)
            .populate('user', 'username email role')
            .populate('task', 'taskName')
            .sort({ timestamp: -1 })
            .limit(parseInt(limit));

        res.json({ success: true, data: history });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/history/me - My history (User)
router.get('/me', authorize(['user', 'coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { limit = 50 } = req.query;

        const history = await History.find({ user: req.user.userId })
            .populate('task', 'taskName') // No need to populate user as it's me
            .sort({ timestamp: -1 })
            .limit(parseInt(limit));

        res.json({ success: true, data: history });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
