const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

/**
 * @route   GET /api/users/:id
 * @desc    Get public profile
 * @access  Public
 */
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -phone -notifications');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   PUT /api/users/profile
 * @desc    Update own profile
 * @access  Private
 */
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, branch, year, phone } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (branch) updates.branch = branch;
    if (year) updates.year = year;
    if (phone) updates.phone = phone;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ message: 'Profile updated', user });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/users/notifications
 * @desc    Get user notifications
 * @access  Private
 */
router.get('/me/notifications', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('notifications');
    res.json({ notifications: user.notifications?.reverse() || [] });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   PUT /api/users/notifications/read
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put('/me/notifications/read', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $set: { 'notifications.$[].isRead': true },
    });
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/users/:id/report
 * @desc    Report a user
 * @access  Private
 */
router.post('/:id/report', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ message: 'Reason is required' });

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot report yourself' });
    }

    await User.findByIdAndUpdate(req.params.id, {
      $inc: { reportCount: 1 },
      isReported: true,
    });

    res.json({ message: 'User reported. Our team will review this.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
