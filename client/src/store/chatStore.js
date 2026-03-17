import { create } from 'zustand';
import { friendAPI } from '../api/endpoints';

const useChatStore = create((set, get) => ({
  activeChat: null, // { type: 'friend' | 'group', id, name, avatar, publicKey? }
  messages: [],
  groups: [],
  friends: [],
  pendingRequests: [],
  notifications: [],
  unreadNotifications: 0,
  isTyping: false,

  setActiveChat: (chat) => set({ activeChat: chat, messages: [] }),
  
  setMessages: (messages) => set({ messages }),
  
  addMessage: (message) => set((state) => {
    const { activeChat } = state;
    if (!activeChat) return state;

    const isGroupMatch = activeChat.type === 'group' && message.groupId === activeChat.id;
    const isFriendMatch = activeChat.type === 'friend' && 
      (message.senderId?._id === activeChat.id || message.receiverId?._id === activeChat.id ||
       message.senderId === activeChat.id || message.receiverId === activeChat.id);

    if (isGroupMatch || isFriendMatch) {
      return { messages: [...state.messages, message] };
    }
    return state;
  }),

  updateMessageStatus: (messageId, status) => set((state) => ({
    messages: state.messages.map((msg) =>
      msg._id === messageId ? { ...msg, status } : msg
    ),
  })),

  setFriends: (friends) => set({ friends }),

  fetchFriends: async () => {
    try {
      const res = await friendAPI.getFriends();
      set({ friends: res.data.data || [] });
    } catch (err) {
      console.error('Failed to fetch friends', err);
    }
  },
  
  updateFriendStatus: (userId, isOnline, lastSeen) => set((state) => {
    const updatedFriends = state.friends.map((f) => 
      f._id === userId ? { ...f, isOnline, lastSeen: lastSeen || f.lastSeen } : f
    );
    
    let updatedActiveChat = state.activeChat;
    if (state.activeChat && state.activeChat.type === 'friend' && state.activeChat.id === userId) {
      updatedActiveChat = {
        ...state.activeChat,
        isOnline,
        lastSeen: lastSeen || state.activeChat.lastSeen
      };
    }

    return { friends: updatedFriends, activeChat: updatedActiveChat };
  }),

  setGroups: (groups) => set({ groups }),
  
  setNotifications: (data) => {
    // Handle both { notifications: [...], unreadCount } and { data: [...], unreadCount }
    const notifs = data.notifications || data.data || [];
    const unread = data.unreadCount ?? 0;
    set({ notifications: notifs, unreadNotifications: unread });
  },

  addNotification: (notification) => set((state) => ({
    notifications: [notification, ...state.notifications],
    unreadNotifications: state.unreadNotifications + 1
  })),

  clearTyping: () => set({ isTyping: false }),
  setTyping: () => set({ isTyping: true }),
}));

export default useChatStore;
