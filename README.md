<p align="center">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socketdotio&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
</p>

# 👻 GhostChat — Real-Time Encrypted Chat App

A privacy-first messaging platform with **end-to-end encryption**, **ghost messages** that self-destruct, **file sharing** with auto-deletion, and a beautiful dark-themed UI with multiple color palettes.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔐 **End-to-End Encryption** | AES-256-GCM via ECDH key exchange. Messages stored encrypted in the database |
| 👻 **Ghost Mode** | Ephemeral messages that self-destruct in 60 seconds. Never saved to DB |
| 📎 **File Sharing** | Share images & documents (up to 50MB). Files auto-delete after 10 minutes |
| 🗑️ **Auto-Delete Messages** | All messages purged from the database after 24 hours via MongoDB TTL |
| 😀 **Emoji Picker** | Built-in dark-themed emoji picker |
| 🎨 **4 Theme Palettes** | Phantom 👻 · Ocean 🌊 · Emerald 🌿 · Rose 🌸 |
| 🔔 **Real-Time Notifications** | Toast popups for background messages and friend requests |
| ✓✓ **Read Receipts** | Single tick → double tick → green double tick (read) |
| 🟢 **Online Status** | Real-time online/offline indicators for friends |
| 🔑 **Forgot Password** | Reset password using your email + unique ID |
| 💬 **Chat Management** | Delete chat history, remove friends directly from the chat menu |
| 🎞️ **Smooth Animations** | Slide, fade, scale, and bounce animations throughout the app |

---

## 🛠️ Tech Stack

### Frontend
- **React 19** + **Vite 8** — Lightning-fast dev & build
- **Tailwind CSS 3** — Utility-first styling with CSS variable theming
- **Zustand 5** — Lightweight state management
- **Socket.io Client** — Real-time communication
- **Web Crypto API** — Browser-native AES-GCM encryption

### Backend
- **Node.js** + **Express 5** — REST API
- **MongoDB Atlas** + **Mongoose** — Database with TTL indexes
- **Socket.io** — WebSocket server
- **JWT** + **bcryptjs** — Authentication
- **Helmet** + **CORS** — Security middleware
- **Multer** — File upload handling

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18+
- **MongoDB** (local or [MongoDB Atlas](https://cloud.mongodb.com))
- **npm** or **yarn**

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/ghostchat.git
cd ghostchat
```

### 2. Setup Backend
```bash
cd server
npm install
```

Create a `.env` file (copy from `.env.example`):
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ENCRYPTION_KEY=a_32_character_encryption_key_here
```

Start the server:
```bash
npm run dev
```

### 3. Setup Frontend
```bash
cd client
npm install
npm run dev
```

### 4. Open the App
Navigate to **http://localhost:5173** in your browser.

---

## 📁 Project Structure
```
ghostchat/
├── client/                   # React frontend
│   ├── src/
│   │   ├── api/              # Axios API endpoints
│   │   ├── components/       # Reusable UI components
│   │   │   ├── chat/         # ChatWindow, MessageBubble, MessageInput
│   │   │   ├── sidebar/      # Sidebar, FriendList, SearchBar
│   │   │   └── notifications/
│   │   ├── hooks/            # useEncryption (AES-GCM)
│   │   ├── pages/            # Landing, Login, Signup, Dashboard, ForgotPassword
│   │   ├── store/            # Zustand stores (auth, chat, socket, theme)
│   │   ├── App.jsx
│   │   └── index.css
│   ├── tailwind.config.js
│   └── package.json
│
├── server/                   # Node.js backend
│   ├── config/               # Database & Cloudinary config
│   ├── controllers/          # Route handlers
│   ├── middleware/            # Auth, validation, rate limiting
│   ├── models/               # Mongoose schemas (User, Message, File, Friend, etc.)
│   ├── routes/               # Express route definitions
│   ├── socket/               # Socket.io event handlers
│   ├── utils/                # Encryption helpers, ID generator
│   ├── server.js
│   └── package.json
│
├── docs/                     # Architecture documentation
│   ├── BACKEND_ARCHITECTURE.md
│   └── FRONTEND_ARCHITECTURE.md
│
└── README.md
```

---

## 🔒 How Encryption Works

```
┌──────────┐                     ┌──────────┐
│  Sender  │                     │ Receiver │
└────┬─────┘                     └────┬─────┘
     │                                │
     │  ECDH Key Exchange             │
     │  (sender.privateKey +          │
     │   receiver.publicKey)          │
     │  ───────────────────→          │
     │        Shared AES Key          │
     │                                │
     │  AES-256-GCM Encrypt           │
     │  message → ciphertext + IV     │
     │  ────────── socket ──────────→ │
     │                                │
     │                    AES-256-GCM Decrypt
     │                    ciphertext → message
     │                                │
```

- Messages are **encrypted before leaving the browser**
- The server only sees **base64 ciphertext** — never plaintext
- Private keys are stored in the browser's `localStorage`, never sent to the server

---

## 🎨 Themes

Switch themes from the three-dot menu in any chat:

| Phantom 👻 | Ocean 🌊 | Emerald 🌿 | Rose 🌸 |
|------------|---------|------------|---------|
| Deep violet | Sky blue | Forest green | Warm pink |

---

## 📝 API Documentation

See [docs/BACKEND_ARCHITECTURE.md](docs/BACKEND_ARCHITECTURE.md) for the full API reference including:
- REST endpoints (Auth, Friends, Chats, Files, Notifications)
- Socket.io events (bidirectional)
- Security features & rate limiting

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the ISC License.

---

<p align="center">
  Built with ❤️ by the GhostChat Team
</p>
