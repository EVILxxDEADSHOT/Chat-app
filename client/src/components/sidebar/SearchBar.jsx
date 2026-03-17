import React, { useState } from 'react';
import useChatStore from '../../store/chatStore';
import { Search, UserPlus, Loader2 } from 'lucide-react';
import { userAPI, friendAPI } from '../../api/endpoints';
import toast from 'react-hot-toast';

const SearchBar = () => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setLoading(true);
    try {
      const response = await userAPI.searchUser(query.trim());
      if (response.data && response.data.data) {
        setResult(response.data.data);
      } else {
        setResult(null);
        toast.error('User not found');
      }
    } catch (err) {
      console.error(err);
      toast.error('User not found');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async () => {
    if (!result) return;
    try {
      await friendAPI.addFriend(result.uniqueId);
      toast.success('Friend request sent!');
      setResult(null);
      setQuery('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    }
  };

  return (
    <div className="flex flex-col p-4 h-full">
      <form onSubmit={handleSearch} className="relative mb-6">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter Unique ID (GC-xxxx)"
          className="w-full bg-dark-bg border border-white/10 rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-white placeholder:text-white/20 text-sm"
        />
        <Search className="absolute left-4 top-3.5 w-4 h-4 text-text-muted" />
        <button 
          type="submit"
          className="absolute right-2 top-2 bg-white/5 hover:bg-white/10 p-1.5 rounded-lg transition-colors"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : <Search className="w-4 h-4" />}
        </button>
      </form>

      {result && (
        <div className="bg-dark-panel border border-white/5 rounded-2xl p-4 animate-fade-in flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xl mb-3">
            {result.username.charAt(0).toUpperCase()}
          </div>
          <h3 className="font-semibold text-lg">{result.username}</h3>
          <p className="text-sm text-text-muted font-mono mb-4">{result.uniqueId}</p>
          
          <button
            onClick={handleAddFriend}
            className="w-full bg-primary hover:bg-primary-light text-white py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Add Friend
          </button>
        </div>
      )}

      {/* Basic helper text */}
      {!result && !loading && !query && (
        <div className="mt-8 text-center px-4">
          <div className="inline-flex justify-center items-center w-12 h-12 rounded-full bg-white/5 mb-4">
            <Search className="w-5 h-5 text-text-muted" />
          </div>
          <h4 className="text-white font-medium mb-2">Find your friends</h4>
          <p className="text-sm text-text-muted leading-relaxed">
            Search for your friends using their GhostChat Unique ID shown on their profile.
          </p>
        </div>
      )}
    </div>
  );
};

export default SearchBar;
