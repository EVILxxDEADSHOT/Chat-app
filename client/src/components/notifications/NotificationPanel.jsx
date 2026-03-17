import React from 'react';
import useChatStore from '../../store/chatStore';
import { formatDistanceToNow } from 'date-fns';
import { Check, X, Bell } from 'lucide-react';
import { notificationAPI, friendAPI } from '../../api/endpoints';
import toast from 'react-hot-toast';

const NotificationPanel = () => {
  const { notifications, setNotifications } = useChatStore();

  const handleRead = async (id) => {
    try {
      await notificationAPI.markRead(id);
      const updated = notifications.map(n => n._id === id ? { ...n, isRead: true } : n);
      setNotifications({ notifications: updated, unreadCount: updated.filter(n => !n.isRead).length });
    } catch (e) { }
  };

  const handleAcceptFriend = async (notif) => {
    try {
      // Use uniqueId if available, otherwise fall back to _id-based approach
      const friendUniqueId = notif.fromUser?.uniqueId;
      if (!friendUniqueId) {
        toast.error('Cannot accept — missing friend ID. Try refreshing.');
        return;
      }

      await friendAPI.addFriend(friendUniqueId);
      
      toast.success('Friend request accepted!');
      handleRead(notif._id);
      
      // Refresh the friend list in the sidebar
      const { fetchFriends } = useChatStore.getState();
      await fetchFriends();
      
    } catch (error) {
      console.error('Accept friend error:', error);
      const msg = error.response?.data?.message || 'Failed to accept friend request';
      toast.error(msg);
    }
  };

  if (!notifications || notifications.length === 0) {
    return (
      <div className="p-8 text-center text-text-muted flex flex-col items-center">
        <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3">
          <Bell className="w-5 h-5 text-white/50" />
        </div>
        <p className="text-sm">All caught up.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col py-2">
      <div className="px-4 py-2 flex justify-between items-center border-b border-white/5">
        <span className="text-xs font-medium text-text-muted uppercase tracking-wider">Recent Alerts</span>
        <button 
          onClick={async () => {
            await notificationAPI.markAllRead();
            setNotifications({ notifications: notifications.map(n => ({...n, isRead: true})), unreadCount: 0 });
          }}
          className="text-xs text-primary hover:text-primary-light"
        >
          Mark all read
        </button>
      </div>
      
      {notifications.map((notif) => (
        <div 
          key={notif._id} 
          onClick={() => !notif.isRead && handleRead(notif._id)}
          className={`px-4 py-3 border-b border-white/5 transition-colors cursor-pointer ${notif.isRead ? 'opacity-50 hover:opacity-100' : 'bg-dark-panel'}`}
        >
          <div className="flex justify-between items-start mb-1">
            <h4 className="font-medium text-sm text-white">{notif.title}</h4>
            <span className="text-[10px] text-text-muted whitespace-nowrap ml-2">
              {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true }).replace('about ', '')}
            </span>
          </div>
          <p className="text-xs text-text-muted mb-2">{notif.body}</p>
          
          {notif.type === 'friend_request' && !notif.isRead && (
            <div className="flex gap-2 mt-2">
              <button 
                onClick={(e) => { e.stopPropagation(); handleAcceptFriend(notif); }}
                className="flex-1 bg-accent-green hover:bg-emerald-400 text-white py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1"
              >
                <Check className="w-3 h-3" /> Accept
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); handleRead(notif._id); }}
                className="flex-1 bg-white/10 hover:bg-white/20 text-white py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1"
              >
                <X className="w-3 h-3" /> Ignore
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default NotificationPanel;
