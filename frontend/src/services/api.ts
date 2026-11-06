import axios from 'axios';
import { SchedulePayload } from '../types';

const API_BASE = '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Authorization header from localStorage
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('reachinbox_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 unauth
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('reachinbox_token');
      localStorage.removeItem('reachinbox_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  loginGoogle: async (credential: string) => {
    const res = await apiClient.post('/auth/google', { credential });
    return res.data;
  },
  loginDemo: async () => {
    const res = await apiClient.post('/auth/demo');
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
};

export const emailApi = {
  scheduleEmails: async (payload: SchedulePayload) => {
    const res = await apiClient.post('/emails/schedule', payload);
    return res.data;
  },
  getScheduledEmails: async (page = 1, limit = 50) => {
    const res = await apiClient.get(`/emails/scheduled?page=${page}&limit=${limit}`);
    return res.data;
  },
  getSentEmails: async (page = 1, limit = 50) => {
    const res = await apiClient.get(`/emails/sent?page=${page}&limit=${limit}`);
    return res.data;
  },
  searchEmails: async (q: string, status?: string) => {
    const res = await apiClient.get(`/emails/search?q=${encodeURIComponent(q)}${status ? `&status=${status}` : ''}`);
    return res.data;
  },
  cancelEmail: async (id: string) => {
    const res = await apiClient.delete(`/emails/${id}`);
    return res.data;
  },
};

export const slackApi = {
  getStatus: async () => {
    const res = await apiClient.get('/slack/status');
    return res.data;
  },
  connect: async (webhookUrl: string, channel?: string) => {
    const res = await apiClient.post('/slack/connect', { webhookUrl, channel });
    return res.data;
  },
  disconnect: async () => {
    const res = await apiClient.post('/slack/disconnect');
    return res.data;
  },
  sendTest: async () => {
    const res = await apiClient.post('/slack/test');
    return res.data;
  },
};

export const statsApi = {
  getStats: async () => {
    const res = await apiClient.get('/stats/dashboard');
    return res.data;
  },
};
