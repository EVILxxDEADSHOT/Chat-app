import React, { useEffect } from 'react';
import useChatStore from '../../store/chatStore';
import { groupAPI } from '../../api/endpoints';
import { Users, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const GroupList = () => {
  const { groups, setGroups, activeChat, setActiveChat } = useChatStore();

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const { data } = await groupAPI.getMyGroups();
        setGroups(data.data);
      } catch (err) {
        toast.error('Failed to load groups');
      }
    };
    fetchGroups();
  }, [setGroups]);

  return (
    <div className="flex flex-col h-full relative">
      {groups.length === 0 ? (
        <div className="p-8 text-center text-text-muted flex flex-col items-center">
          <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3">
            <Users className="w-5 h-5 text-white/50" />
          </div>
          <p className="text-sm">No groups yet.</p>
        </div>
      ) : (
        <div className="flex flex-col py-2">
          {groups.map((group) => (
            <button
              key={group._id}
              onClick={() => setActiveChat({ type: 'group', id: group._id, ...group })}
              className={`w-full flex items-center gap-3 p-3 px-4 hover:bg-white/5 transition-colors border-l-2 ${
                activeChat?.id === group._id ? 'bg-dark-panel border-primary' : 'border-transparent'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center text-primary-light font-bold overflow-hidden border border-white/5 shadow-inner">
                {group.avatar ? (
                  <img src={group.avatar} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <Users className="w-5 h-5" />
                )}
              </div>
              
              <div className="flex-1 text-left min-w-0">
                <h4 className={`font-medium truncate ${activeChat?.id === group._id ? 'text-primary-light' : 'text-white'}`}>
                  {group.name}
                </h4>
                <p className="text-xs text-text-muted truncate mt-0.5">
                  {group.members?.length || 0} members
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Floating Action Button for New Group */}
      <button 
        className="absolute bottom-6 right-6 w-12 h-12 bg-primary rounded-full shadow-lg shadow-primary/30 flex items-center justify-center text-white hover:bg-primary-light transition-colors hover:scale-105 active:scale-95"
        title="Create Group"
        onClick={() => toast('Group creation coming soon!', { icon: '🚧' })}
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
};

export default GroupList;
