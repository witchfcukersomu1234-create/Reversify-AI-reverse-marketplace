const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const { sequelize } = require('./models');
const errorHandler = require('./middleware/errorHandler');

// Import routes
const authRoutes         = require('./routes/auth');
const demandRoutes       = require('./routes/demands');
const offerRoutes        = require('./routes/offers');
const userRoutes         = require('./routes/users');
const notificationRoutes = require('./routes/notifications');
const postRoutes         = require('./routes/posts');
const reviewRoutes       = require('./routes/reviews');
const chatRoutes         = require('./routes/chat');
const paymentRoutes      = require('./routes/payment');

const app    = express();
const server = http.createServer(app);

// ─────────────────────────────────────────
//  Allowed frontend origins
//  Covers: Live Server, python http.server,
//  direct file://, React dev, and production
// ─────────────────────────────────────────
const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5000',
  'http://localhost:5500',
  'http://localhost:5501',
  'http://localhost:8000',
  'http://localhost:8080',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5500',
  'http://127.0.0.1:5501',
  'http://127.0.0.1:8000',
  'http://127.0.0.1:8080',
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
  // Allow file:// origin (browser sends 'null' for this)
  'null'
];

// ─────────────────────────────────────────────────
//  Helper: derive a stable conversation ID from
//  two user IDs and a demand ID
// ─────────────────────────────────────────────────
const makeConversationId = (userA, userB, demandId) => {
  const sorted = [userA, userB].sort().join('-');
  return `${sorted}--${demandId}`;
};

// Socket.IO setup
const io = socketIo(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// ─── Middleware ───────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false  // Allow loading resources from CDN
}));

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, curl)
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, message: 'Too many requests. Please try again later.' }
});
app.use('/api/', limiter);

// Stricter limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many auth attempts. Please try again in 15 minutes.' }
});
app.use('/api/v1/auth/login',    authLimiter);
app.use('/api/v1/auth/register', authLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Serve static frontend in production ──
if (process.env.NODE_ENV === 'production') {
  const path = require('path');
  app.use(express.static(path.join(__dirname, '../frontend')));
}

// ─── Health check ─────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Reversify API is running',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// ─── API Routes ───────────────────────────
app.use('/api/v1/auth',                     authRoutes);
app.use('/api/v1/auth/change-password',     require('./routes/change-password'));
app.use('/api/v1/demands',                  demandRoutes);
app.use('/api/v1/offers',                   offerRoutes);
app.use('/api/v1/users',                    userRoutes);
app.use('/api/v1/notifications',            notificationRoutes);
app.use('/api/v1/posts',                    postRoutes);
app.use('/api/v1/reviews',                  reviewRoutes);
app.use('/api/v1/chat',                     (req, res, next) => { req.app.set('io', io); next(); }, chatRoutes);
app.use('/api/v1/payments',                 paymentRoutes);

// ─── Socket.IO — Real-time ─────────────────
io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  // User joins their personal room (for notifications)
  socket.on('join-user-room', (userId) => {
    socket.join(`user-${userId}`);
    console.log(`[Socket] User ${userId} joined personal room`);
  });

  // User joins a chat conversation room
  socket.on('join-chat-room', (conversationId) => {
    socket.join(`chat-${conversationId}`);
    console.log(`[Socket] Joined chat room: ${conversationId}`);
  });

  // Alternative name for joining conversation (matching frontend)
  socket.on('join-conversation', (conversationId) => {
    socket.join(`chat-${conversationId}`);
    console.log(`[Socket] Joined conversation: ${conversationId}`);
  });

  // User leaves a chat conversation room
  socket.on('leave-chat-room', (conversationId) => {
    socket.leave(`chat-${conversationId}`);
  });

  // New chat message (alternative name for frontend compatibility)
  socket.on('send_message', (data) => {
    // Broadcast to everyone else in the room
    socket.to(`chat-${data.conversationId || makeConversationId(data.senderId, data.receiverId, data.demandId)}`).emit('chat-message', {
      id: Date.now(),
      senderId: data.senderId,
      receiverId: data.receiverId,
      demandId: data.demandId,
      content: data.message,
      type: 'text',
      createdAt: new Date().toISOString()
    });
  });

  // New chat message (original)
  socket.on('chat-message', (data) => {
    // Broadcast to everyone else in room
    socket.to(`chat-${data.conversationId}`).emit('chat-message', data);
  });

  // Typing indicator
  socket.on('typing-start', (data) => {
    socket.to(`chat-${data.conversationId}`).emit('typing-start', {
      userId: data.userId,
      name:   data.name
    });
  });

  socket.on('typing-stop', (data) => {
    socket.to(`chat-${data.conversationId}`).emit('typing-stop', { userId: data.userId });
  });

  // Demand room (live offer updates)
  socket.on('join-demand-room', (demandId) => {
    socket.join(`demand-${demandId}`);
  });

  socket.on('leave-demand-room', (demandId) => {
    socket.leave(`demand-${demandId}`);
  });

  // New offer submitted
  socket.on('new-offer', (data) => {
    socket.to(`user-${data.buyerId}`).emit('offer-received', {
      demandId: data.demandId,
      offer:    data.offer,
      message:  'New offer received for your demand!'
    });
    socket.to(`demand-${data.demandId}`).emit('demand-updated', {
      demandId: data.demandId,
      type:     'new-offer'
    });
  });

  // Offer accepted
  socket.on('offer-accepted', (data) => {
    socket.to(`user-${data.sellerId}`).emit('offer-accepted', {
      demandId: data.demandId,
      offerId:  data.offerId,
      message:  'Your offer has been accepted! 🎉'
    });
    io.to(`demand-${data.demandId}`).emit('demand-updated', {
      demandId: data.demandId,
      type:     'offer-accepted'
    });
  });

  // Offer rejected
  socket.on('offer-rejected', (data) => {
    socket.to(`user-${data.sellerId}`).emit('offer-rejected', {
      demandId: data.demandId,
      offerId:  data.offerId,
      message:  'Your offer was not accepted this time.'
    });
  });

  // Payment completed — notify seller
  socket.on('payment-completed', (data) => {
    socket.to(`user-${data.sellerId}`).emit('payment-completed', {
      orderId:   data.orderId,
      demandId:  data.demandId,
      amount:    data.amount,
      message:   'Payment received! Please ship the item.'
    });
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
  });
});

// Expose io to route handlers
app.set('io', io);

// ─── Error handling (must be last) ────────
app.use(errorHandler);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.url}` });
});

// ─── Start server ─────────────────────────
const DEFAULT_PORT = 5000;
const PORT = parseInt(process.env.PORT) || DEFAULT_PORT;

const startServer = async (port = PORT) => {
  try {
    await sequelize.authenticate();
    console.log('[DB] Connection established successfully.');

    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: true });
      console.log('[DB] Models synchronized.');
    }

    // Try to start server on specified port
    server.listen(port, () => {
      console.log(`\n🚀 Reversify API running on http://localhost:${port}`);
      console.log(`📋 Health check: http://localhost:${port}/health`);
      console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}\n`);
    }).on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[ERROR] Port ${port} is already in use.`);
        
        // If default port is busy, try alternative ports
        if (port === DEFAULT_PORT) {
          const altPort = port + 1;
          console.log(`[INFO] Trying alternative port ${altPort}...`);
          startServer(altPort);
        } else {
          console.error(`[ERROR] Port ${port} and alternative ports are busy.`);
          console.log('[INFO] To fix manually:');
          console.log(`  netstat -ano | findstr :${port}`);
          console.log(`  taskkill /PID <PID> /F`);
          process.exit(1);
        }
      } else {
        console.error('[ERROR] Server error:', err.message);
        process.exit(1);
      }
    });
  } catch (error) {
    console.error('[ERROR] Unable to start server:', error.message);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`\n[${signal}] Shutting down gracefully...`);
  server.close(async () => {
    await sequelize.close();
    console.log('[DB] Connection closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

startServer();

module.exports = { app, io };
