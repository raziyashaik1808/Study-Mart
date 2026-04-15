const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

/**
 * @route   GET /api/orders/my-purchases
 * @desc    Get buyer's orders
 * @access  Private
 */
router.get('/my-purchases', protect, async (req, res) => {
  try {
    const orders = await Order.find({ buyer: req.user._id })
      .populate('product', 'title images price category condition status')
      .populate('seller', 'name branch year rating phone')
      .sort({ createdAt: -1 });

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/orders/my-sales
 * @desc    Get seller's orders
 * @access  Private
 */
router.get('/my-sales', protect, async (req, res) => {
  try {
    const orders = await Order.find({ seller: req.user._id })
      .populate('product', 'title images price category condition status')
      .populate('buyer', 'name branch year rating phone')
      .sort({ createdAt: -1 });

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/orders/:id
 * @desc    Get single order details
 * @access  Private
 */
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('product')
      .populate('buyer', 'name branch year phone rating')
      .populate('seller', 'name branch year phone rating');

    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Only buyer or seller can see this order
    if (
      order.buyer._id.toString() !== req.user._id.toString() &&
      order.seller._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/orders/:id/mark-paid
 * @desc    Buyer marks payment done (offline)
 * @access  Private (buyer only)
 */
router.post('/:id/mark-paid', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only buyer can mark payment' });
    }

    order.payment.buyerMarkedPaid = true;
    order.payment.buyerMarkedPaidAt = new Date();
    order.status = 'payment_pending';

    await order.save();

    // Update product status
    await Product.findByIdAndUpdate(order.product, { status: 'payment_pending' });

    // Notify seller
    const buyer = await User.findById(req.user._id);
    await User.findByIdAndUpdate(order.seller, {
      $push: {
        notifications: {
          type: 'order',
          message: `${buyer.name} has marked payment done for your item. Please confirm receipt.`,
          relatedId: order._id,
        },
      },
    });

    res.json({ message: 'Payment marked. Waiting for seller confirmation.', order });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/orders/:id/confirm-payment
 * @desc    Seller confirms payment received → order completed
 * @access  Private (seller only)
 */
router.post('/:id/confirm-payment', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (order.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only seller can confirm payment' });
    }

    if (!order.payment.buyerMarkedPaid) {
      return res.status(400).json({ message: 'Buyer has not marked payment yet' });
    }

    order.payment.sellerConfirmedReceived = true;
    order.payment.sellerConfirmedAt = new Date();
    order.payment.completedAt = new Date();
    order.status = 'completed';

    await order.save();

    // Mark product as sold
    await Product.findByIdAndUpdate(order.product, {
      status: 'completed',
      'payment.buyerMarkedPaid': true,
      'payment.sellerConfirmedReceived': true,
      'payment.completedAt': new Date(),
    });

    // Notify buyer
    await User.findByIdAndUpdate(order.buyer, {
      $push: {
        notifications: {
          type: 'order',
          message: `Transaction completed! The seller has confirmed receipt. Rate your experience.`,
          relatedId: order._id,
        },
      },
    });

    res.json({ message: 'Transaction completed successfully! 🎉', order });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/orders/:id/rate
 * @desc    Rate the other party after completion
 * @access  Private
 */
router.post('/:id/rate', protect, async (req, res) => {
  try {
    const { rating, review } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'completed') {
      return res.status(400).json({ message: 'Can only rate completed orders' });
    }

    const isBuyer = order.buyer.toString() === req.user._id.toString();
    const isSeller = order.seller.toString() === req.user._id.toString();

    if (!isBuyer && !isSeller) return res.status(403).json({ message: 'Not authorized' });

    let ratedUserId;
    if (isBuyer) {
      order.rating.buyerRatedSeller = rating;
      order.rating.buyerReview = review;
      ratedUserId = order.seller;
    } else {
      order.rating.sellerRatedBuyer = rating;
      order.rating.sellerReview = review;
      ratedUserId = order.buyer;
    }

    await order.save();

    // Update user's average rating
    const ratedUser = await User.findById(ratedUserId);
    const newCount = ratedUser.rating.count + 1;
    const newAvg = ((ratedUser.rating.average * ratedUser.rating.count) + rating) / newCount;

    await User.findByIdAndUpdate(ratedUserId, {
      'rating.average': Math.round(newAvg * 10) / 10,
      'rating.count': newCount,
    });

    res.json({ message: 'Rating submitted', order });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/orders/:id/set-meeting
 * @desc    Set meeting details
 * @access  Private
 */
router.post('/:id/set-meeting', protect, async (req, res) => {
  try {
    const { place, time } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.meetingDetails.place = place;
    order.meetingDetails.time = time;
    await order.save();

    res.json({ message: 'Meeting details saved', order });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
