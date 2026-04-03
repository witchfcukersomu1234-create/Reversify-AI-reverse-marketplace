const express = require('express');
const { Post } = require('../models');
const { auth } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validation');

const router = express.Router();

// @route   POST /api/v1/posts
// @desc    Create a new post
router.post('/', auth, async (req, res, next) => {
  try {
    const { title, description, budget, category, images, tags, location, city, state, pincode, isUrgent, expiresAt } = req.body;

    // Create post
    const post = await Post.create({
      title,
      description,
      budget,
      category: category || 'Other',
      images: images || [],
      tags: tags || [],
      location,
      city,
      state,
      pincode,
      isUrgent: isUrgent || false,
      expiresAt,
      userId: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      data: post
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/posts
// @desc    Get all posts
router.get('/', async (req, res, next) => {
  try {
    const { category, status, page = 1, limit = 10 } = req.query;
    
    const whereClause = {};
    if (category) whereClause.category = category;
    if (status) whereClause.status = status;

    const posts = await Post.findAndCountAll({
      where: whereClause,
      include: [{
        model: require('../models').User,
        as: 'user',
        attributes: ['id', 'firstName', 'lastName', 'email']
      }],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        posts: posts.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(posts.count / limit),
          totalPosts: posts.count
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/v1/posts/:id
// @desc    Get post by ID
router.get('/:id', async (req, res, next) => {
  try {
    const post = await Post.findByPk(req.params.id, {
      include: [{
        model: require('../models').User,
        as: 'user',
        attributes: ['id', 'firstName', 'lastName', 'email']
      }]
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Increment views
    await post.increment('views');

    res.json({
      success: true,
      data: post
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/v1/posts/:id
// @desc    Update post
router.put('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findByPk(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if user owns the post
    if (post.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this post'
      });
    }

    const { title, description, budget, category, images, tags, location, city, state, pincode, isUrgent, expiresAt, status } = req.body;

    await post.update({
      title,
      description,
      budget,
      category,
      images,
      tags,
      location,
      city,
      state,
      pincode,
      isUrgent,
      expiresAt,
      status
    });

    res.json({
      success: true,
      message: 'Post updated successfully',
      data: post
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/v1/posts/:id
// @desc    Delete post
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findByPk(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if user owns the post
    if (post.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this post'
      });
    }

    await post.destroy();

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
