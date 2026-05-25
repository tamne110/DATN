import { createContext, useContext, useMemo, useState } from 'react';
import { staffAuthApi, staffAuthStorage } from '../api/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(staffAuthStorage.get());

  const login = async (credentials) => {
    const data = await staffAuthApi.login(credentials);
    if (data.user.role !== 'STAFF' && data.user.role !== 'ADMIN') {
      throw new Error('Tai khoan nay khong co quyen vao man hinh nhan vien');
    }
    staffAuthStorage.set(data);
    setSession(data);
  };

  const logout = () => {
    staffAuthStorage.clear();
    setSession(null);
  };

  const refreshUser = async () => {
    try {
      const { staffApi } = await import('../api/staffApi.js');
      const latestUser = await staffApi.getProfile();
      setSession(prev => ({ ...prev, user: latestUser }));
      staffAuthStorage.set({ ...session, user: latestUser });
    } catch (err) {
      console.error('Lỗi làm mới user:', err);
    }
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
