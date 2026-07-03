import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  organization: string;
  email: string;
  phone: string;
  role: 'user' | 'reviewer' | 'admin';
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  toasts: ToastMessage[];
  addToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  login: (email: string, password: string) => Promise<void>;
  registerUser: (formData: any) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (email: string, password: string) => Promise<void>;
  updateProfile: (profileData: any) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('cop_corporate_token') || localStorage.getItem('nexus_token'));
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, type, text }]);
    setTimeout(() => removeToast(id), 5000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Configure global Axios token
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('cop_corporate_token', token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('cop_corporate_token');
      localStorage.removeItem('nexus_token');
    }
  }, [token]);

  // Load current user profile on boot
  useEffect(() => {
    const initAuth = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await axios.get('/api/auth/me');
        setUser(res.data);
      } catch (err: any) {
        console.error('Failed to restore session:', err);
        setToken(null);
        setUser(null);
        addToast('Session expired. Please log in again.', 'info');
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, [token]);

  const login = async (email: string, password: string) => {
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      setToken(res.data.token);
      setUser(res.data.user);
      addToast(`Welcome back, ${res.data.user.first_name}!`, 'success');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Authentication failed. Please check credentials.';
      addToast(msg, 'error');
      throw err;
    }
  };

  const registerUser = async (formData: any) => {
    try {
      await axios.post('/api/auth/register', formData);
      addToast('Registration successful! You can now log in.', 'success');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Registration failed. Try again.';
      addToast(msg, 'error');
      throw err;
    }
  };

  const logout = async () => {
    try {
      await axios.post('/api/auth/logout');
    } catch (err) {
      console.warn('API logout failed, clearing local session anyway');
    } finally {
      setToken(null);
      setUser(null);
      addToast('You have been safely logged out.', 'success');
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      await axios.post('/api/auth/forgot-password', { email });
      addToast('Simulated: Check your inbox for reset instructions!', 'success');
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to submit reset request.', 'error');
      throw err;
    }
  };

  const resetPassword = async (email: string, password: string) => {
    try {
      await axios.post('/api/auth/reset-password', { email, password });
      addToast('Password has been successfully changed.', 'success');
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to reset password.', 'error');
      throw err;
    }
  };

  const updateProfile = async (profileData: any) => {
    if (!user) return;
    try {
      const res = await axios.put(`/api/users/${user.id}`, profileData);
      setUser(res.data);
      addToast('Your profile has been updated.', 'success');
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to update profile.', 'error');
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      toasts,
      addToast,
      removeToast,
      login,
      registerUser,
      logout,
      forgotPassword,
      resetPassword,
      updateProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
