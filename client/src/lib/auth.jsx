import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api.js';

const TOKEN_KEY = 'sc_token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const onExpired = () => logout();
    window.addEventListener('sc:session-expired', onExpired);
    return () => window.removeEventListener('sc:session-expired', onExpired);
  }, [logout]);

  /** Validate a stored session once per page load. */
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    apiRequest('/auth/me', { token: storedToken })
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => {
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [logout]);

  const login = useCallback(async (phone, password) => {
    const data = await apiRequest('/auth/login', { method: 'POST', body: { phone, password } });
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const register = useCallback(
    (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
    []
  );

  const refresh = useCallback(async () => {
    if (!token) return null;
    const data = await apiRequest('/auth/me', { token });
    setUser(data.user);
    return data.user;
  }, [token]);

  const updateUser = useCallback((next) => setUser(next), []);

  const value = useMemo(
    () => ({ token, user, loading, login, register, logout, refresh, updateUser }),
    [token, user, loading, login, register, logout, refresh, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
