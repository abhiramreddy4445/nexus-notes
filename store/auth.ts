import { create } from 'zustand';
import { setCurrentUserId } from '@/lib/db';

interface AuthUser {
  id: string;
  username: string;
  email: string;
  name: string;
}

interface AuthStore {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOffline: boolean;

  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string, name: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  loadSession: () => void;
  refreshAuth: () => Promise<void>;
}

const API_URL = 'http://localhost:4000';

function obfuscate(str: string): string {
  return btoa(encodeURIComponent(str).split('').reverse().join(''));
}

function deobfuscate(str: string): string {
  try {
    return decodeURIComponent(atob(str).split('').reverse().join(''));
  } catch {
    return '';
  }
}

function saveSession(user: AuthUser, token: string, refreshToken?: string) {
  localStorage.setItem('nexus-auth-token', obfuscate(token));
  localStorage.setItem('nexus-auth-user', obfuscate(JSON.stringify(user)));
  if (refreshToken) {
    localStorage.setItem('nexus-auth-refresh', obfuscate(refreshToken));
  }
  setCurrentUserId(user.id);
}

function clearSession() {
  localStorage.removeItem('nexus-auth-token');
  localStorage.removeItem('nexus-auth-user');
  localStorage.removeItem('nexus-auth-refresh');
  setCurrentUserId(null);
}

function loadStoredSession(): { user: AuthUser; token: string; refreshToken: string | null } | null {
  try {
    const tokenRaw = localStorage.getItem('nexus-auth-token');
    const userRaw = localStorage.getItem('nexus-auth-user');
    const refreshRaw = localStorage.getItem('nexus-auth-refresh');
    if (!tokenRaw || !userRaw) return null;

    const token = deobfuscate(tokenRaw);
    const user = JSON.parse(deobfuscate(userRaw));
    const refreshToken = refreshRaw ? deobfuscate(refreshRaw) : null;

    if (!token || !user?.id) return null;
    return { user, token, refreshToken };
  } catch {
    return null;
  }
}

export const useAuth = create<AuthStore>((set, get) => ({
  user: null,
  token: null,
  refreshToken: null,
  isLoading: true,
  isAuthenticated: false,
  isOffline: false,

  login: async (identifier, password) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }

      saveSession(data.user, data.token, data.refreshToken);
      set({
        user: data.user,
        token: data.token,
        refreshToken: data.refreshToken || null,
        isAuthenticated: true,
        isOffline: false,
      });
      return { success: true };
    } catch {
      const stored = loadStoredSession();
      if (stored && (stored.user.username === identifier || stored.user.email === identifier)) {
        saveSession(stored.user, stored.token, stored.refreshToken || undefined);
        set({
          user: stored.user,
          token: stored.token,
          refreshToken: stored.refreshToken,
          isAuthenticated: true,
          isOffline: true,
        });
        return { success: true };
      }
      return { success: false, error: 'Cannot connect to server. Internet required for first login.' };
    }
  },

  register: async (username, email, password, name) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, name }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed' };
      }

      saveSession(data.user, data.token, data.refreshToken);
      set({
        user: data.user,
        token: data.token,
        refreshToken: data.refreshToken || null,
        isAuthenticated: true,
        isOffline: false,
      });
      return { success: true };
    } catch {
      return { success: false, error: 'Cannot connect to server. Internet required for registration.' };
    }
  },

  logout: () => {
    clearSession();
    set({ user: null, token: null, refreshToken: null, isAuthenticated: false, isOffline: false });
  },

  loadSession: () => {
    const stored = loadStoredSession();
    if (stored) {
      setCurrentUserId(stored.user.id);
      set({
        user: stored.user,
        token: stored.token,
        refreshToken: stored.refreshToken,
        isAuthenticated: true,
        isLoading: false,
        isOffline: !navigator.onLine,
      });
    } else {
      set({ isLoading: false });
    }

    const handleOnline = () => {
      set({ isOffline: false });
      get().refreshAuth();
    };
    const handleOffline = () => set({ isOffline: true });
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  },

  refreshAuth: async () => {
    const { token, refreshToken } = get();
    if (!token) return;

    try {
      const res = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (res.ok) {
        const data = await res.json();
        saveSession(data.user, data.token, data.refreshToken);
        set({
          user: data.user,
          token: data.token,
          refreshToken: data.refreshToken || null,
          isOffline: false,
        });
      } else if (res.status === 401) {
        clearSession();
        set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
      }
    } catch {
      // Offline — keep stored token
    }
  },
}));
