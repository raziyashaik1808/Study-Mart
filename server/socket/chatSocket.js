const Message = require('../models/Message');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Track online users: { userId -> socketId }
const onlineUsers = new Map();

module.exports = (io) => {
  /**
   * Socket authentication middleware
   */
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`🔌 User connected: ${socket.user.name} (${socket.userId})`);

    // Register user as online
    onlineUsers.set(socket.userId, socket.id);

    // Update DB online status
    await User.findByIdAndUpdate(socket.userId, { isOnline: true });

    // Broadcast online status to others
    socket.broadcast.emit('user:online', { userId: socket.userId });

    // Emit current online users list to newly connected user
    socket.emit('users:online', { onlineUsers: Array.from(onlineUsers.keys()) });

    /**
     * Join a chat room
     */
    socket.on('room:join', async ({ roomId }) => {
      socket.join(roomId);
      console.log(`📬 ${socket.user.name} joined room: ${roomId}`);

      // Mark unread messages as read
      await Message.updateMany(
        { roomId, receiver: socket.userId, isRead: false },
        { isRead: true, readAt: new Date() }
      );

      // Notify sender their messages were read
      socket.to(roomId).emit('messages:read', { roomId, readBy: socket.userId });
    });

    /**
     * Leave a chat room
     */
    socket.on('room:leave', ({ roomId }) => {
      socket.leave(roomId);
    });

    /**
     * Send a chat message
     */
    socket.on('message:send', async (data) => {
      const { roomId, receiverId, productId, content, type = 'text', meetingData } = data;

      if (!content?.trim()) return;

      try {
        const message = await Message.create({
          roomId,
          sender: socket.userId,
          receiver: receiverId,
          product: productId,
          content: content.trim(),
          type,
          meetingData,
        });

        await message.populate('sender', 'name branch isOnline');
        await message.populate('product', 'title images price');

        // Send to everyone in the room
        io.to(roomId).emit('message:receive', message);

        // If receiver is NOT in the room (not actively looking), send notification
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          // Check if receiver is in the room
          const receiverSocket = io.sockets.sockets.get(receiverSocketId);
          const isInRoom = receiverSocket?.rooms?.has(roomId);

          if (!isInRoom) {
            // Send real-time notification
            io.to(receiverSocketId).emit('notification:new', {
              type: 'message',
              message: `New message from ${socket.user.name}`,
              from: { _id: socket.userId, name: socket.user.name },
              roomId,
              productId,
            });

            // Save notification to DB
            await User.findByIdAndUpdate(receiverId, {
              $push: {
                notifications: {
                  type: 'message',
                  message: `${socket.user.name}: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
                  relatedId: message._id,
                },
              },
            });
          }
        }
      } catch (err) {
        console.error('Message send error:', err);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    /**
     * Typing indicator
     */
    socket.on('typing:start', ({ roomId }) => {
      socket.to(roomId).emit('typing:start', { userId: socket.userId, name: socket.user.name });
    });

    socket.on('typing:stop', ({ roomId }) => {
      socket.to(roomId).emit('typing:stop', { userId: socket.userId });
    });

    /**
     * Meeting proposal via socket
     */
    socket.on('meeting:propose', async ({ roomId, receiverId, productId, place, time }) => {
      try {
        const content = `📍 Meeting Proposal\nPlace: ${place}\nTime: ${time}`;
        const message = await Message.create({
          roomId,
          sender: socket.userId,
          receiver: receiverId,
          product: productId,
          content,
          type: 'meeting_proposal',
          meetingData: { place, time, status: 'pending' },
        });

        await message.populate('sender', 'name branch');
        io.to(roomId).emit('message:receive', message);
      } catch (err) {
        console.error('Meeting proposal error:', err);
      }
    });

    /**
     * Handle disconnect
     */
    socket.on('disconnect', async () => {
      console.log(`🔌 User disconnected: ${socket.user.name}`);
      onlineUsers.delete(socket.userId);

      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastSeen: new Date(),
      });

      socket.broadcast.emit('user:offline', {
        userId: socket.userId,
        lastSeen: new Date(),
      });
    });
  });
};
