import { create } from 'zustand';

const readJson = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const useAuthStore = create((set) => ({
  token: localStorage.getItem('token') || '',
  user: readJson('user', null),
  isDark: (localStorage.getItem('theme') || 'dark') === 'dark',
  authReady: !localStorage.getItem('token'),

  login: (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, user, authReady: true });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: '', user: null, authReady: true });
  },

  setVerifiedUser: (user) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user, authReady: true });
  },

  setAuthReady: (authReady) => {
    set({ authReady });
  },

  toggleDarkMode: () => {
    set((state) => {
      const nextValue = !state.isDark;
      localStorage.setItem('theme', nextValue ? 'dark' : 'light');
      return { isDark: nextValue };
    });
  }
}));
