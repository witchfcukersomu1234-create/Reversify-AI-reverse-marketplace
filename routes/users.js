const express = require('express');
const { User, Demand, Offer, Review } = require('../models');
const { validate, schemas } = require('../middleware/validation');
const { auth } = require('../middleware/auth');
const { sequelize } = require('../models');

const router = express.Router();

// @route   GET /api/v1/users/profile
// @desc    Get current user's profile
router.get('/profile', auth, async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Demand,
          as: 'demands',
          attributes: ['id', 'title', 'status', 'createdAt'],
          limit: 5,
          order: [['createdAt', 'DESC']]
        },
        {
          model: Offer,
          as: 'offers',
          include: [
            {
              model: Demand,
              as: 'demand',
              attributes: ['id', 'title', 'category']
            }
          ],
          attributes: ['id', 'price', 'status', 'createdAt'],
          limit: 5,
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    res.json({
      success: true,
      data: {
        user
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/v1/users/profile
// @desc    Update current user's profile
router.put('/profile', auth, validate(schemas.updateProfile), async (req, res, next) => {
  try {
    const { firstName, lastName, phone, location, bio } = req.body;
    
    const user = await User.findByPk(req.user.id);
    
    const updatedData = {};
    if (firstName !== undefined) updatedData.firstName = firstName;
    if (lastName !== undefined) updatedData.lastName = lastName;
    if (phone !== undefined) updatedData.phone = phone;
    if (location !== undefined) updatedData.location = location;
    if (bio !== undefined) updatedData.bio = bio;

    await user.update(updatedData);

    // Return updated user without password
    const userResponse = user.toJSON();
    delete userResponse.password;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: userResponse
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/v1/users/upload-avatar
// @desc    Upload user avatar
router.post('/upload-avatar', auth, async (req, res, next) => {
  try {
    // This is a placeholder for file upload
    // In production, you would use multer to handle file uploads
    // and store the file in cloud storage or local filesystem
    
    const { avatarUrl } = req.body;
    
    if (!avatarUrl) {
      return res.status(400).json({
        success: false,
        message: 'Avatar URL is required'
      });
    }

    const user = await User.findByPk(req.user.id);
    await user.update({ avatar: avatarUrl });

    res.json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: {
        avatar: avatarUrl
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/users/:id
// @desc    Get public user profile
router.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ['id', 'firstName', 'lastName', 'avatar', 'location', 'bio', 'avgRating', 'totalReviews', 'createdAt'],
      include: [
        {
          model: Review,
          as: 'receivedReviews',
          include: [
            {
              model: User,
              as: 'reviewer',
              attributes: ['id', 'firstName', 'lastName', 'avatar']
            }
          ],
          limit: 10,
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user stats
    const [activeDemands, totalOffers, acceptedOffers] = await Promise.all([
      Demand.count({
        where: {
          buyerId: req.params.id,
          status: 'active'
        }
      }),
      Offer.count({
        where: {
          sellerId: req.params.id
        }
      }),
      Offer.count({
        where: {
          sellerId: req.params.id,
          status: 'accepted'
        }
      })
    ]);

    const userWithStats = {
      ...user.toJSON(),
      stats: {
        activeDemands,
        totalOffers,
        acceptedOffers,
        acceptanceRate: totalOffers > 0 ? ((acceptedOffers / totalOffers) * 100).toFixed(1) : 0
      }
    };

    res.json({
      success: true,
      data: {
        user: userWithStats
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/users/seller-dashboard
// @desc    Get seller dashboard data
router.get('/seller-dashboard/stats', auth, async (req, res, next) => {
  try {
    if (req.user.role !== 'seller') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Seller role required.'
      });
    }

    const sellerId = req.user.id;

    // Get various stats
    const [
      totalOffers,
      pendingOffers,
      acceptedOffers,
      rejectedOffers,
      recentOffers,
      totalRevenue
    ] = await Promise.all([
      Offer.count({
        where: { sellerId }
      }),
      Offer.count({
        where: { sellerId, status: 'pending' }
      }),
      Offer.count({
        where: { sellerId, status: 'accepted' }
      }),
      Offer.count({
        where: { sellerId, status: 'rejected' }
      }),
      Offer.findAll({
        where: { sellerId },
        include: [
          {
            model: Demand,
            as: 'demand',
            attributes: ['id', 'title', 'category', 'location']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: 5
      }),
      Offer.sum('price', {
        where: { sellerId, status: 'accepted' }
      })
    ]);

    // Get active demands that match seller's interests
    const activeDemands = await Demand.findAll({
      where: { status: 'active' },
      include: [
        {
          model: Offer,
          as: 'offers',
          where: { sellerId },
          required: false
        }
      ],
      having: sequelize.literal('COUNT(offers.id) = 0'),
      limit: 10,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        stats: {
          totalOffers,
          pendingOffers,
          acceptedOffers,
          rejectedOffers,
          totalRevenue: totalRevenue || 0,
          acceptanceRate: totalOffers > 0 ? ((acceptedOffers / totalOffers) * 100).toFixed(1) : 0
        },
        recentOffers,
        opportunities: activeDemands
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
