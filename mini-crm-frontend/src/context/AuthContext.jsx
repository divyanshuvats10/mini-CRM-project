import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { getToken, removeToken, setToken } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // Restore the session from a saved token.
  useEffect(() => {
    if (!getToken()) return;
    api
      .get('/auth/user-jwt')
      .then(({ data }) => {
        if (data.user) setUser(data.user);
        else removeToken();
      })
      .catch(() => removeToken())
      .finally(() => setLoading(false));
  }, []);

  // The API client fires this when the server rejects our token.
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (credential) => {
    const { data } = await api.post('/auth/google-jwt', { credential });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const loginDemo = useCallback(async () => {
    const { data } = await api.post('/auth/demo');
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    removeToken();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, loginDemo, logout }), [user, loading, login, loginDemo, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
