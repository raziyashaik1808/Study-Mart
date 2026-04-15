# 📚 Studymart — VNR VJIET Campus Marketplace

> A full-stack campus marketplace exclusively for VNR VJIET students to buy and sell second-hand stationery items.

---

## ✨ Features

- 🔐 **JWT Authentication** — Restricted to `@vnrvjiet.in` email addresses only
- 🛒 **Product Listings** — Create, edit, delete listings with images, categories, conditions
- 🔍 **Search & Filter** — Full-text search, category, condition, price range filters
- 💬 **Real-time Chat** — Socket.io-powered messaging with typing indicators & read receipts
- 📍 **Meeting Proposals** — Suggest campus meetup places/times directly in chat
- 📞 **Phone Reveal System** — Masked numbers; revealed only when both parties consent
- ✅ **Call Verification** — Both buyer and seller confirm contact before item is reserved
- 💰 **Offline Payment Flow** — Mark Paid → Confirm Received → Complete (no payment gateway)
- 💸 **Commission System** — 3% platform fee shown in price breakdown (stored for admin tracking)
- 📊 **Dashboard** — My Listings, My Purchases, My Sales with full status tracking
- ⭐ **Ratings** — Rate buyers/sellers after completed transactions
- 🚩 **Report System** — Report abusive users
- 🔔 **Notifications** — Real-time alerts for messages, orders, interest

---

## 🗂️ Project Structure

```
studymart/
├── server/                     # Node.js + Express backend
│   ├── models/
│   │   ├── User.js             # User schema (name, email, branch, year, phone)
│   │   ├── Product.js          # Product schema (title, images, price, commission)
│   │   ├── Order.js            # Order schema (payment flow, meeting details)
│   │   └── Message.js          # Chat message schema
│   ├── routes/
│   │   ├── auth.js             # Signup, login, logout
│   │   ├── products.js         # CRUD, interest, phone reveal, call verification
│   │   ├── orders.js           # Payment flow, ratings
│   │   ├── chat.js             # Chat history, rooms
│   │   └── users.js            # Profiles, notifications, report
│   ├── middleware/
│   │   └── auth.js             # JWT protect middleware
│   ├── socket/
│   │   └── chatSocket.js       # Socket.io real-time chat handler
│   ├── uploads/                # Uploaded images (auto-created)
│   ├── .env.example
│   ├── index.js                # Server entry point
│   └── package.json
│
├── client/                     # React frontend
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── context/
│   │   │   ├── AuthContext.jsx     # Global auth state
│   │   │   └── SocketContext.jsx   # Socket.io connection & events
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── SignupPage.jsx
│   │   │   ├── MarketplacePage.jsx
│   │   │   ├── ProductDetailPage.jsx
│   │   │   ├── CreateListingPage.jsx
│   │   │   ├── EditListingPage.jsx
│   │   │   ├── ChatPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── OrderDetailPage.jsx
│   │   │   └── ProfilePage.jsx
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Layout.jsx
│   │   │   │   └── Navbar.jsx
│   │   │   └── marketplace/
│   │   │       └── ProductCard.jsx
│   │   ├── utils/
│   │   │   └── api.js          # Axios instance with JWT interceptor
│   │   ├── App.jsx
│   │   └── index.js
│   └── package.json
│
├── package.json                # Root scripts (runs both concurrently)
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18+ ([download](https://nodejs.org))
- **MongoDB** running locally ([download](https://www.mongodb.com/try/download/community)) OR a MongoDB Atlas URI

---

### Step 1: Clone and Install

```bash
# Clone or extract the project
cd studymart

# Install all dependencies at once
npm run install:all
```

Or manually:
```bash
# Root
npm install

# Server
cd server && npm install

# Client
cd ../client && npm install
```

---

### Step 2: Configure Environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development

# Your MongoDB connection string
MONGO_URI=mongodb://localhost:27017/studymart

# Change this to a strong secret in production!
JWT_SECRET=studymart_super_secret_2024

JWT_EXPIRE=7d

# React dev server URL
CLIENT_URL=http://localhost:3000

# Commission percentage (default 3%)
COMMISSION_RATE=3
```

---

### Step 3: Start MongoDB

```bash
# macOS/Linux (Homebrew)
brew services start mongodb-community

# Or run directly
mongod --dbpath /data/db

# Windows (run as admin)
net start MongoDB
```

---

### Step 4: Run the Application

**Option A: Run both together (recommended)**
```bash
# From root directory
npm run dev
```

**Option B: Run separately**
```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 3000)
cd client && npm start
```

Open **http://localhost:3000** in your browser.

---

## 📡 API Reference

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/signup` | Register (requires @vnrvjiet.in) |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout (set offline) |

### Products
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/products` | Browse with search/filter |
| GET | `/api/products/:id` | Product details |
| POST | `/api/products` | Create listing |
| PUT | `/api/products/:id` | Edit listing |
| DELETE | `/api/products/:id` | Delete listing |
| POST | `/api/products/:id/interest` | Express interest (creates order + chat) |
| POST | `/api/products/:id/reveal-phone` | Confirm phone reveal |
| POST | `/api/products/:id/call-verified` | Confirm call happened |
| GET | `/api/products/seller/:userId` | Seller's listings |

### Orders
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/orders/my-purchases` | Buyer's orders |
| GET | `/api/orders/my-sales` | Seller's orders |
| GET | `/api/orders/:id` | Order detail |
| POST | `/api/orders/:id/mark-paid` | Buyer marks payment done |
| POST | `/api/orders/:id/confirm-payment` | Seller confirms payment received |
| POST | `/api/orders/:id/rate` | Rate other party |
| POST | `/api/orders/:id/set-meeting` | Save meeting details |

### Chat
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/chat/rooms` | All chat rooms |
| GET | `/api/chat/:roomId` | Message history |
| POST | `/api/chat/:roomId` | Send message (REST fallback) |

### Users
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/users/:id` | Public profile |
| PUT | `/api/users/profile` | Update own profile |
| GET | `/api/users/me/notifications` | Get notifications |
| PUT | `/api/users/me/notifications/read` | Mark all read |
| POST | `/api/users/:id/report` | Report a user |

---

## 🔄 Order / Transaction Flow

```
1. Seller posts item (status: available)
2. Buyer clicks "I'm Interested" → order created, chat opens
3. Buyer & Seller chat, negotiate via messages
4. Optional: Suggest meeting place/time via 📍 button in chat
5. Both confirm phone reveal → numbers shown
6. Both call each other → click "Call Verified"
   → item marked as Reserved
7. Exchange happens on campus
8. Buyer clicks "Mark as Paid"
9. Seller clicks "Confirm Payment Received"
   → order marked Completed 🎉
10. Both can leave star ratings
```

---

## 🔌 Socket.io Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `room:join` | Client → Server | Join a chat room |
| `room:leave` | Client → Server | Leave a chat room |
| `message:send` | Client → Server | Send a message |
| `message:receive` | Server → Client | Receive a message |
| `typing:start` | Client → Server | User started typing |
| `typing:stop` | Client → Server | User stopped typing |
| `meeting:propose` | Client → Server | Propose campus meeting |
| `user:online` | Server → Client | User came online |
| `user:offline` | Server → Client | User went offline |
| `users:online` | Server → Client | List of online user IDs |
| `notification:new` | Server → Client | New notification |
| `messages:read` | Server → Client | Messages marked read |

---

## 🗃️ Database Schemas

### User
```
name, email (@vnrvjiet.in only), password (hashed), branch, year (1-4),
phone (masked), isOnline, lastSeen, rating {average, count},
notifications [], reportCount
```

### Product
```
title, description, price, commission {rate, amount, total},
condition, category, images [], seller (ref), status,
interestedBuyer (ref), phoneReveal {buyerConfirmed, sellerConfirmed, revealed},
callVerification {buyerConfirmed, sellerConfirmed, verified},
payment {buyerMarkedPaid, sellerConfirmedReceived}, tags [], views
```

### Order
```
product (ref), buyer (ref), seller (ref),
pricing {itemPrice, commissionRate, commissionAmount, totalAmount},
status, meetingDetails {place, time},
callVerification {buyerConfirmed, sellerConfirmed},
payment {buyerMarkedPaid, sellerConfirmedReceived, completedAt},
rating {buyerRatedSeller, sellerRatedBuyer, reviews},
commission {amount}, chatRoomId
```

### Message
```
roomId, sender (ref), receiver (ref), product (ref),
content, type (text/system/meeting_proposal),
meetingData {place, time, status}, isRead, readAt
```

---

## 🛡️ Security Features

- JWT tokens with expiry
- `@vnrvjiet.in` email domain enforcement
- bcrypt password hashing (12 rounds)
- Protected API routes (auth middleware)
- Input validation via `express-validator`
- Sellers can only edit/delete their own listings
- Buyers/Sellers can only view their own orders
- Phone numbers masked until mutual consent

---

## 🔧 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, React Router 6, Tailwind CSS |
| Backend | Node.js, Express 4 |
| Database | MongoDB, Mongoose |
| Real-time | Socket.io 4 |
| Auth | JWT (jsonwebtoken), bcryptjs |
| HTTP Client | Axios |
| Validation | express-validator |

---

## 📱 Mobile Responsive

The app is fully responsive — works on mobile, tablet, and desktop with a hamburger nav menu on small screens.

---

## 🎓 Built for VNR VJIET Students

- Only `@vnrvjiet.in` email addresses can register
- Exchange is designed to happen on campus
- No real payment processing — everything is offline cash/UPI
- Meeting locations are campus-specific (library, canteen, etc.)
