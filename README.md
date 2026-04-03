# Reversify Backend API v2.0

Node.js + Express + PostgreSQL backend for the Reversify reverse marketplace.

---

## 📁 Structure

```
backend/
├── server.js               ← Entry point (Express + Socket.IO)
├── package.json
├── .env                    ← Environment config (edit this first!)
├── .gitignore
├── config/
│   └── database.js         ← Sequelize/PostgreSQL connection
├── middleware/
│   ├── auth.js             ← JWT authentication
│   ├── errorHandler.js     ← Global error handler
│   └── validation.js       ← Joi request validation
├── models/
│   ├── index.js            ← All models + associations + hooks
│   ├── User.js
│   ├── Demand.js
│   ├── Offer.js
│   ├── Transaction.js
│   ├── Review.js
│   ├── Notification.js
│   ├── Post.js
│   └── Message.js          ← Chat messages
├── routes/
│   ├── auth.js             ← Register / Login / Me
│   ├── users.js            ← Profile, seller dashboard
│   ├── demands.js          ← CRUD for demands
│   ├── offers.js           ← CRUD for offers + accept/reject
│   ├── chat.js             ← Conversations + messages (NEW)
│   ├── payment.js          ← Payment initiation + confirmation (NEW)
│   ├── notifications.js    ← Notification management
│   ├── reviews.js          ← Review CRUD
│   ├── posts.js            ← Posts CRUD
│   └── change-password.js  ← Password change endpoint
└── scripts/
    └── init-db.js          ← Database seed script
```

---

## ⚡ Quick Start (Windows)

### Prerequisites
- **Node.js** v18+ → https://nodejs.org
- **PostgreSQL** v14+ → https://www.postgresql.org/download/windows/

### 1. Install dependencies
```bat
cd backend
npm install
```

### 2. Set up PostgreSQL
Open pgAdmin or psql and run:
```sql
CREATE DATABASE reversify;
CREATE USER reversify_user WITH PASSWORD 'password123';
GRANT ALL PRIVILEGES ON DATABASE reversify TO reversify_user;
```

### 3. Configure environment
Edit `.env` and set your actual values:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=reversify
DB_USER=reversify_user
DB_PASSWORD=password123
JWT_SECRET=your-random-32-char-secret-here
```

### 4. Seed the database (optional)
```bat
npm run init-db
```

### 5. Start the server
```bat
npm run dev       # Development (auto-restart on changes)
npm start         # Production
```

Server starts at: **http://localhost:5000**

---

## 🌐 API Reference

All endpoints are prefixed with `/api/v1`.

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login, get JWT token |
| GET  | `/auth/me` | Get current user (auth required) |
| PUT  | `/auth/change-password` | Change password |

### Demands
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/demands` | List all active demands (filterable) |
| POST | `/demands` | Create a demand (buyer only) |
| GET  | `/demands/:id` | Get demand details |
| PUT  | `/demands/:id` | Update demand |
| DELETE | `/demands/:id` | Cancel demand |

### Offers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/offers` | List offers (seller sees their own) |
| POST | `/offers` | Submit an offer (seller only) |
| GET  | `/offers/:id` | Get offer details |
| PUT  | `/offers/:id/accept` | Accept an offer (buyer) |
| PUT  | `/offers/:id/reject` | Reject an offer (buyer) |
| DELETE | `/offers/:id` | Withdraw an offer (seller) |

### Chat (NEW in v2)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/chat/conversations` | List all conversations |
| GET  | `/chat/messages/:conversationId` | Get messages in a conversation |
| POST | `/chat/messages` | Send a message |
| PUT  | `/chat/messages/:id/read` | Mark message as read |
| GET  | `/chat/unread-count` | Get total unread count |

### Payments (NEW in v2)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payments/initiate` | Start a payment for an accepted offer |
| POST | `/payments/confirm` | Confirm / complete a payment |
| GET  | `/payments/history` | Get payment history |
| GET  | `/payments/:id` | Get a single transaction |
| POST | `/payments/:id/refund` | Request a refund (within 7 days) |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/users/profile` | Get own profile |
| PUT  | `/users/profile` | Update own profile |
| GET  | `/users/:id` | Get public profile |
| GET  | `/users/seller-dashboard/stats` | Seller stats |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/notifications` | Get notifications |
| PUT  | `/notifications/:id/read` | Mark as read |
| PUT  | `/notifications/read-all` | Mark all as read |
| DELETE | `/notifications/:id` | Delete notification |

### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/reviews` | List reviews |
| POST | `/reviews` | Create a review (buyer only, after accepted offer) |
| GET  | `/reviews/:id` | Get a review |
| PUT  | `/reviews/:id` | Update review |
| DELETE | `/reviews/:id` | Delete review |
| GET  | `/reviews/user/:userId` | Get reviews for a user |

---

## 🔌 Real-time Events (Socket.IO)

Connect to `ws://localhost:5000` from the frontend.

### Client emits
| Event | Payload | Description |
|-------|---------|-------------|
| `join-user-room` | `userId` | Join personal notification room |
| `join-chat-room` | `conversationId` | Join a chat room |
| `leave-chat-room` | `conversationId` | Leave a chat room |
| `chat-message` | `{conversationId, content, ...}` | Send a message |
| `typing-start` | `{conversationId, userId, name}` | Show typing indicator |
| `typing-stop` | `{conversationId, userId}` | Hide typing indicator |
| `new-offer` | `{demandId, buyerId, offer}` | New offer submitted |
| `offer-accepted` | `{demandId, sellerId, offerId}` | Offer accepted |
| `payment-completed` | `{orderId, sellerId, amount}` | Payment done |

### Server emits
| Event | Description |
|-------|-------------|
| `chat-message` | New message in a room |
| `typing-start` | Someone is typing |
| `typing-stop` | Typing stopped |
| `offer-received` | New offer for buyer |
| `offer-accepted` | Offer accepted (for seller) |
| `offer-rejected` | Offer rejected (for seller) |
| `payment-completed` | Payment done (for seller) |
| `new-message-notification` | Unread message alert |
| `demand-updated` | Demand state changed |

---

## 🔐 Authentication

All protected routes require the `Authorization` header:
```
Authorization: Bearer <your-jwt-token>
```

Tokens expire in 7 days (configurable via `JWT_EXPIRES_IN` in `.env`).

---

## 🗃 Database Models

| Model | Key Fields |
|-------|-----------|
| User | id, firstName, lastName, email, password, role (buyer/seller/admin), avgRating |
| Demand | id, title, description, category, expectedPrice, location, status, isUrgent |
| Offer | id, price, condition, status (pending/accepted/rejected/withdrawn), deliveryTime |
| Transaction | id, amount, platformFee, totalAmount, paymentMethod, status, gatewayReference |
| Message | id, conversationId, senderId, receiverId, content, type (text/offer), isRead |
| Review | id, rating (1-5), comment, reviewerId, revieweeId, wouldRecommend |
| Notification | id, title, message, type, isRead, actionUrl |
| Post | id, title, description, budget, category, status |

---

## 🔧 Common Issues (Windows)

**Port already in use:**
```bat
netstat -ano | findstr :5000
taskkill /PID <pid> /F
```

**PostgreSQL connection refused:**
- Make sure PostgreSQL service is running (Services → postgresql-x64-14)
- Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD in .env

**CORS error from browser:**
- Add your frontend URL to FRONTEND_URL in .env
- Restart the server after .env changes
