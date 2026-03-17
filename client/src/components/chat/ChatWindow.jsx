import React, { useEffect, useRef, useState } from 'react';
import useChatStore from '../../store/chatStore';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';
import { chatAPI, groupAPI, friendAPI } from '../../api/endpoints';
import useEncryption from '../../hooks/useEncryption';
import useSocketStore from '../../store/socketStore';

import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import { Shield, Phone, Video, MoreVertical, Trash2, UserMinus, Palette, X } from 'lucide-react';
import toast from 'react-hot-toast';

const ChatWindow = () => {
  const { activeChat, messages, setMessages, setActiveChat, fetchFriends } = useChatStore();
  const { user } = useAuthStore();
  const { socket } = useSocketStore();
  const { deriveClientKey, decryptMessage } = useEncryption();
  const { currentTheme, setTheme, themes } = useThemeStore();
  
  const [loading, setLoading] = useState(true);
  const [cryptoKey, setCryptoKey] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // 'deleteChat' | 'removeFriend' | null
  
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const menuRef = useRef(null);

  // Close menu on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
        setShowThemePicker(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Derive encryption key
  useEffect(() => {
    const setupEncryption = async () => {
      if (activeChat?.type === 'friend' && activeChat.publicKey) {
        const key = await deriveClientKey(activeChat.publicKey);
        setCryptoKey(key);
      } else {
        setCryptoKey(null);
      }
    };
    setupEncryption();
  }, [activeChat]);

  // Load chat history
  useEffect(() => {
    if (!activeChat) return;
    
    const loadHistory = async () => {
      setLoading(true);
      try {
        let res;
        if (activeChat.type === 'friend') {
          res = await chatAPI.getChatHistory(activeChat.id);
        } else {
          res = await groupAPI.getGroupMessages(activeChat.id);
        }
        
        let loadedMessages = res.data.data || [];

        if (cryptoKey && loadedMessages.length > 0) {
          loadedMessages = await Promise.all(loadedMessages.map(async (msg) => {
            if (msg.messageText && msg.ephemeralIV) {
              try {
                const decrypted = await decryptMessage(msg.messageText, msg.ephemeralIV, cryptoKey);
                return { ...msg, decryptedText: decrypted };
              } catch {
                return msg;
              }
            }
            return msg;
          }));
        }

        setMessages(loadedMessages);

        // Auto-mark all messages from the friend as read
        if (activeChat.type === 'friend' && socket) {
          socket.emit('message:read-batch', {
            senderId: activeChat.id,
            readerId: user._id,
          });
        }
      } catch (error) {
        console.error('Load messages error:', error);
        toast.error('Failed to load messages');
        setMessages([]);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [activeChat, setMessages]);

  // Join socket room if group
  useEffect(() => {
    if (socket && activeChat?.type === 'group') {
      socket.emit('group:join', { groupId: activeChat.id });
    }
    return () => {
      if (socket && activeChat?.type === 'group') {
        socket.emit('group:leave', { groupId: activeChat.id });
      }
    };
  }, [activeChat, socket]);

  // ── Actions ──
  const handleDeleteChat = async () => {
    try {
      await chatAPI.deleteHistory(activeChat.id);
      setMessages([]);

      // Notify the other user in real-time via socket
      if (socket) {
        socket.emit('chat:deleted', { friendId: activeChat.id });
      }

      toast.success('Chat history deleted');
      setConfirmAction(null);
      setShowMenu(false);
    } catch (err) {
      toast.error('Failed to delete chat');
    }
  };

  const handleRemoveFriend = async () => {
    try {
      await friendAPI.removeFriend(activeChat.id);
      toast.success('Friend removed');
      setConfirmAction(null);
      setShowMenu(false);
      setActiveChat(null);
      await fetchFriends();
    } catch (err) {
      toast.error('Failed to remove friend');
    }
  };

  if (!activeChat) return null;

  return (
    <div className="flex flex-col h-full bg-dark-bg relative animate-fade-in">
      {/* Chat Header */}
      <div className="h-16 px-6 glass-panel border-b border-white/5 flex items-center justify-between shrink-0 z-20 shadow-sm relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-dark-bg border border-white/10 flex items-center justify-center text-primary-light font-bold overflow-hidden relative">
            {activeChat.avatar ? (
              <img src={activeChat.avatar} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-lg">{activeChat.name?.charAt(0) || activeChat.username?.charAt(0)}</span>
            )}
            {activeChat.type === 'friend' && activeChat.isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-accent-green border-2 border-dark-surface rounded-full"></div>
            )}
          </div>
          <div>
            <h2 className="font-semibold text-white tracking-tight flex items-center gap-2">
              {activeChat.name || activeChat.username}
              {activeChat.type === 'friend' && <Shield className="w-3.5 h-3.5 text-primary opacity-70" title="End-to-End Encrypted" />}
            </h2>
            <p className="text-xs text-text-muted">
              {activeChat.type === 'friend' 
                ? (activeChat.isOnline ? <span className="text-accent-green font-medium">Online</span> : 'Offline') 
                : `${activeChat.members?.length || 0} members`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 text-text-muted relative" ref={menuRef}>
          {activeChat.type === 'friend' && (
            <>
              <button className="p-2 hover:text-white hover:bg-white/5 rounded-full transition-colors"><Phone className="w-5 h-5" /></button>
              <button className="p-2 hover:text-white hover:bg-white/5 rounded-full transition-colors"><Video className="w-5 h-5" /></button>
            </>
          )}
          <button 
            onClick={() => { setShowMenu(!showMenu); setShowThemePicker(false); }}
            className="p-2 hover:text-white hover:bg-white/5 rounded-full transition-colors ml-2"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {/* ── Dropdown Menu ── */}
          {showMenu && (
            <div className="absolute right-0 top-12 w-52 bg-dark-surface border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 animate-scale-in">
              {activeChat.type === 'friend' && (
                <>
                  <button
                    onClick={() => setConfirmAction('deleteChat')}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-muted hover:bg-white/5 hover:text-white transition-colors"
                  >
                    <Trash2 className="w-4 h-4" /> Delete Chat
                  </button>
                  <button
                    onClick={() => setConfirmAction('removeFriend')}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-accent-error hover:bg-accent-error/10 transition-colors"
                  >
                    <UserMinus className="w-4 h-4" /> Remove Friend
                  </button>
                  <div className="border-t border-white/5"></div>
                </>
              )}
              <button
                onClick={() => { setShowThemePicker(!showThemePicker); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-muted hover:bg-white/5 hover:text-white transition-colors"
              >
                <Palette className="w-4 h-4" /> Change Theme
              </button>

              {/* Theme sub-menu */}
              {showThemePicker && (
                <div className="px-3 py-2 space-y-1 border-t border-white/5 animate-fade-in">
                  {Object.entries(themes).map(([key, t]) => (
                    <button
                      key={key}
                      onClick={() => { setTheme(key); setShowMenu(false); setShowThemePicker(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                        currentTheme === key 
                          ? 'bg-white/10 text-white font-medium' 
                          : 'text-text-muted hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className="text-base">{t.emoji}</span>
                      <span>{t.name}</span>
                      {currentTheme === key && (
                        <div className="ml-auto w-2 h-2 rounded-full" style={{ background: t.primary }}></div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Confirmation Modal ── */}
      {confirmAction && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center animate-fade-in">
          <div className="bg-dark-surface border border-white/10 rounded-2xl p-6 max-w-sm w-full mx-4 animate-scale-in shadow-2xl">
            <h3 className="text-lg font-semibold text-white mb-2">
              {confirmAction === 'deleteChat' ? '🗑️ Delete Chat?' : '❌ Remove Friend?'}
            </h3>
            <p className="text-sm text-text-muted mb-6">
              {confirmAction === 'deleteChat' 
                ? 'This will permanently delete all messages in this chat for both users.' 
                : `This will remove ${activeChat.username} from your friends list and delete all chat history.`}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction === 'deleteChat' ? handleDeleteChat : handleRemoveFriend}
                className="flex-1 py-2.5 rounded-xl bg-accent-error text-white text-sm font-medium hover:bg-red-500 transition-colors"
              >
                {confirmAction === 'deleteChat' ? 'Delete' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 py-6 scroll-smooth custom-scrollbar relative"
        style={{ backgroundImage: 'radial-gradient(circle at center, rgba(124,58,237,0.03) 0%, transparent 100%)' }}
      >
        {activeChat.type === 'friend' && (
          <div className="flex justify-center mb-8 animate-fade-in">
            <div className="bg-primary/10 border border-primary/20 text-primary-light text-xs py-1.5 px-4 rounded-full flex items-center gap-2 shadow-[0_0_10px_rgba(124,58,237,0.1)]">
              <Shield className="w-3.5 h-3.5" /> Messages are end-to-end encrypted • Auto-delete in 24h
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center text-text-muted py-10 opacity-50 flex flex-col items-center">
             <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mb-3"></div>
             Loading history...
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((msg, idx) => {
              const isMine = msg.senderId?._id === user._id || msg.senderId === user._id;
              const displayText = msg.decryptedText || msg.displayText || msg.messageText || '';
              
              return (
                <MessageBubble 
                  key={msg._id || `temp-${idx}`} 
                  msg={{...msg, displayText}} 
                  isMine={isMine} 
                  cryptoKey={cryptoKey}
                />
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="shrink-0 z-10 glass-panel">
        <MessageInput cryptoKey={cryptoKey} />
      </div>
    </div>
  );
};

export default ChatWindow;
