import React, { useState, useEffect } from 'react';
import { View, Text, LogBox } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { ThemeProvider } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Inter_400Regular, Inter_700Bold } from '@expo-google-fonts/inter';
import MainTabs from './src/navigation/MainTabs';
import appStyle from './appStyle';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { UserProfileProvider } from './src/context/UserProfileContext';
import { EdgePanelProvider } from './src/context/EdgePanelContext';
import { AlertProvider } from './src/context/AlertContext';
import { NotificationProvider, useNotifications } from './src/context/NotificationContext';
import { OnboardingProvider, useOnboarding } from './src/context/OnboardingContext';
import OnboardingTour from './src/components/onboarding/OnboardingTour';

// Suppress Expo Go warnings for notifications (local notifications still work)
LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  'expo-notifications` functionality is not fully supported in Expo Go',
]);

// First-run tour: only once someone is signed in (never over the login screen, never in demo mode)
const TourGate = ({ visible, onComplete }) => {
  const { user, isDemo } = useAuth();
  return <OnboardingTour visible={visible && !!user && !isDemo} onComplete={onComplete} />;
};

const AppContent = ({ styleTheme }) => {
  const { initializeNotifications } = useNotifications();
  const { isComplete, isLoading } = useOnboarding();
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    // Initialize notifications when app opens
    // This will check for first-time users, schedule daily reminders, etc.
    const timer = setTimeout(() => {
      initializeNotifications();
      
      // Show onboarding tour if not completed
      // Wait a bit after welcome notification (if shown)
      if (!isLoading && !isComplete) {
        setTimeout(() => {
          setShowTour(true);
        }, 2500); // Show tour 2.5 seconds after app loads
      }
    }, 1000); // Wait 1 second after app loads

    return () => clearTimeout(timer);
  }, [initializeNotifications, isComplete, isLoading]);

  const handleTourComplete = () => {
    setShowTour(false);
  };

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeProvider theme={styleTheme}>
          <AuthProvider>
            <UserProfileProvider>
              <EdgePanelProvider>
                <AlertProvider>
                  <NavigationContainer theme={styleTheme}>
                    <MainTabs />
                  </NavigationContainer>
                  <TourGate visible={showTour} onComplete={handleTourComplete} />
                </AlertProvider>
              </EdgePanelProvider>
            </UserProfileProvider>
          </AuthProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
};

const AppRoot = () => {
  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Bold': Inter_700Bold,
  });
  const [styleTheme, setStyleTheme] = useState(null);

  useEffect(() => {
    if (appStyle && appStyle.colors) {
      setStyleTheme(appStyle);
    } else {
      console.error('AppRoot style invalid');
    }
  }, []);

  if (!fontsLoaded || !styleTheme) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000000' }}>
        <Text style={{ color: '#DC2626', fontSize: 18, fontFamily: 'Inter-Bold' }}>Loading...</Text>
      </View>
    );
  }

  return (
    <NotificationProvider>
      <OnboardingProvider>
        <AppContent styleTheme={styleTheme} />
      </OnboardingProvider>
    </NotificationProvider>
  );
};

export default AppRoot;