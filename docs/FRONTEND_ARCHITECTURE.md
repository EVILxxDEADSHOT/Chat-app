# GhostChat — Frontend Architecture

## Overview
React 19 SPA with Vite, Tailwind CSS, Zustand state management, and Socket.io real-time.

---

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Framework | React 19 |
| Bundler | Vite 8 |
| Styling | Tailwind CSS 3 + CSS Variables |
| State | Zustand 5 |
| Routing | React Router DOM 7 |
| HTTP | Axios |
| Real-time | socket.io-client |
| Icons | Lucide React |
| Emoji | emoji-picker-react |
| Toasts | react-hot-toast |
| Date/Time | date-fns |

---

## Project Structure
```
client/src/
├── main.jsx                      # React root
├── App.jsx                       # Routes, theme init, toast config
├── index.css                     # Tailwind directives + CSS variable defaults
│
├── api/
│   └── endpoints.js              # Axios instance + all API methods
│
├── store/
│   ├── authStore.js              # User session, JWT, private key (Zustand)
│   ├── chatStore.js              # Active chat, messages, friends, notifications
│   ├── socketStore.js            # Socket.io connection lifecycle
│   └── themeStore.js             # 4-palette theme system with CSS variables
│
├── hooks/
│   └── useEncryption.js          # AES-256-GCM encrypt/decrypt via Web Crypto API
│
├── pages/
│   ├── LandingPage.jsx           # Public marketing/hero page
│   ├── LoginPage.jsx             # Email + password login
│   ├── SignupPage.jsx            # Register with username, email, password
│   ├── ForgotPasswordPage.jsx    # Reset password via email + uniqueId
│   └── DashboardPage.jsx         # Main app: sidebar + chat + socket listeners
│
└── components/
    ├── chat/
    │   ├── ChatWindow.jsx        # Chat header, message list, 3-dot menu, theme picker
    │   ├── MessageBubble.jsx     # Single message: text, file preview, status ticks, ghost timer
    │   └── MessageInput.jsx      # Text input, emoji picker, file attach, ghost toggle
    ├── sidebar/
    │   ├── Sidebar.jsx           # Tab bar (Chats, Groups, Find, Alerts)
    │   ├── FriendList.jsx        # Friend list with toggle-open behavior
    │   ├── GroupList.jsx         # Group chat list
    │   └── SearchBar.jsx        # Search users by unique ID
    └── notifications/
        └── NotificationPanel.jsx # Notifications with Accept/Ignore for friend requests
```

---

## State Architecture (Zustand)

### `authStore`
- `user` — Current user object (persisted to localStorage)
- `token` — JWT token
- `privateKey` — E2E encryption private key (set only on signup)
- `setAuth()`, `logout()`, `updateUser()`

### `chatStore`
- `activeChat` — Currently selected chat `{ type, id, name, publicKey, ... }`
- `messages` — Messages array for the active chat
- `friends` — Accepted friends list
- `notifications` — Notification list + unread count
- `addMessage()`, `updateMessageStatus()`, `fetchFriends()`

### `socketStore`
- `socket` — Socket.io client instance
- `initSocket(token)` — Connect with JWT auth
- `disconnectSocket()` — Clean disconnect

### `themeStore`
- `currentTheme` — Active palette key (persisted to localStorage)
- 4 palettes: Phantom 👻, Ocean 🌊, Emerald 🌿, Rose 🌸
- `setTheme()` — Updates CSS variables on `:root`

---

## Encryption Flow
```
Sender                                      Receiver
──────                                      ────────
privateKey (local)                          privateKey (local)
     +                                          +
friend.publicKey ──→ ECDH SHA-256 ──→ AES Key   friend.publicKey
                                    │
                      encryptMessage(text, aesKey)
                      ↓
                 ciphertext + IV
                 (sent via socket)
                      ↓
                      │                   decryptMessage(cipher, IV, aesKey)
                      └──────────────────→ plaintext
```

---

## Theme System
CSS variables on `:root` control all theme colors:
```css
--color-primary: 124 58 237;        /* RGB channels */
--color-primary-light: 167 139 250;
--color-dark-bg: 15 15 26;
--color-dark-surface: 26 26 46;
--color-dark-panel: 22 33 62;
--color-accent-ghost: 99 102 241;
--color-accent-green: 16 185 129;
```
Tailwind uses `rgb(var(--color-*) / <alpha-value>)` for opacity modifier support.

---

## Key Features

### Ghost Mode 👻
- Messages relay via socket only (never stored in DB)
- 60-second countdown timer on each bubble
- Bubble disappears when timer hits 0
- Visual: purple glow + flame icon

### File Sharing 📎
- Paperclip button opens native file picker
- Supported: images, PDFs, docs, spreadsheets (max 50MB)
- Files stored in MongoDB with 10-minute TTL
- Images render inline; documents show as download links

### Animations
- `animate-fade-in` — Tab switch cross-fade
- `animate-slide-up` — Message entrance
- `animate-scale-in` — Dropdown menus
- `animate-bounce-in` — Interactive elements
- `animate-toast-slide` — Toast notifications

### Toast Notifications
- Background messages: "💬 New message from {name}" (2s)
- Ghost messages: "👻 Ghost message received" (2s)
- Notifications: "🔔 {title}" (2.5s)
