import api from './axios';

export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

export const userAPI = {
  getMe: () => api.get('/users/me'),
  searchUser: (uniqueId) => api.get(`/users/search/${uniqueId}`),
  getUserStatus: (userId) => api.get(`/users/status/${userId}`),
};

export const friendAPI = {
  addFriend: (friendUniqueId) => api.post('/friends/add', { friendUniqueId }),
  getFriends: () => api.get('/friends'),
  getPendingRequests: () => api.get('/friends/pending'),
  removeFriend: (friendId) => api.delete(`/friends/${friendId}`),
};

export const chatAPI = {
  getChatHistory: (friendId, page = 1) => api.get(`/chats/${friendId}?page=${page}`),
  deleteHistory: (friendId) => api.delete(`/chats/${friendId}`),
};

export const messageAPI = {
  sendMessage: (data) => api.post('/messages/send', data),
  updateStatus: (messageId, status) => api.patch('/messages/status', { messageId, status }),
};

export const fileAPI = {
  uploadFile: (formData) => api.post('/files/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

export const groupAPI = {
  createGroup: (data) => api.post('/groups', data),
  getMyGroups: () => api.get('/groups'),
  getGroupDetails: (groupId) => api.get(`/groups/${groupId}`),
  addMember: (groupId, userId) => api.post(`/groups/${groupId}/members`, { userId }),
  removeMember: (groupId, userId) => api.delete(`/groups/${groupId}/members/${userId}`),
  sendGroupMessage: (groupId, data) => api.post(`/groups/${groupId}/messages`, data),
  getGroupMessages: (groupId, page = 1) => api.get(`/groups/${groupId}/messages?page=${page}`),
};

export const notificationAPI = {
  getNotifications: (page = 1) => api.get(`/notifications?page=${page}`),
  markAllRead: () => api.patch('/notifications/read-all'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
};
