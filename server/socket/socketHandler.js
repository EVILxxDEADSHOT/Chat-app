const User = require('../models/User');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Friend = require('../models/Friend');

// In-memory map: userId → socketId
const onlineUsers = new Map();

const initializeSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ──────────────────────────────────────
    // 🟢 PRESENCE: Online / Offline
    // ──────────────────────────────────────

    socket.on('user:online', async ({ userId }) => {
      try {
        onlineUsers.set(userId, socket.id);
        socket.userId = userId;

        // Join personal room for targeted events
        socket.join(userId);

        // Update DB
        await User.findByIdAndUpdate(userId, { isOnline: true });

        // Broadcast status change to friends
        const friendships = await Friend.find({
          $or: [{ userId }, { friendId: userId }],
          status: 'accepted',
        });

        friendships.forEach((f) => {
          const friendId =
            f.userId.toString() === userId ? f.friendId.toString() : f.userId.toString();
          io.to(friendId).emit('user:status-change', {
            userId,
            isOnline: true,
            lastSeen: null,
          });
        });

        console.log(`🟢 User online: ${userId}`);
      } catch (error) {
        console.error('user:online error:', error);
      }
    });

    // ──────────────────────────────────────
    // 💬 DIRECT MESSAGES
    // ──────────────────────────────────────

    socket.on('message:send', async (data) => {
      try {
        const {
          senderId,
          receiverId,
          messageText,
          messageType,
          fileUrl,
          isGhost,
          ephemeralIV,
          authTag,
        } = data;

        // Ghost Mode — relay only, don't persist
        if (isGhost) {
          io.to(receiverId).emit('ghost:receive', {
            senderId,
            receiverId,
            messageText,
            messageType: messageType || 'text',
            isGhost: true,
            timestamp: new Date(),
          });
          return;
        }

        // Persist to DB
        const message = await Message.create({
          senderId,
          receiverId,
          messageText,
          messageType: messageType || 'text',
          fileUrl: fileUrl || '',
          status: 'sent',
          ephemeralIV: ephemeralIV || '',
          authTag: authTag || '',
        });

        const populatedMessage = await message.populate([
          { path: 'senderId', select: 'username avatar' },
          { path: 'receiverId', select: 'username avatar' },
        ]);

        // Deliver to receiver if online
        io.to(receiverId).emit('message:receive', populatedMessage);

        // If receiver is online, auto-mark as delivered
        if (onlineUsers.has(receiverId)) {
          message.status = 'delivered';
          await message.save();

          io.to(senderId).emit('message:status-update', {
            messageId: message._id,
            status: 'delivered',
          });
        }

        // Confirm to sender
        io.to(senderId).emit('message:sent-confirmation', {
          messageId: message._id,
          status: message.status,
          timestamp: message.createdAt,
        });
      } catch (error) {
        console.error('message:send error:', error);
      }
    });

    // 📩 Delivery confirmation from recipient
    socket.on('message:delivered', async ({ messageId }) => {
      try {
        const message = await Message.findById(messageId);
        if (message && message.status === 'sent') {
          message.status = 'delivered';
          await message.save();

          io.to(message.senderId.toString()).emit('message:status-update', {
            messageId,
            status: 'delivered',
          });
        }
      } catch (error) {
        console.error('message:delivered error:', error);
      }
    });

    // 📩 Read confirmation from recipient (single message)
    socket.on('message:read', async ({ messageId }) => {
      try {
        const message = await Message.findById(messageId);
        if (message && message.status !== 'read') {
          message.status = 'read';
          await message.save();

          io.to(message.senderId.toString()).emit('message:status-update', {
            messageId,
            status: 'read',
          });
        }
      } catch (error) {
        console.error('message:read error:', error);
      }
    });

    // 📩 Batch read confirmation (mark all messages from a sender as read)
    socket.on('message:read-batch', async ({ senderId, readerId }) => {
      try {
        // Find all unread messages from senderId to readerId
        const unreadMessages = await Message.find({
          senderId,
          receiverId: readerId,
          status: { $ne: 'read' },
        });

        if (unreadMessages.length > 0) {
          // Bulk update in DB
          await Message.updateMany(
            { senderId, receiverId: readerId, status: { $ne: 'read' } },
            { status: 'read' }
          );

          // Notify the sender about each message being read
          unreadMessages.forEach((msg) => {
            io.to(senderId).emit('message:status-update', {
              messageId: msg._id,
              status: 'read',
            });
          });
        }
      } catch (error) {
        console.error('message:read-batch error:', error);
      }
    });

    // 🗑️ Chat deleted — relay to the other user for real-time clear
    socket.on('chat:deleted', ({ friendId }) => {
      io.to(friendId).emit('chat:deleted', {
        deletedBy: socket.userId,
      });
    });

    // ──────────────────────────────────────
    // 👻 GHOST MODE
    // ──────────────────────────────────────

    socket.on('ghost:message', ({ senderId, receiverId, messageText }) => {
      io.to(receiverId).emit('ghost:receive', {
        senderId,
        receiverId,
        messageText,
        isGhost: true,
        timestamp: new Date(),
      });
    });

    // ──────────────────────────────────────
    // 👥 GROUP CHAT
    // ──────────────────────────────────────

    socket.on('group:join', ({ groupId }) => {
      socket.join(`group:${groupId}`);
      console.log(`👥 User ${socket.userId} joined group ${groupId}`);
    });

    socket.on('group:leave', ({ groupId }) => {
      socket.leave(`group:${groupId}`);
      console.log(`👥 User ${socket.userId} left group ${groupId}`);
    });

    socket.on('group:message', async (data) => {
      try {
        const { groupId, senderId, messageText, messageType, fileUrl, ephemeralIV, authTag } =
          data;

        const message = await Message.create({
          senderId,
          groupId,
          messageText,
          messageType: messageType || 'text',
          fileUrl: fileUrl || '',
          status: 'sent',
          ephemeralIV: ephemeralIV || '',
          authTag: authTag || '',
        });

        const populatedMessage = await message.populate(
          'senderId',
          'username avatar'
        );

        // Broadcast to all group members (except sender)
        socket.to(`group:${groupId}`).emit('group:receive', populatedMessage);

        // Confirm to sender
        io.to(senderId).emit('message:sent-confirmation', {
          messageId: message._id,
          status: 'sent',
          timestamp: message.createdAt,
        });
      } catch (error) {
        console.error('group:message error:', error);
      }
    });

    // ──────────────────────────────────────
    // ⌨️ TYPING INDICATORS
    // ──────────────────────────────────────

    socket.on('user:typing', ({ senderId, receiverId, groupId }) => {
      if (groupId) {
        socket.to(`group:${groupId}`).emit('user:typing', { senderId, groupId });
      } else if (receiverId) {
        io.to(receiverId).emit('user:typing', { senderId });
      }
    });

    socket.on('user:stop-typing', ({ senderId, receiverId, groupId }) => {
      if (groupId) {
        socket.to(`group:${groupId}`).emit('user:stop-typing', { senderId, groupId });
      } else if (receiverId) {
        io.to(receiverId).emit('user:stop-typing', { senderId });
      }
    });

    // ──────────────────────────────────────
    // 🔔 NOTIFICATIONS (Server → Client push)
    // ──────────────────────────────────────

    // Utility: push a notification to a user in real time
    socket.on('notification:push', async ({ userId, notification }) => {
      io.to(userId).emit('notification:new', notification);
    });

    // ──────────────────────────────────────
    // 🔴 DISCONNECT
    // ──────────────────────────────────────

    socket.on('disconnect', async () => {
      try {
        const userId = socket.userId;

        if (userId) {
          onlineUsers.delete(userId);

          const lastSeen = new Date();
          await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastSeen,
          });

          // Broadcast offline status to friends
          const friendships = await Friend.find({
            $or: [{ userId }, { friendId: userId }],
            status: 'accepted',
          });

          friendships.forEach((f) => {
            const friendId =
              f.userId.toString() === userId
                ? f.friendId.toString()
                : f.userId.toString();
            io.to(friendId).emit('user:status-change', {
              userId,
              isOnline: false,
              lastSeen,
            });
          });

          console.log(`🔴 User offline: ${userId}`);
        }

        console.log(`🔌 Socket disconnected: ${socket.id}`);
      } catch (error) {
        console.error('disconnect error:', error);
      }
    });
  });
};

// Export both the initializer and the online users map (for use in controllers)
module.exports = { initializeSocket, onlineUsers };
