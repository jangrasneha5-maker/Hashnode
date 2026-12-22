import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_STORAGE_KEY } from '../api/axios';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || null);
  const [status, setStatus] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY) ? 'loading' : 'guest'
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!storedToken) {
        if (isMounted) {
          setUser(null);
          setToken(null);
          setStatus('guest');
        }
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        if (isMounted && data?.user) {
          setUser(data.user);
          setToken(storedToken);
          setStatus('authenticated');
        } else if (isMounted) {
          clearSession();
        }
      } catch {
        if (isMounted) {
          clearSession();
        }
      }
    };

    verifySession();

    const handleUnauthorized = () => {
      if (isMounted) {
        clearSession();
      }
    };

    window.addEventListener('hashnode:unauthorized', handleUnauthorized);
    return () => {
      isMounted = false;
      window.removeEventListener('hashnode:unauthorized', handleUnauthorized);
    };
  }, [clearSession]);

  const register = useCallback(async ({ name, email, password }) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      status,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated',
      register,
      login,
      logout,
      updateUser,
    }),
    [user, token, status, register, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
