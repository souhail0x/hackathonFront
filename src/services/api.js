import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add interceptor to include JWT if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const domainApi = {
  getAll: () => api.get('/domaines'),
};

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  choisirDomaine: (etudiantId, domaineId) => api.post(`/auth/${etudiantId}/choisir-domaine/${domaineId}`),
};

export const aiApi = {
  chat: (userId, message) => api.post('/chat', { userId, message }),
  history: (userId) => api.get(`/chat/${userId}/history`),
  reset: (userId) => api.delete(`/chat/${userId}/reset`),
};

export default api;
