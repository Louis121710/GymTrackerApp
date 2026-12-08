import React, { createContext, useState, useContext, useEffect } from 'react';
import {
  getCurrentUser,
  saveCurrentUser,
  loadUsers,
  syncAllUserData,
} from '../utils/storage';
import { setCloudSyncEnabled } from '../utils/firebaseStorage';
import { isCloudAuthAvailable, ensureCloudSession, signOutOfCloud } from '../utils/cloudAuth';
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
  // Cloud sync state: 'off' (not configured, or demo), 'idle' (signed out), 'connecting',
  // 'connected' or 'paused' (signed in locally, but the cloud account could not be used).
  const [cloudStatus, setCloudStatus] = useState(isCloudAuthAvailable() ? 'idle' : 'off');

  // Runs once on launch: restore the signed-in user and reconnect to the cloud
  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Link a locally signed-in user to their cloud account, then sync. Never throws and is
  // never awaited by the UI: the app works from local storage while this runs (or fails).
  const connectCloud = async (username, password) => {
    if (!isCloudAuthAvailable() || isDemoUser(username)) {
      setCloudStatus('off');
      return;
    }
    if (!password) {
      setCloudStatus('paused');
      return;
    }
    try {
      setCloudStatus('connecting');
      const result = await ensureCloudSession(username, password);
      if (result.reason === 'cancelled') return; // logged out meanwhile
      if (!result.ok) {
        console.warn('Cloud sync paused:', result.reason);
        setCloudStatus('paused');
        return;
      }
      setCloudStatus('connected');
      await syncAllUserData(username);
    } catch (error) {
      console.warn('Cloud connect failed; continuing with local data.', error);
      setCloudStatus('paused');
    }
  };

  // Credentials are looked up on the device: Firebase's session is kept in memory only
  const reconnectCloud = async (username) => {
    const users = await loadUsers();
    const record = users.find((u) => u.username === username);
    await connectCloud(username, record ? record.password : null);
  };

  const checkAuth = async () => {
    try {
      const currentUser = await getCurrentUser();
      // Only set user if it's a valid non-empty string
      const validUser = currentUser && currentUser.trim() !== '' ? currentUser : null;
      setCloudSyncEnabled(!isDemoUser(validUser));
      setUser(validUser);
      if (validUser) {
        reconnectCloud(validUser).catch(console.warn);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // `cloudReady`: the caller has already signed in to the cloud (sign-up, or restoring an
  // account on a new device), so there is nothing left to connect.
  const login = async (username, password, { cloudReady = false } = {}) => {
    setCloudSyncEnabled(!isDemoUser(username));
    await saveCurrentUser(username);
    setUser(username);
    if (isDemoUser(username)) return;
    if (cloudReady) {
      setCloudStatus('connected');
    } else if (password) {
      connectCloud(username, password).catch(console.warn);
    } else {
      reconnectCloud(username).catch(console.warn);
    }
  };

  // Load sample data and sign in as the reserved demo user
  const startDemo = async () => {
    await startDemoMode();
    await saveCurrentUser(DEMO_USERNAME);
    setCloudStatus('off');
    setUser(DEMO_USERNAME);
  };

  // Discard all demo data and return to the login screen
  const exitDemo = async () => {
    await exitDemoMode();
    await saveCurrentUser('');
    setCloudStatus(isCloudAuthAvailable() ? 'idle' : 'off');
    setUser(null);
  };

  const logout = async () => {
    if (isDemoUser(user)) {
      await exitDemo();
      return;
    }
    await signOutOfCloud();
    setCloudStatus(isCloudAuthAvailable() ? 'idle' : 'off');
    await saveCurrentUser('');
    setUser(null);
  };

  const value = {
    user,
    loading,
    isDemo: isDemoUser(user),
    cloudStatus,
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
