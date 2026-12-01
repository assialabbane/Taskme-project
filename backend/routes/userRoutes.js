const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authorize = require('../middlewares/authorize');
const bcrypt = require('bcrypt');

// GET /api/users - List all users
router.get('/', authorize(['coordinateur', 'superAdmin', 'user']), async (req, res) => {
    try {
        const users = await User.find().select('-password'); // Exclude password
        res.json({ success: true, data: users });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/users/:id - Update user profile
router.put('/:id', authorize(['coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { username, email, role, specialites, grade, diplomes, formations, password, active } = req.body;

        // Check if target user exists
        const targetUser = await User.findById(req.params.id);
        if (!targetUser) return res.status(404).json({ message: 'User not found' });

        // Role-based access control: coordinateur cannot edit superAdmin
        if (req.user.role === 'coordinateur' && targetUser.role === 'superAdmin') {
            return res.status(403).json({ message: 'Coordinateurs cannot modify superAdmin users' });
        }

        const updateData = { username, email, role, specialites, grade, diplomes, formations, active };

        // Handle password update if provided
        if (password) {
            // Note: passwordHash middleware only runs on .save(). 
            // For update, we must hash manually if not using .save()
            // Or fetch user, update fields, and .save()
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true }).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });

        res.json({ success: true, data: user });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/users/:id - Delete user
router.delete('/:id', authorize(['coordinateur', 'superAdmin']), async (req, res) => {
    try {
        // Check if target user exists
        const targetUser = await User.findById(req.params.id);
        if (!targetUser) return res.status(404).json({ message: 'User not found' });

        // Role-based access control: coordinateur cannot delete superAdmin
        if (req.user.role === 'coordinateur' && targetUser.role === 'superAdmin') {
            return res.status(403).json({ message: 'Coordinateurs cannot delete superAdmin users' });
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'User deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/users - Create new user (Admin only)
router.post('/', authorize(['coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { username, email, password, role, specialites, grade, diplomes, formations, active } = req.body;

        // Validate required fields
        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        // Check if username already exists
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(400).json({ message: 'Username already exists' });
        }

        // Check if email already exists (if provided)
        if (email) {
            const existingEmail = await User.findOne({ email });
            if (existingEmail) {
                return res.status(400).json({ message: 'Email already exists' });
            }
        }

        // Role-based access control: coordinateur cannot create superAdmin
        if (req.user.role === 'coordinateur' && role === 'superAdmin') {
            return res.status(403).json({ message: 'Coordinateurs cannot create superAdmin users' });
        }

        // Create new user
        const newUser = new User({
            username,
            email,
            password, // Will be hashed by pre-save middleware
            role: role || 'user',
            specialites: specialites || [],
            grade: grade || 'C',
            diplomes: diplomes || [],
            formations: formations || [],
            active: active !== undefined ? active : true
        });

        await newUser.save();

        // Return user without password
        const userResponse = newUser.toObject();
        delete userResponse.password;

        res.status(201).json({ success: true, data: userResponse });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/users/profile/update - Self-update (Email/Password)
router.put('/profile/update', authorize(['user', 'coordinateur', 'superAdmin']), async (req, res) => {
    try {
        const { email, password } = req.body;
        const userId = req.user.userId;

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        if (email && email !== user.email) {
            const existingEmail = await User.findOne({ email });
            if (existingEmail) return res.status(400).json({ message: 'Email already exists' });
            user.email = email;
        }

        if (password) {
            user.password = password; // Will be hashed by pre-save middleware
        }

        await user.save();

        const userResponse = user.toObject();
        delete userResponse.password;

        res.json({ success: true, message: 'Profile updated successfully', data: userResponse });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
