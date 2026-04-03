const express = require('express');
const { Op } = require('sequelize');
const { Offer, Demand, User, Notification } = require('../models');
const { validate, schemas } = require('../middleware/validation');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/v1/offers
// @desc    Get offers (by demand or seller)
router.get('/', auth, async (req, res, next) => {
  try {
    const { demandId, sellerId, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const whereClause = {};

    if (demandId) {
      whereClause.demandId = demandId;
    }

    if (sellerId) {
      whereClause.sellerId = sellerId;
    }

    if (status) {
      whereClause.status = status;
    }

    // If seller is requesting, only show their offers
    if (req.user.role === 'seller' && !sellerId) {
      whereClause.sellerId = req.user.id;
    }

    const { count, rows: offers } = await Offer.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Demand,
          as: 'demand',
          attributes: ['id', 'title', 'category', 'location', 'expectedPrice']
        },
        {
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName', 'avatar', 'avgRating']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      success: true,
      data: {
        offers,
        pagination: {
          page: parseInt(page),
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

// @route   POST /api/v1/offers
// @desc    Create a new offer
router.post('/', auth, authorize('seller'), validate(schemas.createOffer), async (req, res, next) => {
  try {
    const { demandId, price, message, deliveryTime, warranty, condition, isNegotiable, validUntil, sellerNotes } = req.body;

    // Check if demand exists and is active
    const demand = await Demand.findByPk(demandId);
    if (!demand) {
      return res.status(404).json({
        success: false,
        message: 'Demand not found'
      });
    }

    if (demand.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Demand is no longer active'
      });
    }

    // Check if seller already made an offer for this demand
    const existingOffer = await Offer.findOne({
      where: {
        demandId,
        sellerId: req.user.id,
        status: { [Op.notIn]: ['withdrawn', 'rejected'] }
      }
    });

    if (existingOffer) {
      return res.status(400).json({
        success: false,
        message: 'You have already made an offer for this demand'
      });
    }

    // Create offer
    const offer = await Offer.create({
      demandId,
      sellerId: req.user.id,
      price,
      message,
      deliveryTime,
      warranty,
      condition,
      isNegotiable,
      validUntil,
      sellerNotes
    });

    // Create notification for demand buyer
    await Notification.create({
      userId: demand.buyerId,
      title: 'New Offer Received',
      message: `You received a new offer of ₹${price.toLocaleString('en-IN')} for "${demand.title}"`,
      type: 'offer_received',
      actionUrl: `/demand-details.html?id=${demandId}`,
      actionText: 'View Offer',
      metadata: {
        demandId,
        offerId: offer.id,
        price
      }
    });

    // Fetch complete offer with relations
    const completeOffer = await Offer.findByPk(offer.id, {
      include: [
        {
          model: Demand,
          as: 'demand',
          attributes: ['id', 'title', 'category', 'location']
        },
        {
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName', 'avatar', 'avgRating']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Offer submitted successfully',
      data: {
        offer: completeOffer
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/offers/:id
// @desc    Get offer by ID
router.get('/:id', auth, async (req, res, next) => {
  try {
    const offer = await Offer.findByPk(req.params.id, {
      include: [
        {
          model: Demand,
          as: 'demand',
          include: [
            {
              model: User,
              as: 'buyer',
              attributes: ['id', 'firstName', 'lastName', 'avatar', 'location']
            }
          ]
        },
        {
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName', 'avatar', 'avgRating', 'totalReviews']
        }
      ]
    });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    // Check if user has permission to view this offer
    const isBuyer = offer.demand.buyerId === req.user.id;
    const isSeller = offer.sellerId === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this offer'
      });
    }

    res.json({
      success: true,
      data: {
        offer
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/v1/offers/:id/accept
// @desc    Accept an offer
router.put('/:id/accept', auth, authorize('buyer'), async (req, res, next) => {
  try {
    const offer = await Offer.findByPk(req.params.id, {
      include: [
        {
          model: Demand,
          as: 'demand'
        }
      ]
    });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    // Check if user owns the demand
    if (offer.demand.buyerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to accept this offer'
      });
    }

    if (offer.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Offer cannot be accepted'
      });
    }

    // Update offer status
    await offer.update({ status: 'accepted' });

    // Reject all other offers for this demand
    await Offer.update(
      { status: 'rejected' },
      {
        where: {
          demandId: offer.demandId,
          id: { [Op.ne]: offer.id },
          status: 'pending'
        }
      }
    );

    // Close the demand
    await offer.demand.update({ status: 'closed' });

    // Create notification for seller
    await Notification.create({
      userId: offer.sellerId,
      title: 'Offer Accepted!',
      message: `Your offer of ₹${offer.price.toLocaleString('en-IN')} for "${offer.demand.title}" has been accepted!`,
      type: 'offer_accepted',
      actionUrl: `/demand-details.html?id=${offer.demandId}`,
      actionText: 'View Details',
      metadata: {
        demandId: offer.demandId,
        offerId: offer.id,
        price: offer.price
      }
    });

    res.json({
      success: true,
      message: 'Offer accepted successfully',
      data: {
        offer
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/v1/offers/:id/reject
// @desc    Reject an offer
router.put('/:id/reject', auth, authorize('buyer'), async (req, res, next) => {
  try {
    const offer = await Offer.findByPk(req.params.id, {
      include: [
        {
          model: Demand,
          as: 'demand'
        }
      ]
    });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    // Check if user owns the demand
    if (offer.demand.buyerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reject this offer'
      });
    }

    if (offer.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Offer cannot be rejected'
      });
    }

    await offer.update({ status: 'rejected' });

    // Create notification for seller
    await Notification.create({
      userId: offer.sellerId,
      title: 'Offer Rejected',
      message: `Your offer for "${offer.demand.title}" was rejected`,
      type: 'offer_rejected',
      actionUrl: `/demand-details.html?id=${offer.demandId}`,
      actionText: 'View Demand',
      metadata: {
        demandId: offer.demandId,
        offerId: offer.id
      }
    });

    res.json({
      success: true,
      message: 'Offer rejected successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/v1/offers/:id
// @desc    Withdraw an offer
router.delete('/:id', auth, authorize('seller'), async (req, res, next) => {
  try {
    const offer = await Offer.findByPk(req.params.id);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    // Check if user owns this offer
    if (offer.sellerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to withdraw this offer'
      });
    }

    if (offer.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Offer cannot be withdrawn'
      });
    }

    await offer.update({ status: 'withdrawn' });

    res.json({
      success: true,
      message: 'Offer withdrawn successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
