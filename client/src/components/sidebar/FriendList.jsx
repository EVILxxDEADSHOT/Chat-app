import React from 'react';
import useChatStore from '../../store/chatStore';
import { formatDistanceToNow } from 'date-fns';

const FriendList = () => {
  const { friends, activeChat, setActiveChat } = useChatStore();

  if (friends.length === 0) {
    return (
      <div className="p-8 text-center text-text-muted flex flex-col items-center">
        <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3">
          <span className="text-xl opacity-50">👻</span>
        </div>
        <p className="text-sm">No friends yet.</p>
        <p className="text-xs mt-1">Go to "Find" to search using a Unique ID.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col py-2">
      {friends.map((friend) => (
        <button
          key={friend._id}
          onClick={() => {
            // Toggle: if same chat is already open, close it
            if (activeChat?.id === friend._id) {
              setActiveChat(null);
            } else {
              setActiveChat({ type: 'friend', id: friend._id, ...friend });
            }
          }}
          className={`w-full flex items-center gap-3 p-3 px-4 hover:bg-white/5 transition-colors border-l-2 ${
            activeChat?.id === friend._id ? 'bg-dark-panel border-primary' : 'border-transparent'
          }`}
        >
          <div className="relative pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-dark-panel flex items-center justify-center text-text-muted font-bold overflow-hidden border border-white/5">
              {friend.avatar ? (
                <img src={friend.avatar} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                friend.username.charAt(0).toUpperCase()
              )}
            </div>
            {friend.isOnline && (
              <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-accent-green border-2 border-dark-surface rounded-full shadow-sm"></div>
            )}
          </div>
          
          <div className="flex-1 text-left min-w-0">
            <div className="flex justify-between items-baseline mb-0.5">
              <h4 className={`font-medium truncate ${activeChat?.id === friend._id ? 'text-primary-light' : 'text-white'}`}>
                {friend.username}
              </h4>
              {!friend.isOnline && friend.lastSeen && (
                <span className="text-[10px] text-text-muted whitespace-nowrap ml-2">
                  {formatDistanceToNow(new Date(friend.lastSeen), { addSuffix: true }).replace('about ', '')}
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted truncate font-mono">
              ID: {friend.uniqueId}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
};

export default FriendList;
