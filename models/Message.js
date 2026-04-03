const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  conversationId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  senderId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  receiverId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  demandId: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'The demand this conversation is about'
  },
  offerId: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'If this message is an offer'
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: { len: [1, 2000] }
  },
  type: {
    type: DataTypes.ENUM('text', 'offer', 'system', 'image'),
    defaultValue: 'text'
  },
  offerAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: 'Populated when type=offer'
  },
  offerDescription: {
    type: DataTypes.STRING,
    allowNull: true
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {}
  }
}, {
  indexes: [
    { fields: ['conversationId'] },
    { fields: ['senderId'] },
    { fields: ['receiverId'] },
    { fields: ['demandId'] },
    { fields: ['isRead'] },
    { fields: ['createdAt'] }
  ]
});

module.exports = Message;
