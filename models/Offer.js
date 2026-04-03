const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Offer = sequelize.define('Offer', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      len: [0, 1000]
    }
  },
  deliveryTime: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Delivery time in days'
  },
  warranty: {
    type: DataTypes.STRING,
    allowNull: true
  },
  condition: {
    type: DataTypes.ENUM('New', 'Like New', 'Good', 'Fair', 'Acceptable'),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'withdrawn'),
    defaultValue: 'pending'
  },
  images: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  isNegotiable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  validUntil: {
    type: DataTypes.DATE,
    allowNull: true
  },
  sellerNotes: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  indexes: [
    {
      fields: ['status']
    },
    {
      fields: ['price']
    },
    {
      fields: ['createdAt']
    }
  ]
});

module.exports = Offer;
