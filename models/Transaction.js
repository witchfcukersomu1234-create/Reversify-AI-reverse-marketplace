const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Transaction = sequelize.define('Transaction', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: { min: 0 }
  },
  platformFee: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00,
    comment: '2% platform fee'
  },
  totalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    comment: 'amount + platformFee'
  },
  currency: {
    type: DataTypes.STRING(3),
    defaultValue: 'INR'
  },
  status: {
    type: DataTypes.ENUM(
      'pending', 'processing', 'completed',
      'failed', 'refunded', 'refund_requested', 'cancelled'
    ),
    defaultValue: 'pending'
  },
  paymentMethod: {
    type: DataTypes.ENUM('card', 'upi', 'netbanking', 'wallet', 'cash'),
    allowNull: false
  },
  gatewayReference: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Reference ID from payment gateway'
  },
  paidAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  refundedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {}
  }
}, {
  indexes: [
    { fields: ['status'] },
    { fields: ['paymentMethod'] },
    { fields: ['paidAt'] },
    { fields: ['gatewayReference'] }
  ]
});

module.exports = Transaction;
