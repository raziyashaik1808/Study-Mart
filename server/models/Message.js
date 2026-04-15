const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    index: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
  },
  content: {
    type: String,
    required: [true, 'Message cannot be empty'],
    maxlength: [1000, 'Message too long'],
    trim: true,
  },
  type: {
    type: String,
    enum: ['text', 'system', 'meeting_proposal', 'offer'],
    default: 'text',
  },
  // For meeting proposals
  meetingData: {
    place: String,
    time: String,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
  },
  isRead: {
    type: Boolean,
    default: false,
  },
  readAt: Date,
  createdAt: { type: Date, default: Date.now },
});

// Generate room ID from two user IDs (always consistent order)
messageSchema.statics.getRoomId = function (userId1, userId2, productId) {
  const sorted = [userId1.toString(), userId2.toString()].sort();
  return `${sorted[0]}_${sorted[1]}_${productId}`;
};

module.exports = mongoose.model('Message', messageSchema);
