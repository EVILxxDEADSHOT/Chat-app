import React, { useEffect, useState } from 'react';
import useAuthStore from '../store/authStore';
import useSocketStore from '../store/socketStore';
import useChatStore from '../store/chatStore';
import { friendAPI, notificationAPI } from '../api/endpoints';

import Sidebar from '../components/sidebar/Sidebar';
import ChatWindow from '../components/chat/ChatWindow';
import { Menu } from 'lucide-react';
import toast from 'react-hot-toast';

const DashboardPage = () => {
  const { user } = useAuthStore();
  const { initSocket, disconnectSocket, socket } = useSocketStore();
  const { 
    activeChat, 
    setFriends, 
    addMessage, 
    updateMessageStatus,
    updateFriendStatus,
    addNotification,
    setNotifications,
    friends
  } = useChatStore();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(true);

  // Initialize socket and fetch initial data
  useEffect(() => {
    if (user) {
      initSocket(user._id);
      
      const loadData = async () => {
        try {
          const [friendsRes, notifsRes] = await Promise.all([
            friendAPI.getFriends(),
            notificationAPI.getNotifications()
          ]);
          setFriends(friendsRes.data.data);
          setNotifications(notifsRes.data);
        } catch (err) {
          console.error('Failed to load dashboard data', err);
        }
      };
      
      loadData();
    }

    return () => {
      disconnectSocket();
    };
  }, [user]);

  // Handle socket events
  useEffect(() => {
    if (!socket) return;

    // Incoming normal message
    socket.on('message:receive', (message) => {
      const currentChat = useChatStore.getState().activeChat;
      const senderId = message.senderId?._id || message.senderId;
      
      // Show toast popup if message is from a different chat
      if (!currentChat || currentChat.id !== senderId) {
        const senderName = message.senderId?.username || 'Someone';
        toast(
          `New message from ${senderName}`,
          {
            icon: '💬',
            duration: 2000,
            style: {
              background: 'rgb(22 33 62)',
              color: '#f1f5f9',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              fontSize: '14px',
            },
          }
        );
      } else {
        // Auto-mark as read if the message is in the active chat
        socket.emit('message:read-batch', {
          senderId: senderId,
          readerId: user._id,
        });
      }
      
      addMessage(message);
    });

    // Incoming ghost message
    socket.on('ghost:receive', (message) => {
      const currentChat = useChatStore.getState().activeChat;
      const senderId = message.senderId?._id || message.senderId;
      
      if (!currentChat || currentChat.id !== senderId) {
        toast('👻 Ghost message received', {
          duration: 2000,
          style: {
            background: '#1a1a3e',
            color: '#a78bfa',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '12px',
            fontSize: '14px',
          },
        });
      }
      
      addMessage(message);
    });

    // Message status updates
    socket.on('message:status-update', ({ messageId, status }) => {
      updateMessageStatus(messageId, status);
    });

    socket.on('message:sent-confirmation', ({ messageId, status }) => {
      updateMessageStatus(messageId, status);
    });

    // Presence updates
    socket.on('user:status-change', ({ userId, isOnline, lastSeen }) => {
      updateFriendStatus(userId, isOnline, lastSeen);
    });

    // Notifications
    socket.on('notification:new', (notification) => {
      addNotification(notification);

      // Auto-refresh friend list when a friendship status changes
      if (notification.type === 'friend_accepted' || notification.type === 'friend_request_accepted') {
        useChatStore.getState().fetchFriends();
      }

      // Quick toast for friend requests, etc.
      toast(notification.title, {
        icon: '🔔',
        duration: 2500,
        style: {
          background: 'rgb(22 33 62)',
          color: '#f1f5f9',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '12px',
          fontSize: '14px',
        },
      });
    });

    // Chat deleted by friend — clear messages in real-time
    socket.on('chat:deleted', ({ deletedBy }) => {
      const currentChat = useChatStore.getState().activeChat;
      if (currentChat && currentChat.id === deletedBy) {
        useChatStore.getState().setMessages([]);
        toast('Chat history was cleared', { icon: '🗑️', duration: 2000 });
      }
    });

    return () => {
      socket.off('message:receive');
      socket.off('ghost:receive');
      socket.off('message:status-update');
      socket.off('message:sent-confirmation');
      socket.off('user:status-change');
      socket.off('notification:new');
      socket.off('chat:deleted');
    };
  }, [socket]);

  // Close sidebar on mobile when a chat is selected
  useEffect(() => {
    if (activeChat && window.innerWidth < 768) {
      setMobileSidebarOpen(false);
    }
  }, [activeChat]);

  return (
    <div className="h-screen w-full bg-dark-bg flex overflow-hidden dashboard-lock">
      
      {/* Mobile Sidebar Toggle */}
      {!mobileSidebarOpen && (
        <button 
          onClick={() => setMobileSidebarOpen(true)}
          className="md:hidden absolute top-4 left-4 z-50 p-2 bg-dark-surface rounded-full shadow-lg border border-white/10 text-white"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}

      {/* Sidebar Panel */}
      <div className={`
        absolute md:relative z-40 h-full w-full md:w-[350px] lg:w-[400px] flex-shrink-0 transition-transform duration-300 ease-in-out
        ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
      </div>

      {/* Chat Area Panel */}
      <div className="flex-1 h-full min-w-0 bg-dark-bg relative z-0">
        {activeChat ? (
          <ChatWindow />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 hidden md:flex animate-fade-in">
            <div className="w-24 h-24 bg-dark-surface rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(124,58,237,0.15)] animate-pulse-slow">
              <span className="text-4xl">👻</span>
            </div>
            <h2 className="text-2xl font-semibold mb-2">Welcome to GhostChat</h2>
            <p className="text-text-muted max-w-sm">
              Select a chat from the sidebar or start a new conversation. Messages are end-to-end encrypted and auto-delete after 24 hours.
            </p>
          </div>
        )}
      </div>

    </div>
  );
};

export default DashboardPage;
