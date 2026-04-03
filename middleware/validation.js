const Joi = require('joi');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      const message = error.details[0].message;
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        error: message
      });
    }
    next();
  };
};

const schemas = {
  register: Joi.object({
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(100).required(),
    phone: Joi.string().optional(),
    role: Joi.string().valid('buyer', 'seller').default('buyer')
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  createDemand: Joi.object({
    title: Joi.string().min(5).max(200).required(),
    description: Joi.string().min(20).max(2000).required(),
    category: Joi.string().valid('Electronics', 'Vehicles', 'Real Estate', 'Fashion', 'Home & Garden', 'Sports', 'Books', 'Other').required(),
    expectedPrice: Joi.number().min(0).optional(),
    minPrice: Joi.number().min(0).optional(),
    maxPrice: Joi.number().min(0).optional(),
    location: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    pincode: Joi.string().optional(),
    isUrgent: Joi.boolean().default(false),
    tags: Joi.array().items(Joi.string()).optional(),
    expiresAt: Joi.date().optional()
  }),

  createOffer: Joi.object({
    demandId: Joi.string().uuid().required(),
    price: Joi.number().min(0).required(),
    message: Joi.string().max(1000).optional(),
    deliveryTime: Joi.number().min(1).optional(),
    warranty: Joi.string().optional(),
    condition: Joi.string().valid('New', 'Like New', 'Good', 'Fair', 'Acceptable').required(),
    isNegotiable: Joi.boolean().default(true),
    validUntil: Joi.date().optional(),
    sellerNotes: Joi.string().optional()
  }),

  updateProfile: Joi.object({
    firstName: Joi.string().min(2).max(50).optional(),
    lastName: Joi.string().min(2).max(50).optional(),
    phone: Joi.string().optional(),
    location: Joi.string().optional(),
    bio: Joi.string().max(500).optional()
  }),

  createReview: Joi.object({
    offerId: Joi.string().uuid().required(),
    rating: Joi.number().min(1).max(5).required(),
    comment: Joi.string().max(1000).optional(),
    wouldRecommend: Joi.boolean().optional()
  })
};

module.exports = { validate, schemas };
