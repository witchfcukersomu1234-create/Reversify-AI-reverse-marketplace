const express = require('express');
const { Review, User, Offer, Demand } = require('../models');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/v1/reviews
// @desc    Create a new review
router.post('/', auth, async (req, res, next) => {
  try {
    const { rating, comment, offerId, wouldRecommend } = req.body;

    // Validate rating
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // Check if offer exists and belongs to the user
    const offer = await Offer.findByPk(offerId, {
      include: [
        { model: Demand, as: 'demand' },
        { model: User, as: 'seller' }
      ]
    });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    // Check if user is the buyer of this demand
    if (offer.demand.buyerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the buyer can review offers'
      });
    }

    // Check if offer is accepted
    if (offer.status !== 'accepted') {
      return res.status(400).json({
        success: false,
        message: 'You can only review accepted offers'
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({
      where: { offerId, reviewerId: req.user.id }
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this offer'
      });
    }

    // Create review
    const review = await Review.create({
      rating,
      comment,
      offerId,
      reviewerId: req.user.id,
      revieweeId: offer.sellerId,
      wouldRecommend
    });

    // Get review with associations
    const fullReview = await Review.findByPk(review.id, {
      include: [
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: User,
          as: 'reviewee',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: Offer,
          as: 'offer',
          include: [
            {
              model: Demand,
              as: 'demand',
              attributes: ['id', 'title']
            }
          ]
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: {
        review: fullReview
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/reviews
// @desc    Get all reviews (with filters)
router.get('/', async (req, res, next) => {
  try {
    const { userId, rating, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (userId) whereClause.revieweeId = userId;
    if (rating) whereClause.rating = rating;

    const reviews = await Review.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: User,
          as: 'reviewee',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: Offer,
          as: 'offer',
          include: [
            {
              model: Demand,
              as: 'demand',
              attributes: ['id', 'title', 'category']
            }
          ]
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        reviews: reviews.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(reviews.count / limit),
          totalReviews: reviews.count
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/reviews/:id
// @desc    Get single review
router.get('/:id', async (req, res, next) => {
  try {
    const review = await Review.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: User,
          as: 'reviewee',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: Offer,
          as: 'offer',
          include: [
            {
              model: Demand,
              as: 'demand',
              attributes: ['id', 'title', 'category']
            }
          ]
        }
      ]
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    res.json({
      success: true,
      data: {
        review
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/v1/reviews/:id
// @desc    Update review (only reviewer can update)
router.put('/:id', auth, async (req, res, next) => {
  try {
    const { rating, comment, response, wouldRecommend } = req.body;

    const review = await Review.findByPk(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user is the reviewer (for rating/comment) or reviewee (for response)
    if (req.user.id === review.reviewerId) {
      // Reviewer can update rating, comment, wouldRecommend
      const updateData = {};
      if (rating !== undefined) {
        if (rating < 1 || rating > 5) {
          return res.status(400).json({
            success: false,
            message: 'Rating must be between 1 and 5'
          });
        }
        updateData.rating = rating;
      }
      if (comment !== undefined) updateData.comment = comment;
      if (wouldRecommend !== undefined) updateData.wouldRecommend = wouldRecommend;

      await review.update(updateData);
    } else if (req.user.id === review.revieweeId) {
      // Reviewee can only update response
      if (response !== undefined) {
        await review.update({ response });
      }
    } else {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review'
      });
    }

    // Get updated review with associations
    const updatedReview = await Review.findByPk(review.id, {
      include: [
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: User,
          as: 'reviewee',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: Offer,
          as: 'offer',
          include: [
            {
              model: Demand,
              as: 'demand',
              attributes: ['id', 'title']
            }
          ]
        }
      ]
    });

    res.json({
      success: true,
      message: 'Review updated successfully',
      data: {
        review: updatedReview
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/v1/reviews/:id
// @desc    Delete review (only reviewer can delete)
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const review = await Review.findByPk(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user is the reviewer
    if (review.reviewerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the reviewer can delete this review'
      });
    }

    await review.destroy();

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/v1/reviews/:id/helpful
// @desc    Mark review as helpful
router.post('/:id/helpful', auth, async (req, res, next) => {
  try {
    const review = await Review.findByPk(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Increment helpful count
    await review.increment('helpfulCount');

    res.json({
      success: true,
      message: 'Review marked as helpful',
      data: {
        helpfulCount: review.helpfulCount + 1
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/reviews/user/:userId
// @desc    Get reviews for a specific user
router.get('/user/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const reviews = await Review.findAndCountAll({
      where: { revieweeId: userId },
      include: [
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        },
        {
          model: Offer,
          as: 'offer',
          include: [
            {
              model: Demand,
              as: 'demand',
              attributes: ['id', 'title', 'category']
            }
          ]
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    // Calculate average rating
    const avgRating = await Review.findOne({
      where: { revieweeId: userId },
      attributes: [
        [require('sequelize').fn('AVG', require('sequelize').col('rating')), 'avgRating']
      ]
    });

    res.json({
      success: true,
      data: {
        reviews: reviews.rows,
        averageRating: parseFloat(avgRating?.dataValues?.avgRating || 0).toFixed(2),
        totalReviews: reviews.count,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(reviews.count / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
