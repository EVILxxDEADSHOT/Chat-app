import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Check, CheckCheck, Ghost, Flame } from 'lucide-react';

const MessageBubble = ({ msg, isMine, cryptoKey }) => {
  const [timeLeft, setTimeLeft] = useState(60);
  
  const isGhost = msg.isGhost;
  
  // Ghost mode timer logic
  useEffect(() => {
    if (!isGhost) return;
    
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, [isGhost]);

  if (isGhost && timeLeft === 0) {
    return null;
  }

  // Use displayText (decrypted) or messageText (raw/encrypted) — NOT msg.content
  const text = msg.displayText || msg.messageText || '';

  return (
    <div className={`flex w-full ${isMine ? 'justify-end' : 'justify-start'} animate-slide-up group`}>
      <div 
        className={`max-w-[75%] md:max-w-[65%] relative flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
      >
        <div 
          className={`
            px-4 py-2.5 rounded-2xl relative shadow-sm
            ${isMine 
              ? isGhost ? 'bg-accent-ghost text-white rounded-br-sm ghost-glow border border-accent-ghost/50' : 'bg-primary text-white rounded-br-sm shadow-[0_4px_15px_rgba(124,58,237,0.15)] bg-gradient-to-br from-primary to-[#6d28d9]' 
              : isGhost ? 'bg-dark-panel text-white rounded-bl-sm border border-accent-ghost/50 ghost-glow' : 'bg-dark-surface border border-white/5 text-white rounded-bl-sm'
            }
          `}
        >
          {/* Ghost indicator */}
          {isGhost && (
            <div className={`flex items-center gap-1.5 mb-1 opacity-80 ${isMine ? 'justify-end' : 'justify-start'}`}>
              <Ghost className="w-3.5 h-3.5" />
              <span className="text-[10px] uppercase tracking-wider font-semibold">Ghost Mode <Flame className="w-3 h-3 inline text-orange-400 mb-0.5" /> {timeLeft}s</span>
            </div>
          )}

          {/* Message text */}
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words font-medium tracking-wide">
            {text}
          </p>
          
          {/* File attachment preview */}
          {msg.fileUrl && (
            <div className="mt-2 rounded-lg overflow-hidden border border-white/10">
              {/\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(msg.fileUrl) ? (
                <a href={msg.fileUrl} target="_blank" rel="noreferrer">
                  <img src={msg.fileUrl} alt="attachment" className="w-full h-auto max-h-48 object-cover hover:opacity-90 transition-opacity" />
                </a>
              ) : (
                <a href={msg.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs bg-white/10 p-3 hover:bg-white/20 transition-colors">
                  <span className="text-base">📎</span>
                  <span className="truncate">{msg.fileName || 'Download File'}</span>
                </a>
              )}
            </div>
          )}

          {/* Meta footer */}
          <div className={`flex items-center gap-1.5 mt-1.5 ${isMine ? 'justify-end' : 'justify-start'} opacity-70`}>
            <span className="text-[10px]">{format(new Date(msg.createdAt || Date.now()), 'HH:mm')}</span>
            
            {/* Delivery Status */}
            {isMine && !isGhost && (
              <span className="inline-flex">
                {msg.status === 'sent' && <Check className="w-[14px] h-[14px] text-white/70" />}
                {msg.status === 'delivered' && <CheckCheck className="w-[14px] h-[14px] text-white/70" />}
                {msg.status === 'read' && <CheckCheck className="w-[14px] h-[14px] text-accent-green drop-shadow-[0_0_2px_rgba(16,185,129,0.8)]" />}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
