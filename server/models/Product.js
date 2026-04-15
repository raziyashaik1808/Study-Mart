const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [1, 'Price must be at least ₹1'],
    max: [50000, 'Price cannot exceed ₹50,000'],
  },
  // Commission breakdown
  commission: {
    rate: { type: Number, default: 3 }, // %
    amount: { type: Number, default: 0 },
    totalWithCommission: { type: Number, default: 0 },
  },
  condition: {
    type: String,
    required: [true, 'Condition is required'],
    enum: ['Like New', 'Good', 'Fair', 'Worn'],
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Textbooks',
      'Notebooks',
      'Lab Equipment',
      'Drawing Instruments',
      'Calculators',
      'Stationery',
      'Lab Coats',
      'Graph Books',
      'Other',
    ],
  },
  images: [{
    type: String, // base64 or URL
  }],
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['available', 'reserved', 'payment_pending', 'completed', 'cancelled'],
    default: 'available',
  },
  // Who has marked interest
  interestedBuyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  // Phone reveal - both must confirm
  phoneReveal: {
    buyerConfirmed: { type: Boolean, default: false },
    sellerConfirmed: { type: Boolean, default: false },
    revealed: { type: Boolean, default: false },
  },
  // Call verification
  callVerification: {
    buyerConfirmed: { type: Boolean, default: false },
    sellerConfirmed: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
  },
  // Payment flow
  payment: {
    buyerMarkedPaid: { type: Boolean, default: false },
    sellerConfirmedReceived: { type: Boolean, default: false },
    completedAt: Date,
  },
  // Tags for search
  tags: [String],
  views: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Auto-calculate commission before save
productSchema.pre('save', function (next) {
  const rate = this.commission.rate || 3;
  this.commission.amount = Math.round((this.price * rate) / 100);
  this.commission.totalWithCommission = this.price + this.commission.amount;
  this.updatedAt = new Date();
  next();
});

// Text index for search
productSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Product', productSchema);
