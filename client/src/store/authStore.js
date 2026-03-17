import { create } from 'zustand';

const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem('ghostchat_user')) || null,
  token: localStorage.getItem('ghostchat_token') || null,
  privateKey: localStorage.getItem('ghostchat_private_key') || null, // For E2E encryption
  isAuthenticated: !!localStorage.getItem('ghostchat_token'),
  
  setAuth: (user, token, privateKey = null) => {
    localStorage.setItem('ghostchat_token', token);
    localStorage.setItem('ghostchat_user', JSON.stringify(user));
    if (privateKey) {
      localStorage.setItem('ghostchat_private_key', privateKey);
    }
    
    set({
      user,
      token,
      isAuthenticated: true,
      ...(privateKey && { privateKey }),
    });
  },

  logout: () => {
    localStorage.removeItem('ghostchat_token');
    localStorage.removeItem('ghostchat_user');
    // We intentionally keep the private_key to avoid losing access to future msgs
    
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },

  updateUser: (data) => {
    set((state) => {
      const updatedUser = { ...state.user, ...data };
      localStorage.setItem('ghostchat_user', JSON.stringify(updatedUser));
      return { user: updatedUser };
    });
  }
}));

export default useAuthStore;
