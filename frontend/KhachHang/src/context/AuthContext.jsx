import { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';
import { customerApi, customerAuthStorage } from '../api/customerApi.js';
import { storage, uid } from '../utils/storage.js';

const CURRENT_KEY = 'cinema.customer.current';
const SESSION_KEY = 'cinema.customer.session';

const AuthContext = createContext(null);

const initialCurrent = storage.get(CURRENT_KEY, null);
const initialSessionToken = storage.get(SESSION_KEY, uid('session'));
storage.set(SESSION_KEY, initialSessionToken);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(customerAuthStorage.get());
  const [currentUser, setCurrentUser] = useState(initialCurrent);
  const [serverBookings, setServerBookings] = useState([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [sessionToken] = useState(initialSessionToken);

  const fetchMyBookings = useCallback(async () => {
    if (!currentUser) {
      setServerBookings([]);
      return;
    }
    
    try {
      setIsLoadingBookings(true);
      const data = await customerApi.getMyBookings();
      setServerBookings(data || []);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    } finally {
      setIsLoadingBookings(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchMyBookings();
  }, [fetchMyBookings]);

  const persistCurrent = (user) => {
    setCurrentUser(user);
    storage.set(CURRENT_KEY, user);
  };

  const updateUser = (user) => {
    persistCurrent(user);
  };

  const login = async (identifier, password) => {
    const isEmail = identifier.includes('@');
    const email = isEmail ? identifier : null;
    const phone = !isEmail ? identifier : null;
    
    const data = await customerApi.authLogin({ email, phone, password });
    customerAuthStorage.set(data);
    setSession(data);
    persistCurrent(data.user);
  };

  const register = async (payload) => {
    const { fullName, identifier, password, hometown, provider = 'LOCAL' } = payload;
    const isEmail = identifier?.includes('@');
    const email = isEmail ? identifier : null;
    const phoneNumber = !isEmail ? identifier : null;

    const data = await customerApi.authRegister({ 
      fullName, 
      email, 
      phoneNumber, 
      password, 
      hometown,
      provider 
    });
    customerAuthStorage.set(data);
    setSession(data);
    persistCurrent(data.user);
  };

  const socialLogin = async (provider) => {
    const stamp = Date.now();
    await register({
      fullName: provider === 'GOOGLE' ? 'Google Customer' : 'Facebook Customer',
      email: `${provider.toLowerCase()}-${stamp}@guest.local`,
      password: `Social@${stamp}`,
      provider,
    });
  };

  const logout = () => {
    customerAuthStorage.clear();
    setSession(null);
    persistCurrent(null);
    setServerBookings([]);
  };

  const value = useMemo(() => ({
    session,
    currentUser,
    sessionToken,
    isAuthenticated: Boolean(currentUser),
    login,
    register,
    updateUser,
    socialLogin,
    logout,
    myBookings: serverBookings,
    isLoadingBookings,
    refreshBookings: fetchMyBookings
  }), [session, currentUser, sessionToken, serverBookings, isLoadingBookings, fetchMyBookings]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
