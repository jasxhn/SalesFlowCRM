import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, clearToken, setUnauthorizedHandler } from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while we check an existing token

  // on page load: if a token is saved, ask the server who it belongs to
  useEffect(() => {
    async function checkLogin() {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.get('/auth/me');
        setUser(data.user);
      } catch {
        clearToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    checkLogin();
  }, []);

  function logout() {
    clearToken();
    setUser(null);
  }

  // if any request gets a 401 (expired token), log out automatically
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, []);

  async function login(username, password) {
    const data = await api.post('/auth/login', { username, password });
    setToken(data.token);
    setUser(data.user);
  }

  async function register(username, password) {
    const data = await api.post('/auth/register', { username, password });
    setToken(data.token);
    setUser(data.user);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}