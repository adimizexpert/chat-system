const express = require('express');
const { body, validationResult } = require('express-validator');
const Message = require('../models/Message');
const Assignment = require('../models/Assignment');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Apply auth middleware to all chat routes
router.use(auth);

// Get conversations for current user
router.get('/conversations', async (req, res) => {
  try {
    const userId = req.user._id;
    let conversations = [];

    if (req.user.role === 'admin') {
      // Admin can see all conversations
      const messages = await Message.aggregate([
        {
          $group: {
            _id: '$conversationId',
            lastMessage: { $last: '$$ROOT' },
            messageCount: { $sum: 1 }
          }
        },
        { $sort: { 'lastMessage.createdAt': -1 } }
      ]);

      for (const conv of messages) {
        const [user1Id, user2Id] = conv._id.split('-');
        const [user1, user2] = await Promise.all([
          User.findById(user1Id).select('customName loginId role isOnline'),
          User.findById(user2Id).select('customName loginId role isOnline')
        ]);

        if (user1 && user2) {
          conversations.push({
            conversationId: conv._id,
            participants: [user1, user2],
            lastMessage: conv.lastMessage,
            messageCount: conv.messageCount
          });
        }
      }
    } else {
      // Workers and clients can only see their assigned conversations
      let assignments;
      
      if (req.user.role === 'worker') {
        assignments = await Assignment.find({ 
          workerId: userId, 
          isActive: true 
        }).populate('clientId', 'customName loginId role isOnline');
      } else {
        assignments = await Assignment.find({ 
          clientId: userId, 
          isActive: true 
        }).populate('workerId', 'customName loginId role isOnline');
      }

      for (const assignment of assignments) {
        const otherUser = req.user.role === 'worker' ? assignment.clientId : assignment.workerId;
        const conversationId = [userId.toString(), otherUser._id.toString()].sort().join('-');
        
        const lastMessage = await Message.findOne({
          $or: [
            { senderId: userId, receiverId: otherUser._id },
            { senderId: otherUser._id, receiverId: userId }
          ]
        }).sort({ createdAt: -1 });

        const messageCount = await Message.countDocuments({
          $or: [
            { senderId: userId, receiverId: otherUser._id },
            { senderId: otherUser._id, receiverId: userId }
          ]
        });

        conversations.push({
          conversationId,
          participants: [req.user, otherUser],
          lastMessage,
          messageCount
        });
      }
    }

    res.json({ conversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to fetch conversations.' });
  }
});

// Get messages for a specific conversation
router.get('/messages/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const [user1Id, user2Id] = conversationId.split('-');
    
    // Verify user has access to this conversation
    if (req.user.role !== 'admin') {
      const hasAccess = await Assignment.findOne({
        $or: [
          { workerId: req.user._id, clientId: user2Id, isActive: true },
          { workerId: user2Id, clientId: req.user._id, isActive: true }
        ]
      });

      if (!hasAccess) {
        return res.status(403).json({ error: 'Access denied to this conversation.' });
      }
    }

    const messages = await Message.find({
      $or: [
        { senderId: user1Id, receiverId: user2Id },
        { senderId: user2Id, receiverId: user1Id }
      ]
    })
    .populate('senderId', 'customName loginId role')
    .populate('receiverId', 'customName loginId role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const total = await Message.countDocuments({
      $or: [
        { senderId: user1Id, receiverId: user2Id },
        { senderId: user2Id, receiverId: user1Id }
      ]
    });

    // Mark messages as read
    await Message.updateMany(
      {
        receiverId: req.user._id,
        senderId: { $in: [user1Id, user2Id] },
        isRead: false
      },
      { 
        isRead: true, 
        readAt: new Date() 
      }
    );

    res.json({
      messages: messages.reverse(),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages.' });
  }
});

// Send a message
router.post('/messages', [
  body('receiverId').isMongoId().withMessage('Valid receiver ID is required'),
  body('content').optional().isString().withMessage('Content must be a string'),
  body('messageType').isIn(['text', 'image', 'video', 'voice', 'file']).withMessage('Invalid message type'),
  body('fileUrl').optional().isString().withMessage('File URL must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverId, content, messageType, fileUrl, fileName, fileSize, duration } = req.body;
    const senderId = req.user._id;

    // Verify user can send message to receiver
    if (req.user.role !== 'admin') {
      const assignment = await Assignment.findOne({
        $or: [
          { workerId: senderId, clientId: receiverId, isActive: true },
          { workerId: receiverId, clientId: senderId, isActive: true }
        ]
      });

      if (!assignment) {
        return res.status(403).json({ error: 'You can only send messages to assigned users.' });
      }
    }

    // Validate message content based on type
    if (messageType === 'text' && !content) {
      return res.status(400).json({ error: 'Text content is required for text messages.' });
    }

    if (['image', 'video', 'voice', 'file'].includes(messageType) && !fileUrl) {
      return res.status(400).json({ error: 'File URL is required for file messages.' });
    }

    const message = new Message({
      senderId,
      receiverId,
      messageType,
      content,
      fileUrl,
      fileName,
      fileSize,
      duration
    });

    await message.save();

    const populatedMessage = await message.populate([
      { path: 'senderId', select: 'customName loginId role' },
      { path: 'receiverId', select: 'customName loginId role' }
    ]);

    res.status(201).json({
      message: 'Message sent successfully',
      data: populatedMessage
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// Mark messages as read
router.put('/messages/read', [
  body('senderId').isMongoId().withMessage('Valid sender ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { senderId } = req.body;
    const receiverId = req.user._id;

    const result = await Message.updateMany(
      {
        senderId,
        receiverId,
        isRead: false
      },
      { 
        isRead: true, 
        readAt: new Date() 
      }
    );

    res.json({
      message: 'Messages marked as read',
      updatedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Mark messages as read error:', error);
    res.status(500).json({ error: 'Failed to mark messages as read.' });
  }
});

// Delete a message
router.delete('/messages/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found.' });
    }

    // Only sender or admin can delete message
    if (message.senderId.toString() !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You can only delete your own messages.' });
    }

    await Message.findByIdAndDelete(messageId);

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ error: 'Failed to delete message.' });
  }
});

// Search messages
router.get('/search', async (req, res) => {
  try {
    const { query, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    if (!query) {
      return res.status(400).json({ error: 'Search query is required.' });
    }

    let searchFilter = {
      $or: [
        { content: { $regex: query, $options: 'i' } },
        { fileName: { $regex: query, $options: 'i' } }
      ]
    };

    // Non-admin users can only search their conversations
    if (req.user.role !== 'admin') {
      const assignments = await Assignment.find({
        $or: [
          { workerId: req.user._id, isActive: true },
          { clientId: req.user._id, isActive: true }
        ]
      });

      const allowedUserIds = assignments.map(a => 
        a.workerId.toString() === req.user._id.toString() ? a.clientId : a.workerId
      );

      searchFilter.$or.push({
        $or: [
          { senderId: { $in: allowedUserIds } },
          { receiverId: { $in: allowedUserIds } }
        ]
      });
    }

    const messages = await Message.find(searchFilter)
      .populate('senderId', 'customName loginId role')
      .populate('receiverId', 'customName loginId role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Message.countDocuments(searchFilter);

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Search messages error:', error);
    res.status(500).json({ error: 'Failed to search messages.' });
  }
});

module.exports = router; 