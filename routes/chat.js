const express = require('express');
const { Op }  = require('sequelize');
const { Message, User, Demand, Notification } = require('../models');
const { auth } = require('../middleware/auth');

const router = express.Router();

// ─────────────────────────────────────────────────
//  Helper: derive a stable conversation ID from
//  two user IDs and a demand ID (so the same pair
//  always maps to the same room regardless of order)
// ─────────────────────────────────────────────────
const makeConversationId = (userA, userB, demandId) => {
  const sorted = [userA, userB].sort().join('-');
  return `${sorted}--${demandId}`;
};

// ─────────────────────────────────────────────────
//  GET /api/v1/chat/conversations
//  Returns all conversation threads for the
//  logged-in user (most recent message per thread)
// ─────────────────────────────────────────────────
router.get('/conversations', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Find all messages where user is sender or receiver
    const messages = await Message.findAll({
      where: {
        [Op.or]: [{ senderId: userId }, { receiverId: userId }]
      },
      include: [
        { model: User,   as: 'sender',   attributes: ['id', 'firstName', 'lastName', 'avatar'] },
        { model: User,   as: 'receiver', attributes: ['id', 'firstName', 'lastName', 'avatar'] },
        { model: Demand, as: 'demand',   attributes: ['id', 'title', 'category', 'status'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Group by conversationId, keeping only the latest message per convo
    const convMap = {};
    for (const msg of messages) {
      if (!convMap[msg.conversationId]) {
        convMap[msg.conversationId] = msg;
      }
    }

    // Count unread per conversation
    const unreadCounts = await Message.findAll({
      where: { receiverId: userId, isRead: false },
      attributes: [
        'conversationId',
        [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']
      ],
      group: ['conversationId']
    });

    const unreadMap = {};
    unreadCounts.forEach(u => {
      unreadMap[u.conversationId] = parseInt(u.dataValues.count, 10);
    });

    const conversations = Object.values(convMap).map(msg => {
      const other = msg.senderId === userId ? msg.receiver : msg.sender;
      return {
        conversationId: msg.conversationId,
        demandId:       msg.demandId,
        demand:         msg.demand,
        participant:    other,
        lastMessage:    msg.content,
        lastMessageType: msg.type,
        lastMessageAt:  msg.createdAt,
        unreadCount:    unreadMap[msg.conversationId] || 0
      };
    });

    res.json({ success: true, data: { conversations } });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  GET /api/v1/chat/messages
//  Get messages between current user and another user for a specific demand
// ─────────────────────────────────────────────────
router.get('/messages', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { receiverId, demandId, conversationId } = req.query;

    // If conversationId is provided, use existing endpoint logic
    if (conversationId) {
      const { page = 1, limit = 50 } = req.query;
      const offset = (page - 1) * limit;

      const messages = await Message.findAndCountAll({
        where: { conversationId },
        include: [
          { model: User, as: 'sender',   attributes: ['id', 'firstName', 'lastName', 'avatar'] },
          { model: User, as: 'receiver', attributes: ['id', 'firstName', 'lastName', 'avatar'] }
        ],
        order: [['createdAt', 'ASC']],
        limit:  parseInt(limit),
        offset
      });

      // Mark messages received by this user as read
      await Message.update(
        { isRead: true, readAt: new Date() },
        { where: { conversationId, receiverId: userId, isRead: false } }
      );

      return res.json({
        success: true,
        data: {
          messages: messages.rows,
          pagination: {
            page:  parseInt(page),
            limit: parseInt(limit),
            total: messages.count,
            pages: Math.ceil(messages.count / limit)
          }
        }
      });
    }

    // Otherwise, use receiverId and demandId
    if (!receiverId || !demandId) {
      return res.status(400).json({ 
        success: false, 
        message: 'receiverId and demandId are required when conversationId is not provided' 
      });
    }

    // Build stable conversation ID
    const convId = makeConversationId(userId, receiverId, demandId);

    const messages = await Message.findAll({
      where: { 
        conversationId: convId
      },
      include: [
        { model: User, as: 'sender',   attributes: ['id', 'firstName', 'lastName', 'avatar'] },
        { model: User, as: 'receiver', attributes: ['id', 'firstName', 'lastName', 'avatar'] }
      ],
      order: [['createdAt', 'ASC']]
    });

    // Mark messages received by this user as read
    await Message.update(
      { isRead: true, readAt: new Date() },
      { where: { conversationId: convId, receiverId: userId, isRead: false } }
    );

    res.json({ 
      success: true, 
      data: { messages } 
    });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  GET /api/v1/chat/messages/:conversationId
//  Returns all messages in a conversation (paginated)
// ─────────────────────────────────────────────────
router.get('/messages/:conversationId', auth, async (req, res, next) => {
  try {
    const userId         = req.user.id;
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const messages = await Message.findAndCountAll({
      where: { conversationId },
      include: [
        { model: User, as: 'sender',   attributes: ['id', 'firstName', 'lastName', 'avatar'] },
        { model: User, as: 'receiver', attributes: ['id', 'firstName', 'lastName', 'avatar'] }
      ],
      order: [['createdAt', 'ASC']],
      limit:  parseInt(limit),
      offset
    });

    // Mark messages received by this user as read
    await Message.update(
      { isRead: true, readAt: new Date() },
      { where: { conversationId, receiverId: userId, isRead: false } }
    );

    res.json({
      success: true,
      data: {
        messages: messages.rows,
        pagination: {
          page:  parseInt(page),
          limit: parseInt(limit),
          total: messages.count,
          pages: Math.ceil(messages.count / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  POST /api/v1/chat/messages
//  Send a new message
// ─────────────────────────────────────────────────
router.post('/messages', auth, async (req, res, next) => {
  try {
    const {
      receiverId,
      demandId,
      content,
      type = 'text',
      offerAmount,
      offerDescription
    } = req.body;

    if (!receiverId || !content) {
      return res.status(400).json({ success: false, message: 'receiverId and content are required' });
    }

    // Build stable conversation ID
    const conversationId = makeConversationId(req.user.id, receiverId, demandId || 'general');

    const message = await Message.create({
      conversationId,
      senderId:    req.user.id,
      receiverId,
      demandId:    demandId || null,
      content,
      type,
      offerAmount: offerAmount || null,
      offerDescription: offerDescription || null
    });

    // Full message with sender info
    const fullMessage = await Message.findByPk(message.id, {
      include: [
        { model: User, as: 'sender',   attributes: ['id', 'firstName', 'lastName', 'avatar'] },
        { model: User, as: 'receiver', attributes: ['id', 'firstName', 'lastName', 'avatar'] }
      ]
    });

    // Create a notification for the receiver
    await Notification.create({
      userId:     receiverId,
      title:      `New message from ${req.user.firstName}`,
      message:    type === 'offer'
                    ? `${req.user.firstName} sent an offer of ₹${offerAmount?.toLocaleString('en-IN')}`
                    : content.substring(0, 100),
      type:       'message',
      actionUrl:  `/chat.html`,
      actionText: 'View Chat',
      metadata:   { conversationId, messageId: message.id }
    });

    // Emit via Socket.IO so the receiver gets it instantly
    const io = req.app.get('io');
    if (io) {
      io.to(`chat-${conversationId}`).emit('chat-message', fullMessage);
      io.to(`user-${receiverId}`).emit('new-message-notification', {
        from:   req.user.firstName,
        preview: content.substring(0, 80)
      });
    }

    res.status(201).json({ success: true, data: { message: fullMessage } });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  PUT /api/v1/chat/messages/:id/read
//  Mark a single message as read
// ─────────────────────────────────────────────────
router.put('/messages/:id/read', auth, async (req, res, next) => {
  try {
    const message = await Message.findOne({
      where: { id: req.params.id, receiverId: req.user.id }
    });

    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    await message.update({ isRead: true, readAt: new Date() });

    res.json({ success: true, message: 'Message marked as read' });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────
//  GET /api/v1/chat/unread-count
//  Total unread message count for the current user
// ─────────────────────────────────────────────────
router.get('/unread-count', auth, async (req, res, next) => {
  try {
    const count = await Message.count({
      where: { receiverId: req.user.id, isRead: false }
    });

    res.json({ success: true, data: { count } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
