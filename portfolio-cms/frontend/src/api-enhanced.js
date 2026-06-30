/**
 * Enhanced API Client with Error Handling, Retries, and Caching
 */

import axios from 'axios';
import { useAuthStore } from './store';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

// Request cache
const requestCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000
});

/**
 * Request interceptor - Add auth token and caching
 */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Only cache GET requests
  if (config.method === 'get') {
    const cacheKey = `${config.url}:${JSON.stringify(config.params)}`;
    const cached = requestCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      config.adapter = () => Promise.resolve(cached.response);
    }
  }

  return config;
}, (error) => {
  return Promise.reject(formatError(error));
});

/**
 * Response interceptor - Handle errors and cache successful responses
 */
api.interceptors.response.use(
  (response) => {
    // Cache successful GET responses
    if (response.config.method === 'get') {
      const cacheKey = `${response.config.url}:${JSON.stringify(response.config.params)}`;
      requestCache.set(cacheKey, {
        response,
        timestamp: Date.now()
      });
    }

    return response;
  },
  (error) => {
    const formattedError = formatError(error);

    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      if (!error.config?.url?.includes('/auth/login') &&
          !error.config?.url?.includes('/auth/verify')) {
        useAuthStore.getState().logout();
      }
    }

    return Promise.reject(formattedError);
  }
);

/**
 * Format errors into consistent structure
 */
export const formatError = (error) => {
  if (error.response) {
    // Server responded with error status
    const errorData = error.response.data?.error || {};
    return {
      message: errorData.message || 'An error occurred',
      code: errorData.code || 'UNKNOWN_ERROR',
      statusCode: error.response.status,
      errors: errorData.errors || {},
      raw: error.response.data
    };
  } else if (error.request) {
    // Request made but no response
    return {
      message: 'No response from server',
      code: 'NO_RESPONSE',
      statusCode: 0
    };
  } else {
    // Error setting up request
    return {
      message: error.message || 'An unexpected error occurred',
      code: 'CLIENT_ERROR',
      statusCode: 0
    };
  }
};

/**
 * Retry logic with exponential backoff
 */
export const apiWithRetry = async (fn, retries = 3, delay = 1000) => {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === retries - 1) throw error;

      // Don't retry on client errors (4xx)
      if (error.statusCode >= 400 && error.statusCode < 500) {
        throw error;
      }

      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt)));
    }
  }
};

/**
 * Authentication API
 */
export const authAPI = {
  login: async (username, password) => {
    return api.post('/auth/login', { username, password });
  },

  verify: async () => {
    return api.post('/auth/verify');
  }
};

/**
 * Images API
 */
export const imagesAPI = {
  getAll: async (params = {}) => {
    return api.get('/images', { params });
  },

  upload: async (data) => {
    return api.post('/images/upload', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  delete: async (id) => {
    return api.delete(`/images/${id}`);
  },

  getStats: async () => {
    return api.get('/images/stats');
  }
};

/**
 * Files API
 */
export const filesAPI = {
  getAll: async (params = {}) => {
    return api.get('/files', { params });
  },

  upload: async (data) => {
    return api.post('/files/upload', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  delete: async (id) => {
    return api.delete(`/files/${id}`);
  },

  getStats: async () => {
    return api.get('/files/stats');
  },

  trackDownload: async (id) => {
    return api.patch(`/files/${id}/download`);
  }
};

/**
 * Blogs API
 */
export const blogsAPI = {
  getAll: async (params = {}) => {
    return api.get('/blogs', { params });
  },

  getOne: async (slug) => {
    return api.get(`/blogs/${slug}`);
  },

  create: async (data) => {
    return api.post('/blogs', data);
  },

  update: async (id, data) => {
    return api.patch(`/blogs/${id}`, data);
  },

  delete: async (id) => {
    return api.delete(`/blogs/${id}`);
  },

  getStats: async () => {
    return api.get('/blogs/stats');
  }
};

/**
 * Projects API
 */
export const projectsAPI = {
  getAll: async (params = {}) => {
    return api.get('/projects', { params });
  },

  getOne: async (id) => {
    return api.get(`/projects/${id}`);
  },

  create: async (data) => {
    return api.post('/projects', data);
  },

  update: async (id, data) => {
    return api.patch(`/projects/${id}`, data);
  },

  delete: async (id) => {
    return api.delete(`/projects/${id}`);
  },

  getStats: async () => {
    return api.get('/projects/stats');
  }
};

/**
 * Settings API
 */
export const settingsAPI = {
  get: async () => {
    return api.get('/settings');
  },

  update: async (data) => {
    return api.put('/settings', data);
  }
};

export default api;
