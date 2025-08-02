const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const Message = require('../models/Message');
const { auth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply auth middleware to all admin routes
router.use(auth);
router.use(requireAdmin);

// Get all users with pagination and filters
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search, isBlocked } = req.query;
    const skip = (page - 1) * limit;

    const filter = {};
    if (role) filter.role = role;
    if (isBlocked !== undefined) filter.isBlocked = isBlocked === 'true';
    if (search) {
      filter.$or = [
        { customName: { $regex: search, $options: 'i' } },
        { loginId: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(filter)
      .select('-password')
      .populate('assignedTo', 'customName loginId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(filter);

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

// Create new user
router.post('/users', [
  body('role').isIn(['worker', 'client']).withMessage('Role must be worker or client'),
  body('customName').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { role, customName } = req.body;

    const loginId = User.generateLoginId(role);
    const password = User.generatePassword();

    const user = new User({
      role,
      customName,
      loginId,
      password,
      createdBy: req.user._id
    });

    await user.save();

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        role: user.role,
        customName: user.customName,
        loginId: user.loginId,
        password: password, // Only return on creation
        isBlocked: user.isBlocked
      }
    });
  } catch (error) {
    console.error('Create user error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Login ID already exists.' });
    }
    res.status(500).json({ error: 'Failed to create user.' });
  }
});

// Update user
router.put('/users/:userId', [
  body('customName').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.params;
    const { customName, isBlocked } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (customName) user.customName = customName;
    if (isBlocked !== undefined) user.isBlocked = isBlocked;

    await user.save();

    res.json({
      message: 'User updated successfully',
      user: {
        id: user._id,
        role: user.role,
        customName: user.customName,
        loginId: user.loginId,
        isBlocked: user.isBlocked
      }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

// Delete user
router.delete('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Delete related assignments
    await Assignment.deleteMany({
      $or: [{ workerId: userId }, { clientId: userId }]
    });

    // Delete related messages
    await Message.deleteMany({
      $or: [{ senderId: userId }, { receiverId: userId }]
    });

    await User.findByIdAndDelete(userId);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

// Get assignments
router.get('/assignments', async (req, res) => {
  try {
    const { page = 1, limit = 20, isActive } = req.query;
    const skip = (page - 1) * limit;

    const filter = {};
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const assignments = await Assignment.find(filter)
      .populate('workerId', 'customName loginId role')
      .populate('clientId', 'customName loginId role')
      .populate('assignedBy', 'customName loginId')
      .sort({ assignedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Assignment.countDocuments(filter);

    res.json({
      assignments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ error: 'Failed to fetch assignments.' });
  }
});

// Create assignment
router.post('/assignments', [
  body('workerId').isMongoId().withMessage('Valid worker ID is required'),
  body('clientId').isMongoId().withMessage('Valid client ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { workerId, clientId, notes } = req.body;

    // Check if users exist and have correct roles
    const worker = await User.findById(workerId);
    const client = await User.findById(clientId);

    if (!worker || worker.role !== 'worker') {
      return res.status(400).json({ error: 'Invalid worker ID.' });
    }

    if (!client || client.role !== 'client') {
      return res.status(400).json({ error: 'Invalid client ID.' });
    }

    // Check if assignment already exists
    const existingAssignment = await Assignment.findOne({
      workerId,
      clientId,
      isActive: true
    });

    if (existingAssignment) {
      return res.status(400).json({ error: 'Assignment already exists.' });
    }

    const assignment = new Assignment({
      workerId,
      clientId,
      assignedBy: req.user._id,
      notes
    });

    await assignment.save();

    res.status(201).json({
      message: 'Assignment created successfully',
      assignment: await assignment.populate([
        { path: 'workerId', select: 'customName loginId role' },
        { path: 'clientId', select: 'customName loginId role' },
        { path: 'assignedBy', select: 'customName loginId' }
      ])
    });
  } catch (error) {
    console.error('Create assignment error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Assignment already exists.' });
    }
    res.status(500).json({ error: 'Failed to create assignment.' });
  }
});

// Update assignment
router.put('/assignments/:assignmentId', async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { isActive, notes } = req.body;

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }

    if (isActive !== undefined) assignment.isActive = isActive;
    if (notes !== undefined) assignment.notes = notes;

    await assignment.save();

    res.json({
      message: 'Assignment updated successfully',
      assignment: await assignment.populate([
        { path: 'workerId', select: 'customName loginId role' },
        { path: 'clientId', select: 'customName loginId role' },
        { path: 'assignedBy', select: 'customName loginId' }
      ])
    });
  } catch (error) {
    console.error('Update assignment error:', error);
    res.status(500).json({ error: 'Failed to update assignment.' });
  }
});

// Delete assignment
router.delete('/assignments/:assignmentId', async (req, res) => {
  try {
    const { assignmentId } = req.params;

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }

    await Assignment.findByIdAndDelete(assignmentId);

    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    console.error('Delete assignment error:', error);
    res.status(500).json({ error: 'Failed to delete assignment.' });
  }
});

// Get system statistics
router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalWorkers = await User.countDocuments({ role: 'worker' });
    const totalClients = await User.countDocuments({ role: 'client' });
    const onlineUsers = await User.countDocuments({ isOnline: true });
    const blockedUsers = await User.countDocuments({ isBlocked: true });
    const totalAssignments = await Assignment.countDocuments({ isActive: true });
    const totalMessages = await Message.countDocuments();

    res.json({
      stats: {
        totalUsers,
        totalWorkers,
        totalClients,
        onlineUsers,
        blockedUsers,
        totalAssignments,
        totalMessages
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics.' });
  }
});

module.exports = router; 