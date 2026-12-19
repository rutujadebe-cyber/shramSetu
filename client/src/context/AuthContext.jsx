import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Restore the session on page load.
  useEffect(() => {
    if (!tokenStore.get()) return;
    api.get('/auth/me')
      .then((res) => setUser(res.user))
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  // Any 401 from the API logs the user out.
  useEffect(() => {
    window.addEventListener('auth:expired', logout);
    return () => window.removeEventListener('auth:expired', logout);
  }, [logout]);

  const handleAuth = (res) => {
    tokenStore.set(res.token);
    setUser(res.user);
    return res.user;
  };

  const value = useMemo(() => ({
    user,
    loading,
    login: (body) => api.post('/auth/login', body).then(handleAuth),
    register: (body) => api.post('/auth/register', body).then(handleAuth),
    logout,
    setUser,
  }), [user, loading, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
