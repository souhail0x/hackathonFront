import axios from 'axios';

const API_BASE_URL = 'http://localhost:8085/api';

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
  getLeaderboard: () => api.get('/auth/leaderboard'),
};

export const aiApi = {
  chat: (userId, message) => api.post('/chat', { userId, message }),
  history: (userId) => api.get(`/chat/${userId}/history`),
  reset: (userId) => api.delete(`/chat/${userId}/reset`),
};

export const roadmapApi = {
  getFull: (etudiantId) => api.get(`/roadmaps/${etudiantId}/full`),
  getPhases: (roadmapId) => api.get(`/roadmaps/${roadmapId}/phases`),
  getProgression: (roadmapId) => api.get(`/roadmaps/${roadmapId}/progression`),
  getNotePhase: (roadmapId, phaseId) => api.get(`/roadmaps/${roadmapId}/phases/${phaseId}/note`),
};

export const coursApi = {
  getDetail: (coursId) => api.get(`/cours/${coursId}`),
  generatePhase: (phaseId) => api.post(`/cours/generate/phase/${phaseId}`),
  expliquer: (coursId, data) => api.post(`/cours/${coursId}/expliquer`, data),
  getHistoriqueExplication: (coursId, etudiantId) => api.get(`/cours/${coursId}/expliquer/historique/${etudiantId}`),
  resetSessionExplication: (coursId, etudiantId) => api.delete(`/cours/${coursId}/expliquer/reset/${etudiantId}`),
};

export const quizApi = {
  terminerCours: (coursId, etudiantId) => api.post(`/cours/${coursId}/terminer`, null, { params: { etudiantId } }),
  soumettreQuiz: (quizId, data) => api.post(`/cours/quiz/${quizId}/soumettre`, data),
};

export const badgeApi = {
  getBadges: (etudiantId) => api.get(`/badges/${etudiantId}`),
};

export const ameliorationApi = {
  getAmeliorations: (etudiantId) => api.get(`/ameliorations/${etudiantId}`),
};

export const communityApi = {
  getAll: (currentEtudiantId) => api.get('/community', { params: { currentEtudiantId } }),
  createPost: (data) => api.post('/community', data),
  toggleLike: (postId, currentEtudiantId) => api.post(`/community/${postId}/like`, null, { params: { currentEtudiantId } }),
  addComment: (postId, data) => api.post(`/community/${postId}/comment`, data),
};

export default api;
