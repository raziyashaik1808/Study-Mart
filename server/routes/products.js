const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Product = require('../models/Product');
const User = require('../models/User');
const Order = require('../models/Order');
const { protect } = require('../middleware/auth');
const COMMISSION_RATE = parseFloat(process.env.COMMISSION_RATE) || 3;

/**
 * @route   GET /api/products
 * @desc    Get all available products with search & filters
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const { search, category, condition, minPrice, maxPrice, sort, page = 1, limit = 12 } = req.query;

    const query = { status: 'available' };

    // Text search
    if (search) {
      query.$text = { $search: search };
    }

    // Filters
    if (category && category !== 'All') query.category = category;
    if (condition && condition !== 'All') query.condition = condition;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Sort options
    let sortObj = { createdAt: -1 }; // newest first
    if (sort === 'price_asc') sortObj = { price: 1 };
    if (sort === 'price_desc') sortObj = { price: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('seller', 'name branch year rating isOnline')
        .sort(sortObj)
        .skip(skip)
        .limit(Number(limit)),
      Product.countDocuments(query),
    ]);

    res.json({
      products,
      total,
      pages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
    });
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/products/:id
 * @desc    Get single product
 * @access  Public
 */
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('seller', 'name branch year phone rating isOnline lastSeen')
      .populate('interestedBuyer', 'name branch year');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Increment view count
    product.views += 1;
    await product.save({ validateBeforeSave: false });

    res.json({ product });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/products
 * @desc    Create a new listing
 * @access  Private
 */
router.post('/', protect, [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('price').isNumeric().isFloat({ min: 1 }).withMessage('Valid price required'),
  body('condition').notEmpty().withMessage('Condition is required'),
  body('category').notEmpty().withMessage('Category is required'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }

  try {
    const { title, description, price, condition, category, images, tags } = req.body;

    const commissionAmount = Math.round((price * COMMISSION_RATE) / 100);

    const product = await Product.create({
      title,
      description,
      price: Number(price),
      condition,
      category,
      images: images || [],
      tags: tags || [],
      seller: req.user._id,
      commission: {
        rate: COMMISSION_RATE,
        amount: commissionAmount,
        totalWithCommission: Number(price) + commissionAmount,
      },
    });

    await product.populate('seller', 'name branch year rating');

    res.status(201).json({ message: 'Product listed successfully', product });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   PUT /api/products/:id
 * @desc    Update a product listing
 * @access  Private (seller only)
 */
router.put('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (product.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this listing' });
    }

    const allowedUpdates = ['title', 'description', 'price', 'condition', 'category', 'images', 'tags', 'status'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) product[field] = req.body[field];
    });

    await product.save();
    res.json({ message: 'Product updated', product });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete a product listing
 * @access  Private (seller only)
 */
router.delete('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (product.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await product.deleteOne();
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/products/:id/interest
 * @desc    Buyer marks interest in a product
 * @access  Private
 */
router.post('/:id/interest', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('seller', 'name notifications');

    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (product.seller._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot buy your own listing' });
    }
    if (product.status !== 'available') {
      return res.status(400).json({ message: 'Product is not available' });
    }

    // Set interested buyer
    product.interestedBuyer = req.user._id;

    // Notify seller
    await User.findByIdAndUpdate(product.seller._id, {
      $push: {
        notifications: {
          type: 'interest',
          message: `${req.user.name} is interested in your listing: ${product.title}`,
          relatedId: product._id,
        },
      },
    });

    await product.save({ validateBeforeSave: false });

    // Create order entry
    const roomId = `${[req.user._id.toString(), product.seller._id.toString()].sort().join('_')}_${product._id}`;

    let order = await Order.findOne({ product: product._id, buyer: req.user._id });
    if (!order) {
      order = await Order.create({
        product: product._id,
        buyer: req.user._id,
        seller: product.seller._id,
        pricing: {
          itemPrice: product.price,
          commissionRate: product.commission.rate,
          commissionAmount: product.commission.amount,
          totalAmount: product.commission.totalWithCommission,
        },
        commission: { amount: product.commission.amount },
        chatRoomId: roomId,
        status: 'pending',
      });
    }

    res.json({ message: 'Interest marked. Chat with the seller!', order, roomId });
  } catch (err) {
    console.error('Interest error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/products/:id/reveal-phone
 * @desc    Confirm to reveal phone number (buyer or seller)
 * @access  Private
 */
router.post('/:id/reveal-phone', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const isSeller = product.seller.toString() === req.user._id.toString();
    const isBuyer = product.interestedBuyer?.toString() === req.user._id.toString();

    if (!isSeller && !isBuyer) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (isSeller) product.phoneReveal.sellerConfirmed = true;
    if (isBuyer) product.phoneReveal.buyerConfirmed = true;

    // If both confirmed → reveal
    if (product.phoneReveal.buyerConfirmed && product.phoneReveal.sellerConfirmed) {
      product.phoneReveal.revealed = true;
    }

    await product.save({ validateBeforeSave: false });

    res.json({
      message: 'Confirmed',
      revealed: product.phoneReveal.revealed,
      buyerConfirmed: product.phoneReveal.buyerConfirmed,
      sellerConfirmed: product.phoneReveal.sellerConfirmed,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/products/:id/call-verified
 * @desc    Confirm call exchange happened
 * @access  Private
 */
router.post('/:id/call-verified', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const isSeller = product.seller.toString() === req.user._id.toString();
    const isBuyer = product.interestedBuyer?.toString() === req.user._id.toString();

    if (!isSeller && !isBuyer) return res.status(403).json({ message: 'Not authorized' });

    if (isSeller) product.callVerification.sellerConfirmed = true;
    if (isBuyer) product.callVerification.buyerConfirmed = true;

    if (product.callVerification.buyerConfirmed && product.callVerification.sellerConfirmed) {
      product.callVerification.verified = true;
      product.status = 'reserved';
    }

    await product.save({ validateBeforeSave: false });

    // Update order too
    await Order.findOneAndUpdate(
      { product: product._id },
      {
        'callVerification.buyerConfirmed': product.callVerification.buyerConfirmed,
        'callVerification.sellerConfirmed': product.callVerification.sellerConfirmed,
        ...(product.callVerification.verified && {
          'callVerification.verifiedAt': new Date(),
          status: 'reserved',
        }),
      }
    );

    res.json({ message: 'Call verification recorded', callVerification: product.callVerification });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/products/seller/:userId
 * @desc    Get all products by a specific seller
 * @access  Public
 */
router.get('/seller/:userId', async (req, res) => {
  try {
    const products = await Product.find({ seller: req.params.userId })
      .populate('seller', 'name branch year rating')
      .sort({ createdAt: -1 });

    res.json({ products });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
