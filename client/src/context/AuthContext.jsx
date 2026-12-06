import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bmc_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem('bmc_token'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('bmc:logout', onLogout);
    return () => window.removeEventListener('bmc:logout', onLogout);
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('bmc_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const login = useCallback(async (email, password) => saveSession((await api.post('/auth/login', { email, password })).data), []);
  const register = useCallback(async (form) => saveSession((await api.post('/auth/register', form)).data), []);
  const logout = useCallback(() => {
    localStorage.removeItem('bmc_token');
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
