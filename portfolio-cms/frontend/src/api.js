import axios from 'axios';
import { useAuthStore } from './store';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes('/auth/login') &&
      !error.config?.url?.includes('/auth/verify')
    ) {
      useAuthStore.getState().logout();
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  verify: () => api.post('/auth/verify')
};

export const imagesAPI = {
  getAll: (params = {}) => api.get('/images', { params }),
  upload: (data) => api.post('/images/upload', data),
  replace: (id, data) => api.patch(`/images/${id}`, data),
  delete: (id) => api.delete(`/images/${id}`),
  getStats: () => api.get('/images/stats')
};

export const filesAPI = {
  getAll: (params = {}) => api.get('/files', { params }),
  upload: (data) => api.post('/files/upload', data),
  delete: (id) => api.delete(`/files/${id}`),
  getStats: () => api.get('/files/stats'),
  trackDownload: (id) => api.patch(`/files/${id}/download`)
};

export const blogsAPI = {
  getAll: (params = {}) => api.get('/blogs', { params }),
  getOne: (slug) => api.get(`/blogs/${slug}`),
  create: (data) => api.post('/blogs', data),
  update: (id, data) => api.patch(`/blogs/${id}`, data),
  delete: (id) => api.delete(`/blogs/${id}`),
  getStats: () => api.get('/blogs/stats')
};

export const projectsAPI = {
  getAll: (params = {}) => api.get('/projects', { params }),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.patch(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  getStats: () => api.get('/projects/stats')
};

export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.patch('/settings', data)
};

export default api;
