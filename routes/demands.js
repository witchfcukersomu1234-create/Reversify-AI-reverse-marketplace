const express = require('express');
const { Op } = require('sequelize');
const { Demand, User, Offer } = require('../models');
const { validate, schemas } = require('../middleware/validation');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Helper function to format demand for frontend
const formatDemand = (demand, includeOffers = false) => {
  const demandData = demand.toJSON();
  
  // Add time ago
  const now = new Date();
  const createdAt = new Date(demandData.createdAt);
  const diffTime = Math.abs(now - createdAt);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
    demandData.timeAgo = `${diffHours}h ago`;
  } else if (diffDays === 1) {
    demandData.timeAgo = '1d ago';
  } else {
    demandData.timeAgo = `${diffDays}d ago`;
  }

  // Format price
  demandData.price = `₹${demandData.expectedPrice?.toLocaleString('en-IN') || 'Negotiable'}`;
  
  // Add offer count
  demandData.bids = demandData.totalOffers || 0;
  
  // Add seller avatars if offers exist
  if (includeOffers && demandData.offers) {
    demandData.avatars = demandData.offers
      .slice(0, 3)
      .map(offer => offer.seller?.avatar || `https://i.pravatar.cc/100?img=${Math.floor(Math.random() * 70)}`)
      .filter(Boolean);
  } else {
    demandData.avatars = [];
  }

  // Remove unnecessary fields for frontend
  delete demandData.offers;
  delete demandData.totalOffers;
  delete demandData.bestOfferPrice;
  delete demandData.buyerId;
  
  return demandData;
};

// @route   GET /api/v1/demands
// @desc    Get all demands with filtering and pagination
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      location,
      search,
      urgent,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = { status: 'active' };

    // Apply filters
    if (category && category !== 'all') {
      whereClause.category = category;
    }

    if (location) {
      whereClause[Op.or] = [
        { location: { [Op.iLike]: `%${location}%` } },
        { city: { [Op.iLike]: `%${location}%` } },
        { state: { [Op.iLike]: `%${location}%` } }
      ];
    }

    if (search) {
      whereClause[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (urgent === 'true') {
      whereClause.isUrgent = true;
    }

    console.log('🔍 [GET DEMANDS] Query params:', { page, limit, category, location, search, urgent });
    console.log('🔍 [GET DEMANDS] Where clause:', whereClause);

    // Get demands
    const { count, rows: demands } = await Demand.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Offer,
          as: 'offers',
          include: [
            {
              model: User,
              as: 'seller',
              attributes: ['id', 'avatar']
            }
          ],
          limit: 3,
          order: [['price', 'ASC']]
        }
      ],
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit),
      offset
    });

    console.log('✅ [GET DEMANDS] Found demands:', demands.length);
    console.log('📊 [GET DEMANDS] Total count:', count);

    // Format demands for frontend
    const formattedDemands = demands.map(demand => formatDemand(demand, true));

    res.json({
      success: true,
      data: {
        demands: formattedDemands,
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

// @route   POST /api/v1/demands
// @desc    Create a new demand
router.post('/', auth, authorize('buyer'), validate(schemas.createDemand), async (req, res, next) => {
  try {
    const demandData = {
      ...req.body,
      buyerId: req.user.id
    };

    console.log('🔄 [POST DEMAND] Creating demand with data:', demandData);
    const demand = await Demand.create(demandData);
    console.log('✅ [POST DEMAND] Successfully created demand:', demand.toJSON());

    // Increment user's demand count (if you add this field to User model)
    
    res.status(201).json({
      success: true,
      message: 'Demand posted successfully',
      data: {
        demand: formatDemand(demand)
      }
    });
  } catch (error) {
    console.error('❌ [POST DEMAND] Error creating demand:', error);
    next(error);
  }
});

// @route   GET /api/v1/demands/:id
// @desc    Get demand by ID
router.get('/:id', async (req, res, next) => {
  try {
    const demand = await Demand.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'buyer',
          attributes: ['id', 'firstName', 'lastName', 'avatar', 'location']
        },
        {
          model: Offer,
          as: 'offers',
          include: [
            {
              model: User,
              as: 'seller',
              attributes: ['id', 'firstName', 'lastName', 'avatar', 'avgRating', 'totalReviews']
            }
          ],
          order: [['price', 'ASC']]
        }
      ]
    });

    if (!demand) {
      return res.status(404).json({
        success: false,
        message: 'Demand not found'
      });
    }

    // Increment view count
    await demand.increment('views');

    res.json({
      success: true,
      data: {
        demand: formatDemand(demand)
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/v1/demands/:id
// @desc    Update demand
router.put('/:id', auth, authorize('buyer'), async (req, res, next) => {
  try {
    const demand = await Demand.findByPk(req.params.id);

    if (!demand) {
      return res.status(404).json({
        success: false,
        message: 'Demand not found'
      });
    }

    // Check if user owns this demand
    if (demand.buyerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this demand'
      });
    }

    // Check if demand has offers - don't allow updates if there are offers
    if (demand.totalOffers > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update demand with existing offers'
      });
    }

    await demand.update(req.body);

    res.json({
      success: true,
      message: 'Demand updated successfully',
      data: {
        demand: formatDemand(demand)
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/v1/demands/:id
// @desc    Delete demand
router.delete('/:id', auth, authorize('buyer'), async (req, res, next) => {
  try {
    const demand = await Demand.findByPk(req.params.id);

    if (!demand) {
      return res.status(404).json({
        success: false,
        message: 'Demand not found'
      });
    }

    // Check if user owns this demand or is admin
    if (demand.buyerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this demand'
      });
    }

    await demand.update({ status: 'cancelled' });

    res.json({
      success: true,
      message: 'Demand deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/test-demands
// @desc    Test route - return all demands without any filters
router.get('/test-demands', async (req, res, next) => {
  try {
    console.log('🧪 [TEST DEMANDS] Raw database query - no filters');
    const allDemands = await Demand.findAll({
      order: [['createdAt', 'DESC']]
    });
    
    console.log('🧪 [TEST DEMANDS] Raw result count:', allDemands.length);
    console.log('🧪 [TEST DEMANDS] Raw demands:', allDemands.map(d => ({
      id: d.id,
      title: d.title,
      status: d.status,
      createdAt: d.createdAt
    })));
    
    res.json({
      success: true,
      message: 'Test route - all demands from database',
      count: allDemands.length,
      data: allDemands
    });
  } catch (error) {
    console.error('❌ [TEST DEMANDS] Error:', error);
    next(error);
  }
});

module.exports = router;
