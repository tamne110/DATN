import { createContext, useContext, useMemo, useState } from 'react';
import { adminAuthApi, adminAuthStorage } from '../api/authApi.js';
import { adminApi } from '../api/adminApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(adminAuthStorage.get());

  const login = async (credentials) => {
    const data = await adminAuthApi.login(credentials);
    if (data.user.role !== 'ADMIN' && data.user.role !== 'STAFF') {
      throw new Error('Tài khoản này không có quyền vào màn hình quản trị');
    }
    adminAuthStorage.set(data);
    setSession(data);
  };

  const logout = () => {
    adminAuthStorage.clear();
    setSession(null);
  };

  const refreshUser = async () => {
    const updatedUser = await adminApi.getProfile();
    const currentSession = adminAuthStorage.get();
    const newSession = { ...currentSession, user: updatedUser };
    adminAuthStorage.set(newSession);
    setSession(newSession);
  };

  const value = useMemo(() => ({
    session,
    currentUser: session?.user || null,
    headers: session?.authHeaders || null,
    isAuthenticated: Boolean(session?.user),
    login,
    logout,
    refreshUser,
  }), [session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
