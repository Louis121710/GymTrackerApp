import React, { createContext, useState, useContext, useEffect } from 'react';
import { getCurrentUser, saveCurrentUser } from '../utils/storage';
import { setCloudSyncEnabled } from '../utils/firebaseStorage';
import { DEMO_USERNAME, isDemoUser } from '../demo/constants';
import { startDemoMode, exitDemoMode } from '../demo/demoMode';

// Create the context
const AuthContext = createContext();

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Auth Provider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const currentUser = await getCurrentUser();
      // Only set user if it's a valid non-empty string
      const validUser = currentUser && currentUser.trim() !== '' ? currentUser : null;
      setCloudSyncEnabled(!isDemoUser(validUser));
      setUser(validUser);
    } catch (error) {
      console.error('Auth check error:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username) => {
    setCloudSyncEnabled(!isDemoUser(username));
    await saveCurrentUser(username);
    setUser(username);
  };

  // Load sample data and sign in as the reserved demo user
  const startDemo = async () => {
    await startDemoMode();
    await saveCurrentUser(DEMO_USERNAME);
    setUser(DEMO_USERNAME);
  };

  // Discard all demo data and return to the login screen
  const exitDemo = async () => {
    await exitDemoMode();
    await saveCurrentUser('');
    setUser(null);
  };

  const logout = async () => {
    if (isDemoUser(user)) {
      await exitDemo();
      return;
    }
    await saveCurrentUser('');
    setUser(null);
  };

  const value = {
    user,
    loading,
    isDemo: isDemoUser(user),
    login,
    logout,
    startDemo,
    exitDemo,
    checkAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Default export
export default AuthContext;
