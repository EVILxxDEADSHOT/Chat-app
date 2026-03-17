import React, { useState } from 'react';
import useAuthStore from '../../store/authStore';
import useChatStore from '../../store/chatStore';
import { LogOut, Search, UserPlus, Bell, MessageSquare, Users, Settings } from 'lucide-react';
import FriendList from './FriendList';
import GroupList from './GroupList';
import NotificationPanel from '../notifications/NotificationPanel';
import SearchBar from './SearchBar';

const Sidebar = ({ onCloseMobile }) => {
  const { user, logout } = useAuthStore();
  const { unreadNotifications } = useChatStore();
  const [activeTab, setActiveTab] = useState('chats'); // chats, groups, notifs, search
  
  return (
    <div className="h-full w-full bg-dark-surface/90 backdrop-blur-md border-r border-white/5 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold overflow-hidden border border-primary/30">
            {user.avatar ? (
              <img src={user.avatar} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              user.username.charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <h3 className="font-semibold leading-tight">{user.username}</h3>
            <span className="text-xs text-text-muted font-mono">{user.uniqueId}</span>
          </div>
        </div>
        <button 
          onClick={logout}
          className="p-2 text-text-muted hover:text-accent-error hover:bg-accent-error/10 rounded-xl transition-colors"
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex p-2 gap-1 border-b border-white/5">
        <TabButton 
          active={activeTab === 'chats'} 
          onClick={() => setActiveTab('chats')} 
          icon={<MessageSquare className="w-4 h-4" />} 
          label="Chats" 
        />
        <TabButton 
          active={activeTab === 'groups'} 
          onClick={() => setActiveTab('groups')} 
          icon={<Users className="w-4 h-4" />} 
          label="Groups" 
        />
        <TabButton 
          active={activeTab === 'search'} 
          onClick={() => setActiveTab('search')} 
          icon={<Search className="w-4 h-4" />} 
          label="Find" 
        />
        <TabButton 
          active={activeTab === 'notifs'} 
          onClick={() => setActiveTab('notifs')} 
          icon={<Bell className="w-4 h-4" />} 
          label="Alerts" 
          badge={unreadNotifications > 0} 
        />
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar relative animate-fade-in" key={activeTab}>
        {activeTab === 'chats' && <FriendList />}
        {activeTab === 'groups' && <GroupList />}
        {activeTab === 'search' && <SearchBar />}
        {activeTab === 'notifs' && <NotificationPanel />}
      </div>
    </div>
  );
};

const TabButton = ({ active, onClick, icon, label, badge }) => {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex flex-col items-center gap-1 py-2 px-1 rounded-lg text-xs font-medium transition-all relative ${
        active 
          ? 'bg-dark-panel text-primary shadow-sm' 
          : 'text-text-muted hover:bg-white/5 hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
      {badge && (
        <span className="absolute top-1.5 right-2 w-2 h-2 bg-accent-error rounded-full animate-pulse-slow"></span>
      )}
    </button>
  );
};

export default Sidebar;
