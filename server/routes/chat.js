const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

/**
 * @route   GET /api/chat/rooms
 * @desc    Get all chat rooms for the current user
 * @access  Private
 */
router.get('/rooms', protect, async (req, res) => {
  try {
    // Find all unique rooms where user is sender or receiver
    const messages = await Message.aggregate([
      {
        $match: {
          $or: [
            { sender: req.user._id },
            { receiver: req.user._id },
          ],
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$roomId',
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$receiver', req.user._id] }, { $eq: ['$isRead', false] }] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
    ]);

    // Populate sender/receiver/product info
    const populated = await Message.populate(messages, [
      { path: 'lastMessage.sender', select: 'name branch isOnline lastSeen' },
      { path: 'lastMessage.receiver', select: 'name branch isOnline lastSeen' },
      { path: 'lastMessage.product', select: 'title images price status' },
    ]);

    res.json({ rooms: populated });
  } catch (err) {
    console.error('Chat rooms error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/chat/:roomId
 * @desc    Get chat history for a room
 * @access  Private
 */
router.get('/:roomId', protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Verify user is part of this room
    const userIdStr = req.user._id.toString();
    const roomParts = roomId.split('_');
    const isAuthorized = roomParts.includes(userIdStr);

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized to view this chat' });
    }

    const messages = await Message.find({ roomId })
      .populate('sender', 'name branch isOnline')
      .populate('receiver', 'name branch isOnline')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    // Mark messages as read
    await Message.updateMany(
      { roomId, receiver: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.json({ messages: messages.reverse() });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/chat/:roomId
 * @desc    Send a message (REST fallback if socket fails)
 * @access  Private
 */
router.post('/:roomId', protect, async (req, res) => {
  try {
    const { content, receiverId, productId, type = 'text', meetingData } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }

    const message = await Message.create({
      roomId: req.params.roomId,
      sender: req.user._id,
      receiver: receiverId,
      product: productId,
      content: content.trim(),
      type,
      meetingData,
    });

    await message.populate('sender', 'name branch isOnline');
    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
