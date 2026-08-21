// Session state for the host app. Same shape as the traveller app's context,
// but it also enforces that the signed-in user is actually a host.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getToken,
  getStoredUser,
  clearSession,
  fetchMe,
  login as apiLogin,
  signup as apiSignup,
} from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [checking, setChecking] = useState(() => Boolean(getToken()));

  useEffect(() => {
    let cancelled = false;
    if (!getToken()) {
      setChecking(false);
      return undefined;
    }
    fetchMe()
      .then((me) => { if (!cancelled) setUser(me); })
      .catch(() => {
        if (!cancelled) {
          clearSession();
          setUser(null);
        }
      })
      .finally(() => { if (!cancelled) setChecking(false); });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await apiLogin(email, password);
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async (payload) => {
    const data = await apiSignup(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      checking,
      isSignedIn: Boolean(user),
      isHost: user?.role === 'host' || user?.role === 'admin',
      login,
      signup,
      logout,
    }),
    [user, checking, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
