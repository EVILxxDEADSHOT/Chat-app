# GhostChat — Backend Architecture

## Overview
Node.js + Express REST API with Socket.io real-time layer and MongoDB persistence.

---

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Express 5 |
| Database | MongoDB Atlas (via Mongoose) |
| Real-time | Socket.io |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| File Upload | Multer (stored as binary in MongoDB) |
| Rate Limiting | express-rate-limit |
| Security | Helmet, CORS |

---

## Project Structure
```
server/
├── server.js              # Entry point: Express + HTTP + Socket.io init
├── config/
│   ├── db.js              # MongoDB connection
│   └── cloudinary.js      # Cloudinary config (optional, not used by default)
├── controllers/
│   ├── authController.js   # signup, login, resetPassword
│   ├── chatController.js   # getMessages, deleteChatHistory
│   ├── fileController.js   # uploadFile (to MongoDB), getFile (serve binary)
│   ├── friendController.js # addFriend, getFriends, removeFriend, getPending
│   ├── groupController.js  # createGroup, getGroups, addMember
│   └── notificationController.js # getNotifications, markRead, markAllRead
├── middleware/
│   ├── auth.js             # JWT verification middleware
│   ├── rateLimiter.js      # API + auth + upload rate limiters
│   └── validate.js         # Input validation (signup, login)
├── models/
│   ├── User.js             # User schema (username, email, password, publicKey, uniqueId)
│   ├── Message.js          # Message schema + 24h TTL index for auto-delete
│   ├── File.js             # Binary file storage + 10-min TTL auto-delete
│   ├── Friend.js           # Friendship schema (pending/accepted)
│   ├── Group.js            # Group chat schema
│   └── Notification.js     # Notification schema (friend_request, friend_accepted, etc.)
├── routes/
│   ├── authRoutes.js       # POST /signup, /login, /reset-password
│   ├── chatRoutes.js       # GET /chats/:friendId, DELETE /chats/:friendId
│   ├── fileRoutes.js       # POST /upload, GET /:id
│   ├── friendRoutes.js     # POST /add, GET /, GET /pending, DELETE /:friendId
│   ├── groupRoutes.js      # POST /, GET /, POST /:id/members
│   ├── messageRoutes.js    # POST /send (REST fallback)
│   ├── notificationRoutes.js # GET /, PATCH /:id/read, PATCH /read-all
│   └── userRoutes.js       # GET /profile, PATCH /profile, GET /search
├── socket/
│   └── socketHandler.js    # All real-time event handlers
├── utils/
│   ├── encryption.js       # ECDH key pair generation (X25519)
│   └── generateUniqueId.js # GC-XXXX-XXXX format ID generator
└── uploads/                # (Legacy) local file storage directory
```

---

## API Endpoints

### Auth (`/api/auth`)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/signup` | Register new user → returns JWT + private key |
| POST | `/login` | Login → returns JWT |
| POST | `/reset-password` | Reset password via email + uniqueId verification |

### Friends (`/api/friends`)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/add` | Send friend request OR accept pending request |
| GET | `/` | Get accepted friends list |
| GET | `/pending` | Get pending friend requests |
| DELETE | `/:friendId` | Remove friend + delete all messages |

### Chats (`/api/chats`)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/:friendId` | Get paginated message history |
| DELETE | `/:friendId` | Delete all messages between two users |

### Files (`/api/files`)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/upload` | Upload file (stored as binary in MongoDB, 10-min TTL) |
| GET | `/:id` | Serve file by ID |

### Notifications (`/api/notifications`)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/` | Get paginated notifications |
| PATCH | `/:id/read` | Mark single notification as read |
| PATCH | `/read-all` | Mark all notifications as read |

---

## Socket.io Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `user:online` | `{ userId }` | Mark user as online |
| `message:send` | `{ senderId, receiverId, messageText, messageType, fileUrl, isGhost, ephemeralIV, authTag }` | Send encrypted message |
| `message:read` | `{ messageId }` | Mark single message as read |
| `message:read-batch` | `{ senderId, readerId }` | Bulk mark all messages from sender as read |
| `ghost:message` | `{ senderId, receiverId, messageText }` | Send ghost message (not persisted) |
| `chat:deleted` | `{ friendId }` | Notify friend that chat was deleted |
| `group:join` | `{ groupId }` | Join group room |
| `group:leave` | `{ groupId }` | Leave group room |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `message:receive` | `Message` | Incoming message |
| `message:status-update` | `{ messageId, status }` | Read/delivered status change |
| `message:sent-confirmation` | `{ messageId, status, timestamp }` | Confirm message was saved |
| `ghost:receive` | `{ senderId, messageText, isGhost, timestamp }` | Incoming ghost message |
| `user:status-change` | `{ userId, isOnline, lastSeen }` | Friend online/offline |
| `notification:new` | `Notification` | New notification |
| `chat:deleted` | `{ deletedBy }` | Chat cleared by friend |

---

## Security Features
- **End-to-End Encryption**: Messages encrypted with AES-256-GCM using ECDH-derived shared key
- **JWT Authentication**: All API routes (except auth) protected by JWT middleware
- **Password Hashing**: bcryptjs with 12 salt rounds
- **Rate Limiting**: Separate limiters for API, auth, and file upload
- **Helmet**: HTTP security headers
- **CORS**: Configurable cross-origin policy

---

## Auto-Deletion (TTL)
| Collection | TTL | Purpose |
|-----------|-----|---------|
| `messages` | 24 hours | Save database space; all messages auto-purge |
| `files` | 10 minutes | Shared files auto-delete to save storage |

---

## Environment Variables
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://...
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ENCRYPTION_KEY=your_32_char_key
```
