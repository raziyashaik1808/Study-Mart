const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Pricing snapshot at time of order
  pricing: {
    itemPrice: { type: Number, required: true },
    commissionRate: { type: Number, default: 3 },
    commissionAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
  },
  status: {
    type: String,
    enum: ['pending', 'reserved', 'payment_pending', 'completed', 'cancelled'],
    default: 'pending',
  },
  // Meeting details agreed in chat
  meetingDetails: {
    place: { type: String, default: '' },
    time: { type: String, default: '' },
    confirmedByBuyer: { type: Boolean, default: false },
    confirmedBySeller: { type: Boolean, default: false },
  },
  // Call verification
  callVerification: {
    buyerConfirmed: { type: Boolean, default: false },
    sellerConfirmed: { type: Boolean, default: false },
    verifiedAt: Date,
  },
  // Payment (offline cash/UPI)
  payment: {
    method: { type: String, default: 'offline' }, // cash or UPI
    buyerMarkedPaid: { type: Boolean, default: false },
    buyerMarkedPaidAt: Date,
    sellerConfirmedReceived: { type: Boolean, default: false },
    sellerConfirmedAt: Date,
    completedAt: Date,
  },
  // Rating after completion
  rating: {
    buyerRatedSeller: { type: Number, min: 1, max: 5 },
    sellerRatedBuyer: { type: Number, min: 1, max: 5 },
    buyerReview: String,
    sellerReview: String,
  },
  // Commission tracking for admin
  commission: {
    amount: { type: Number, default: 0 },
    collected: { type: Boolean, default: false },
  },
  chatRoomId: {
    type: String, // unique chat room ID
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

orderSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Order', orderSchema);
