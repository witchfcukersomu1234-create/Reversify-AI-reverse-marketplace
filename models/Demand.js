const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Demand = sequelize.define('Demand', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [5, 200]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      len: [20, 2000]
    }
  },
  category: {
    type: DataTypes.ENUM('Electronics', 'Vehicles', 'Real Estate', 'Fashion', 'Home & Garden', 'Sports', 'Books', 'Other'),
    allowNull: false
  },
  expectedPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  minPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  maxPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  location: {
    type: DataTypes.STRING,
    allowNull: false
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false
  },
  state: {
    type: DataTypes.STRING,
    allowNull: false
  },
  pincode: {
    type: DataTypes.STRING,
    allowNull: true
  },
  isUrgent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  status: {
    type: DataTypes.ENUM('active', 'closed', 'cancelled'),
    defaultValue: 'active'
  },
  images: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  tags: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  views: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  totalOffers: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  bestOfferPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  indexes: [
    {
      fields: ['category']
    },
    {
      fields: ['location']
    },
    {
      fields: ['status']
    },
    {
      fields: ['isUrgent']
    },
    {
      fields: ['createdAt']
    },
    {
      fields: ['title', 'description'],
      type: 'FULLTEXT'
    }
  ]
});

module.exports = Demand;
