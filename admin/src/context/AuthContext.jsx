import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('chiro_admin_access');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/api/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem('chiro_admin_access');
        localStorage.removeItem('chiro_admin_refresh');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('chiro_admin_access', data.accessToken);
    localStorage.setItem('chiro_admin_refresh', data.refreshToken);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('chiro_admin_refresh');
      await api.post('/api/auth/logout', { refreshToken });
    } catch {
      // ignore
    }
    localStorage.removeItem('chiro_admin_access');
    localStorage.removeItem('chiro_admin_refresh');
    setUser(null);
  };

  const can = (moduleName, action) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    const perms = user.permissions?.[moduleName];
    return Array.isArray(perms) && perms.includes(action);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
