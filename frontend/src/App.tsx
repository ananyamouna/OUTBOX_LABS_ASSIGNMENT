import React, { useState, useEffect } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { User } from './types';
import { authApi } from './services/api';

const GOOGLE_CLIENT_ID =
  (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
  '1087856488338-mock-client-id-for-development.apps.googleusercontent.com';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('reachinbox_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('reachinbox_token');
    if (token) {
      authApi
        .getMe()
        .then((res) => {
          setUser(res.user);
          localStorage.setItem('reachinbox_user', JSON.stringify(res.user));
        })
        .catch(() => {
          localStorage.removeItem('reachinbox_token');
          localStorage.removeItem('reachinbox_user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const handleLoginSuccess = (loggedInUser: User, token: string) => {
    setUser(loggedInUser);
    localStorage.setItem('reachinbox_token', token);
    localStorage.setItem('reachinbox_user', JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    localStorage.removeItem('reachinbox_token');
    localStorage.removeItem('reachinbox_user');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0F11] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-gray-400">Loading ReachInbox Scheduler...</span>
        </div>
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      {user ? (
        <Dashboard user={user} onLogout={handleLogout} />
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </GoogleOAuthProvider>
  );
};

export default App;
