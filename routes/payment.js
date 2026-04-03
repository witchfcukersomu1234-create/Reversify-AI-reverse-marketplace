const express = require('express');
const { Op }  = require('sequelize');
const { Transaction, Offer, Demand, User, Notification } = require('../models');
const { auth } = require('../middleware/auth');

const router = express.Router();

// ─────────────────────────────────────────────────
//  POST /api/v1/payments/initiate
//  Initiate a payment for an accepted offer
// ─────────────────────────────────────────────────
router.post('/initiate', auth, async (req, res, next) => {
  try {
    const { offerId, paymentMethod } = req.body;

    if (!offerId || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'offerId and paymentMethod are required'
      });
    }

    // Validate payment method
    const validMethods = ['card', 'upi', 'netbanking', 'wallet'];
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment method. Allowed: ${validMethods.join(', ')}`
      });
    }

    // Fetch the offer with related demand
    const offer = await Offer.findByPk(offerId, {
      include: [
        {
          model: Demand,
          as: 'demand',
          include: [{ model: User, as: 'buyer', attributes: ['id', 'firstName', 'lastName', 'email'] }]
        },
        { model: User, as: 'seller', attributes: ['id', 'firstName', 'lastName', 'email'] }
      ]
    });

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    // Only the buyer of the demand can initiate payment
    if (offer.demand.buyerId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the buyer can initiate payment' });
    }

    if (offer.status !== 'accepted') {
      return res.status(400).json({
        success: false,
        message: 'Payment can only be initiated for accepted offers'
      });
    }

    // Check if transaction already exists
    const existing = await Transaction.findOne({ where: { offerId } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Payment already initiated for this offer',
        data: { transaction: existing }
      });
    }

    // Platform fee: 2%
    const platformFee = parseFloat((offer.price * 0.02).toFixed(2));
    const totalAmount = parseFloat((offer.price + platformFee).toFixed(2));

    // Create a pending transaction
    const transaction = await Transaction.create({
      offerId,
      buyerId:       offer.demand.buyerId,
      sellerId:      offer.sellerId,
      amount:        offer.price,
      platformFee,
      totalAmount,
      paymentMethod,
      status:        'pending',
      currency:      'INR',
      metadata: {
        demandTitle: offer.demand.title,
        demandId:    offer.demand.id,
        offerCondition: offer.condition,
        deliveryTime:   offer.deliveryTime
      }
    });

    res.status(201).json({
      success: true,
      message: 'Payment initiated. Proceed with payment details.',
      data: {
        transaction: {
          id:            transaction.id,
          amount:        offer.price,
          platformFee,
          totalAmount,
          currency:      'INR',
          paymentMethod,
          status:        'pending',
          expiresAt:     new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15 min
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  POST /api/v1/payments/confirm
//  Confirm / complete a payment
//  (In production this would be called by the
//   payment gateway webhook, not directly by client)
// ─────────────────────────────────────────────────
router.post('/confirm', auth, async (req, res, next) => {
  try {
    const { transactionId, gatewayReference } = req.body;

    if (!transactionId) {
      return res.status(400).json({ success: false, message: 'transactionId is required' });
    }

    const transaction = await Transaction.findByPk(transactionId, {
      include: [
        {
          model: Offer,
          as: 'offer',
          include: [
            { model: Demand, as: 'demand' },
            { model: User,   as: 'seller', attributes: ['id', 'firstName', 'email'] }
          ]
        }
      ]
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // Only the buyer can confirm their own payment
    if (transaction.buyerId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (transaction.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Transaction is already ${transaction.status}`
      });
    }

    // Generate a reference if not provided
    const txReference = gatewayReference || 'TXN' + Date.now().toString(36).toUpperCase();

    // Mark transaction as completed
    await transaction.update({
      status:           'completed',
      paidAt:           new Date(),
      gatewayReference: txReference
    });

    // Notify seller
    await Notification.create({
      userId:     transaction.sellerId,
      title:      'Payment Received! 💰',
      message:    `Payment of ₹${transaction.totalAmount.toLocaleString('en-IN')} received for "${transaction.offer.demand.title}". Please ship the item.`,
      type:       'payment_received',
      actionUrl:  '/seller-dashboard.html',
      actionText: 'View Order',
      metadata:   { transactionId: transaction.id, amount: transaction.totalAmount }
    });

    // Notify buyer
    await Notification.create({
      userId:     transaction.buyerId,
      title:      'Payment Successful! ✅',
      message:    `Payment of ₹${transaction.totalAmount.toLocaleString('en-IN')} processed. The seller will ship within 24 hours.`,
      type:       'payment_success',
      actionUrl:  '/profile.html',
      actionText: 'Track Order',
      metadata:   { transactionId: transaction.id }
    });

    // Emit Socket.IO event
    const io = req.app.get('io');
    if (io) {
      io.to(`user-${transaction.sellerId}`).emit('payment-completed', {
        orderId:   transaction.id,
        demandId:  transaction.offer.demand.id,
        amount:    transaction.totalAmount,
        message:   'Payment received! Please ship the item.'
      });
    }

    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      data: {
        transactionId:    transaction.id,
        status:           'completed',
        amount:           transaction.amount,
        totalAmount:      transaction.totalAmount,
        gatewayReference: txReference,
        paidAt:           transaction.paidAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  GET /api/v1/payments/history
//  Get payment history for the logged-in user
// ─────────────────────────────────────────────────
router.get('/history', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { role = 'buyer', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = role === 'seller'
      ? { sellerId: userId }
      : { buyerId:  userId };

    const { count, rows } = await Transaction.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Offer,
          as: 'offer',
          include: [
            { model: Demand, as: 'demand', attributes: ['id', 'title', 'category'] }
          ]
        },
        { model: User, as: 'buyer',  attributes: ['id', 'firstName', 'lastName'] },
        { model: User, as: 'seller', attributes: ['id', 'firstName', 'lastName'] }
      ],
      order:  [['createdAt', 'DESC']],
      limit:  parseInt(limit),
      offset
    });

    res.json({
      success: true,
      data: {
        transactions: rows,
        pagination: {
          page:  parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  GET /api/v1/payments/:id
//  Get a single transaction by ID
// ─────────────────────────────────────────────────
router.get('/:id', auth, async (req, res, next) => {
  try {
    const transaction = await Transaction.findByPk(req.params.id, {
      include: [
        {
          model: Offer,
          as: 'offer',
          include: [{ model: Demand, as: 'demand' }]
        },
        { model: User, as: 'buyer',  attributes: ['id', 'firstName', 'lastName', 'email'] },
        { model: User, as: 'seller', attributes: ['id', 'firstName', 'lastName', 'email'] }
      ]
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // Only buyer or seller can view
    if (transaction.buyerId !== req.user.id && transaction.sellerId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: { transaction } });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  POST /api/v1/payments/:id/refund
//  Request a refund (buyer only, within 7 days)
// ─────────────────────────────────────────────────
router.post('/:id/refund', auth, async (req, res, next) => {
  try {
    const { reason } = req.body;
    const transaction = await Transaction.findByPk(req.params.id);

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.buyerId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the buyer can request a refund' });
    }

    if (transaction.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only completed transactions can be refunded' });
    }

    // 7-day refund window
    const daysSincePaid = (Date.now() - new Date(transaction.paidAt)) / (1000 * 60 * 60 * 24);
    if (daysSincePaid > 7) {
      return res.status(400).json({ success: false, message: 'Refund window has expired (7 days)' });
    }

    await transaction.update({
      status: 'refund_requested',
      metadata: { ...transaction.metadata, refundReason: reason, refundRequestedAt: new Date() }
    });

    // Notify seller
    await Notification.create({
      userId:     transaction.sellerId,
      title:      'Refund Requested',
      message:    `Buyer has requested a refund. Reason: ${reason || 'Not specified'}`,
      type:       'refund_requested',
      actionUrl:  '/seller-dashboard.html',
      actionText: 'Review Request',
      metadata:   { transactionId: transaction.id }
    });

    res.json({ success: true, message: 'Refund request submitted. Our team will review within 24 hours.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
