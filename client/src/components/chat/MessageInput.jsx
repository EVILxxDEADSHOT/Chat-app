import React, { useState, useRef, useEffect } from 'react';
import useAuthStore from '../../store/authStore';
import useChatStore from '../../store/chatStore';
import useSocketStore from '../../store/socketStore';
import useEncryption from '../../hooks/useEncryption';
import { fileAPI } from '../../api/endpoints';
import EmojiPicker from 'emoji-picker-react';
import { Send, Ghost, Smile, Link2, Paperclip, X, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MessageInput = ({ cryptoKey }) => {
  const [text, setText] = useState('');
  const [isGhost, setIsGhost] = useState(false);
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  
  const { user } = useAuthStore();
  const { activeChat } = useChatStore();
  const { socket } = useSocketStore();
  const { encryptMessage } = useEncryption();
  const emojiRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) {
        setShowEmoji(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const onEmojiClick = (emojiData) => {
    setText(prev => prev + emojiData.emoji);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File must be under 50MB');
      return;
    }
    setSelectedFile(file);
  };

  const clearFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadFile = async () => {
    if (!selectedFile) return null;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const res = await fileAPI.uploadFile(formData);
      return res.data.data;
    } catch (err) {
      console.error('File upload error:', err);
      toast.error('Failed to upload file');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!text.trim() && !selectedFile) || sending) return;
    if (!socket) return toast.error('Not connected to server. Try refreshing.');
    
    setSending(true);
    setShowEmoji(false);
    const originalText = text.trim();
    setText('');

    try {
      let fileData = null;
      if (selectedFile) {
        fileData = await uploadFile();
        if (!fileData) {
          setSending(false);
          setText(originalText);
          return;
        }
        clearFile();
      }

      const messageText = fileData 
        ? (originalText || `📎 ${fileData.originalName}`)
        : originalText;

      const { ciphertext, iv, authTag } = await encryptMessage(messageText, cryptoKey);

      const messageType = fileData ? 'file' : 'text';

      const payload = {
        messageText: ciphertext,
        ephemeralIV: iv,
        authTag: authTag,
        isGhost: isGhost,
        messageType,
        fileUrl: fileData?.url || '',
      };
      
      if (activeChat.type === 'friend') {
        payload.receiverId = activeChat.id;
      } else if (activeChat.type === 'group') {
        payload.groupId = activeChat.id;
      }

      socket.emit('message:send', { ...payload, senderId: user._id });

      const { addMessage } = useChatStore.getState();
      addMessage({
        _id: isGhost ? `ghost-${Date.now()}` : `temp-${Date.now()}`,
        senderId: { _id: user._id, username: user.username },
        receiverId: activeChat.id,
        messageText: ciphertext,
        displayText: messageText,
        messageType,
        fileUrl: fileData?.url || '',
        fileName: fileData?.originalName || '',
        isGhost: isGhost,
        createdAt: new Date().toISOString(),
        status: 'sent',
        ephemeralIV: iv,
        authTag: authTag,
      });
      
    } catch (err) {
      console.error('Send Message Error:', err);
      toast.error('Failed to send message');
      setText(originalText);
    } finally {
      setSending(false);
    }
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    if (activeChat.type === 'friend' && socket) {
      socket.emit('typing:start', { receiverId: activeChat.id });
      setTimeout(() => {
        socket.emit('typing:stop', { receiverId: activeChat.id });
      }, 2000);
    }
  };

  const isImage = selectedFile?.type?.startsWith('image/');

  return (
    <div className={`p-4 transition-all duration-300 ${isGhost ? 'bg-[#120f26]' : 'bg-transparent'}`}>
      {/* Emoji Picker */}
      {showEmoji && (
        <div ref={emojiRef} className="absolute bottom-24 left-4 z-50 animate-scale-in">
          <EmojiPicker 
            onEmojiClick={onEmojiClick} 
            theme="dark"
            width={320}
            height={400}
            searchPlaceholder="Search emoji..."
            previewConfig={{ showPreview: false }}
          />
        </div>
      )}

      {/* File Preview Bar */}
      {selectedFile && (
        <div className="mb-3 bg-dark-surface border border-white/10 rounded-xl p-3 flex items-center gap-3 animate-slide-up">
          {isImage ? (
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-dark-bg border border-white/5 shrink-0">
              <img src={URL.createObjectURL(selectedFile)} alt="preview" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-primary-light" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white truncate">{selectedFile.name}</p>
            <p className="text-xs text-text-muted">{(selectedFile.size / 1024).toFixed(1)} KB</p>
          </div>
          <button onClick={clearFile} className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-text-muted hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form 
        onSubmit={handleSend}
        className={`flex items-center gap-3 bg-dark-surface border p-1 rounded-2xl shadow-sm transition-all duration-300
          ${isGhost ? 'border-accent-ghost/50 ghost-glow shadow-accent-ghost/20' : 'border-white/10 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50'}
        `}
      >
        <div className="flex items-center pl-2 gap-1 text-text-muted">
          <button 
            type="button" 
            onClick={() => setShowEmoji(!showEmoji)}
            className={`p-2 rounded-full transition-all ${showEmoji ? 'text-primary bg-primary/10' : 'hover:text-white hover:bg-white/5'}`}
          >
            <Smile className="w-5 h-5" />
          </button>
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:text-white hover:bg-white/5 rounded-full transition-colors"
            title="Attach file (max 10MB)"
          >
            <Paperclip className="w-5 h-5" />
          </button>
          <input 
            ref={fileInputRef}
            type="file" 
            className="hidden" 
            onChange={handleFileSelect}
            accept="image/*,.pdf,.doc,.docx,.txt,.xlsx,.csv,.pptx"
          />
        </div>

        <input
          type="text"
          value={text}
          onChange={handleTyping}
          placeholder={isGhost ? "Ghost mode enabled... (Auto-deletes in 60s)" : "Type an encrypted message..."}
          className={`flex-1 bg-transparent py-3 px-2 focus:outline-none text-white transition-all
            ${isGhost ? 'placeholder:text-accent-ghost/60 font-medium tracking-wide' : 'placeholder:text-white/20 font-medium'}
          `}
        />

        <div className="flex items-center pr-2 gap-2 text-text-muted">
          <button 
            type="button" 
            onClick={() => setIsGhost(!isGhost)}
            title="Toggle Ghost Mode"
            className={`p-2 rounded-full transition-all duration-300 border ${
              isGhost 
                ? 'bg-accent-ghost/20 text-accent-ghost border-accent-ghost/30 hover:bg-accent-ghost/30 scale-110' 
                : 'hover:text-white hover:bg-white/5 border-transparent'
            }`}
          >
            <Ghost className="w-5 h-5" />
          </button>
          
          <button 
            type="submit" 
            disabled={(!text.trim() && !selectedFile) || sending || uploading}
            className={`p-2.5 rounded-full text-white transition-all duration-200 flex items-center justify-center
              ${isGhost 
                ? 'bg-accent-ghost hover:bg-indigo-400 w-11 h-11' 
                : 'bg-primary hover:bg-primary-light w-11 h-11'
              }
              ${((!text.trim() && !selectedFile) || sending || uploading) ? 'opacity-50 cursor-not-allowed scale-95' : 'hover:scale-105 active:scale-95 shadow-md shadow-[rgba(124,58,237,0.2)]'}
            `}
          >
            {(sending || uploading) ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 ml-0.5" />}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MessageInput;
