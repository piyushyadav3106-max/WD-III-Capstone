import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/index.js';
import { useToast } from './ToastContext.jsx';

const TOKEN_KEY = 'libratrack-token';
const USER_KEY = 'libratrack-user';
const AuthContext = createContext(null);

function readToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

function readUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
}

function writeToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* storage may be unavailable */ }
}

function writeUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch { /* storage may be unavailable */ }
}

export function AuthProvider({ children }) {
  const toast = useToast();
  const [token, setToken] = useState(readToken);
  const [user, setUser] = useState(readUser);
  const [loading, setLoading] = useState(Boolean(token));

  const setSession = useCallback((sessionToken, sessionUser) => {
    writeToken(sessionToken);
    writeUser(sessionUser);
    setToken(sessionToken);
    setUser(sessionUser);
    setLoading(false);
  }, []);

  const clearSession = useCallback((message) => {
    writeToken(null);
    writeUser(null);
    setToken(null);
    setUser(null);
    setLoading(false);
    if (message) toast.error(message);
  }, [toast]);

  useEffect(() => {
    if (!token) return undefined;
    // React StrictMode mounts effects twice in development. Each run gets its
    // own `active` flag, so the second request can resolve even though the
    // first run's cleanup has been called. A shared "verified" ref would block
    // the second run and leave the app stuck on "Verifying your session".
    let active = true;
    authService.me()
      .then((response) => { if (active) setSession(token, response.data.user); })
      .catch(() => { if (active) clearSession(); });
    return () => { active = false; };
  }, [token, setSession, clearSession]);

  useEffect(() => {
    const onExpired = (event) => clearSession(event.detail || 'Your session has ended. Please sign in again.');
    window.addEventListener('libratrack:session-expired', onExpired);
    return () => window.removeEventListener('libratrack:session-expired', onExpired);
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const response = await authService.login(credentials);
    setSession(response.data.token, response.data.user);
    return response.data.user;
  }, [setSession]);

  const register = useCallback(async (payload) => {
    const response = await authService.register(payload);
    setSession(response.data.token, response.data.user);
    return response.data.user;
  }, [setSession]);

  const logout = useCallback(async () => {
    try { await authService.logout(); } catch { /* local logout still completes */ }
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((updated) => {
    setUser((current) => {
      const next = { ...current, ...updated };
      writeUser(next);
      return next;
    });
  }, []);

  const setTokenOnly = useCallback((newToken) => {
    writeToken(newToken);
    setToken(newToken);
  }, []);

  const can = useCallback((...roles) => Boolean(user && roles.includes(user.role)), [user]);
  const value = useMemo(() => ({
    user, token, loading, login, register, logout, clearSession, updateUser, setTokenOnly, can,
    isStaff: Boolean(user && user.role !== 'member'),
    isAdmin: user?.role === 'admin',
  }), [user, token, loading, login, register, logout, clearSession, updateUser, setTokenOnly, can]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
