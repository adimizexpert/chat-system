const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Assignment = require('../models/Assignment');

const connectedUsers = new Map(); // userId -> socketId
const typingUsers = new Map(); // conversationId -> Set of typing user IDs

const setupSocketHandlers = (io) => {
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      
      if (!user || user.isBlocked) {
        return next(new Error('Authentication error'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.userId}`);

    // Update user's online status and socket ID
    await User.findByIdAndUpdate(socket.userId, {
      isOnline: true,
      socketId: socket.id,
      lastSeen: new Date()
    });

    // Store connection
    connectedUsers.set(socket.userId, socket.id);

    // Join user to their personal room
    socket.join(socket.userId);

    // Emit online status to relevant users
    await emitOnlineStatus(socket.userId, true);

    // Handle new message
    socket.on('send_message', async (data) => {
      try {
        const { receiverId, content, messageType, fileUrl, fileName, fileSize, duration } = data;

        // Verify user can send message to receiver
        if (socket.user.role !== 'admin') {
          const assignment = await Assignment.findOne({
            $or: [
              { workerId: socket.userId, clientId: receiverId, isActive: true },
              { workerId: receiverId, clientId: socket.userId, isActive: true }
            ]
          });

          if (!assignment) {
            socket.emit('error', { message: 'You can only send messages to assigned users.' });
            return;
          }
        }

        // Create message
        const message = new Message({
          senderId: socket.userId,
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

        // Emit to sender
        socket.emit('message_sent', {
          message: populatedMessage,
          status: 'sent'
        });

        // Emit to receiver if online
        const receiverSocketId = connectedUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('new_message', {
            message: populatedMessage,
            status: 'delivered'
          });

          // Mark as delivered
          message.isDelivered = true;
          message.deliveredAt = new Date();
          await message.save();
        }

        // Emit to admin if admin is online
        if (socket.user.role !== 'admin') {
          const adminUsers = await User.find({ role: 'admin', isOnline: true });
          adminUsers.forEach(admin => {
            const adminSocketId = connectedUsers.get(admin._id.toString());
            if (adminSocketId) {
              io.to(adminSocketId).emit('admin_new_message', {
                message: populatedMessage,
                conversationId: `${socket.userId}-${receiverId}`
              });
            }
          });
        }

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message.' });
      }
    });

    // Handle typing indicator
    socket.on('typing_start', async (data) => {
      try {
        const { receiverId } = data;
        const conversationId = [socket.userId, receiverId].sort().join('-');

        if (!typingUsers.has(conversationId)) {
          typingUsers.set(conversationId, new Set());
        }
        typingUsers.get(conversationId).add(socket.userId);

        // Emit to receiver
        const receiverSocketId = connectedUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('user_typing', {
            userId: socket.userId,
            userName: socket.user.customName,
            conversationId
          });
        }
      } catch (error) {
        console.error('Typing start error:', error);
      }
    });

    socket.on('typing_stop', async (data) => {
      try {
        const { receiverId } = data;
        const conversationId = [socket.userId, receiverId].sort().join('-');

        if (typingUsers.has(conversationId)) {
          typingUsers.get(conversationId).delete(socket.userId);
          if (typingUsers.get(conversationId).size === 0) {
            typingUsers.delete(conversationId);
          }
        }

        // Emit to receiver
        const receiverSocketId = connectedUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('user_stopped_typing', {
            userId: socket.userId,
            conversationId
          });
        }
      } catch (error) {
        console.error('Typing stop error:', error);
      }
    });

    // Handle message read
    socket.on('mark_read', async (data) => {
      try {
        const { senderId } = data;

        const result = await Message.updateMany(
          {
            senderId,
            receiverId: socket.userId,
            isRead: false
          },
          { 
            isRead: true, 
            readAt: new Date() 
          }
        );

        // Emit to sender
        const senderSocketId = connectedUsers.get(senderId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('messages_read', {
            readerId: socket.userId,
            count: result.modifiedCount
          });
        }
      } catch (error) {
        console.error('Mark read error:', error);
      }
    });

    // Handle user status updates
    socket.on('update_status', async (data) => {
      try {
        const { isOnline } = data;
        
        await User.findByIdAndUpdate(socket.userId, {
          isOnline,
          lastSeen: new Date()
        });

        await emitOnlineStatus(socket.userId, isOnline);
      } catch (error) {
        console.error('Update status error:', error);
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.userId}`);

      // Update user's offline status
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastSeen: new Date()
      });

      // Remove from connected users
      connectedUsers.delete(socket.userId);

      // Emit offline status
      await emitOnlineStatus(socket.userId, false);

      // Clear typing indicators
      for (const [conversationId, typingSet] of typingUsers.entries()) {
        if (typingSet.has(socket.userId)) {
          typingSet.delete(socket.userId);
          if (typingSet.size === 0) {
            typingUsers.delete(conversationId);
          }
        }
      }
    });
  });
};

// Helper function to emit online status
const emitOnlineStatus = async (userId, isOnline) => {
  try {
    const user = await User.findById(userId).select('customName loginId role');
    if (!user) return;

    // Emit to admin users
    const adminUsers = await User.find({ role: 'admin', isOnline: true });
    adminUsers.forEach(admin => {
      const adminSocketId = connectedUsers.get(admin._id.toString());
      if (adminSocketId) {
        const io = require('../index').io;
        io.to(adminSocketId).emit('user_status_changed', {
          userId,
          userName: user.customName,
          isOnline
        });
      }
    });

    // Emit to assigned users
    let assignments;
    if (user.role === 'worker') {
      assignments = await Assignment.find({ 
        workerId: userId, 
        isActive: true 
      }).populate('clientId', 'customName loginId');
    } else if (user.role === 'client') {
      assignments = await Assignment.find({ 
        clientId: userId, 
        isActive: true 
      }).populate('workerId', 'customName loginId');
    }

    if (assignments) {
      assignments.forEach(assignment => {
        const otherUser = user.role === 'worker' ? assignment.clientId : assignment.workerId;
        const otherUserSocketId = connectedUsers.get(otherUser._id.toString());
        
        if (otherUserSocketId) {
          const io = require('../index').io;
          io.to(otherUserSocketId).emit('user_status_changed', {
            userId,
            userName: user.customName,
            isOnline
          });
        }
      });
    }
  } catch (error) {
    console.error('Emit online status error:', error);
  }
};

module.exports = {
  setupSocketHandlers,
  connectedUsers,
  typingUsers
}; 