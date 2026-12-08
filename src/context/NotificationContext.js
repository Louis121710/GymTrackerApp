import React, { createContext, useContext, useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { loadEntries, getCurrentUser } from '../utils/storage';

// Configure how notifications are handled when app is in foreground
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch (error) {
  // Silently handle if notifications aren't fully supported (Expo Go limitation)
  console.log('Notification handler setup:', error.message);
}

// Notification identifiers
const NOTIFICATION_IDS = {
  WEIGHT_REMINDER: 'weight_reminder',
  CREATINE_REMINDER: 'creatine_reminder',
  WEIGHT_REMINDER_5PM: 'weight_reminder_5pm',
  WEIGHT_REMINDER_10PM: 'weight_reminder_10pm',
};

// Create the context
const NotificationContext = createContext();

// Custom hook to use the notification context
export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

// Helper function to check if user has logged a record today
const hasLoggedRecordToday = async () => {
  try {
    const username = await getCurrentUser();
    if (!username) return false;

    const entries = await loadEntries(username);
    if (!entries || entries.length === 0) return false;

    const today = new Date();
    const todayStr = today.toLocaleDateString();

    return entries.some(entry => {
      const entryDate = entry.date || new Date(entry.timestamp).toLocaleDateString();
      return entryDate === todayStr;
    });
  } catch (error) {
    console.error('Error checking if record logged today:', error);
    return false;
  }
};

// Helper function to check if user is first-time (no entries)
const isFirstTimeUser = async () => {
  try {
    const username = await getCurrentUser();
    if (!username) return false;

    const entries = await loadEntries(username);
    return !entries || entries.length === 0;
  } catch (error) {
    console.error('Error checking if first-time user:', error);
    return false;
  }
};

// Notification Provider component
export const NotificationProvider = ({ children }) => {
  const [expoPushToken, setExpoPushToken] = useState(null);
  const [permissionStatus, setPermissionStatus] = useState(null);

  useEffect(() => {
    // Set up notification channel for Android and request permissions
    setupNotifications();
  }, []);

  // Set up notification channel (Android) and request permissions
  const setupNotifications = async () => {
    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#DC2626',
        });
      } catch (error) {
        console.log('Error setting up notification channel:', error);
      }
    }
    
    // Request permissions
    await requestPermissions();
    
    // Initialize all notifications after permissions are granted
    initializeNotifications();
  };

  // Request notification permissions (for local notifications)
  const requestPermissions = async () => {
    // Local notifications aren't supported on web; skip (also avoids a browser permission prompt on load)
    if (Platform.OS === 'web') return false;
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      setPermissionStatus(finalStatus);
      return finalStatus === 'granted';
    } catch (error) {
      // Handle Expo Go limitations gracefully
      if (error.message && error.message.includes('Expo Go')) {
        console.log('Local notifications may have limited functionality in Expo Go');
      } else {
        console.error('Error requesting notification permissions:', error);
      }
      return false;
    }
  };

  // Initialize all notifications
  const initializeNotifications = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) return;

      // Check if first-time user and show welcome
      const isFirstTime = await isFirstTimeUser();
      if (isFirstTime) {
        await scheduleWelcomeNotification();
      }

      // Schedule daily recurring reminders
      await scheduleDailyReminders();

      // Schedule conditional reminders if no record logged
      await scheduleConditionalReminders();
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  };

  // Schedule welcome notification for first-time users
  const scheduleWelcomeNotification = async () => {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Welcome to Gym Tracker! 🎉',
          body: 'Start your fitness journey by logging your first weight record.',
          sound: Platform.OS === 'ios' ? 'default' : true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 2,
        },
      });
    } catch (error) {
      console.error('Error scheduling welcome notification:', error);
    }
  };

  // Schedule daily recurring reminders (11 AM weight log, 8 PM creatine)
  const scheduleDailyReminders = async () => {
    try {
      const now = new Date();
      
      // 11 AM - Weight log reminder
      const weightHour = 11;
      const weightMinute = 0;
      const weightDate = new Date();
      weightDate.setHours(weightHour, weightMinute, 0, 0);
      
      // If time has passed today, schedule for tomorrow
      if (weightDate < now) {
        weightDate.setDate(weightDate.getDate() + 1);
      }

      await Notifications.scheduleNotificationAsync({
        identifier: NOTIFICATION_IDS.WEIGHT_REMINDER,
        content: {
          title: 'Time to Log Your Weight! ⚖️',
          body: 'Don\'t forget to log your weight for today.',
          sound: Platform.OS === 'ios' ? 'default' : true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: weightHour,
          minute: weightMinute,
        },
      });

      // 8 PM - Creatine reminder
      const creatineHour = 20; // 8 PM
      const creatineMinute = 0;
      const creatineDate = new Date();
      creatineDate.setHours(creatineHour, creatineMinute, 0, 0);
      
      // If time has passed today, schedule for tomorrow
      if (creatineDate < now) {
        creatineDate.setDate(creatineDate.getDate() + 1);
      }

      await Notifications.scheduleNotificationAsync({
        identifier: NOTIFICATION_IDS.CREATINE_REMINDER,
        content: {
          title: 'Creatine Reminder 💊',
          body: 'Time to take your creatine supplement!',
          sound: Platform.OS === 'ios' ? 'default' : true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: creatineHour,
          minute: creatineMinute,
        },
      });
    } catch (error) {
      console.error('Error scheduling daily reminders:', error);
    }
  };

  // Schedule conditional reminders (5 PM and 10 PM) if no record logged
  const scheduleConditionalReminders = async () => {
    try {
      const hasLogged = await hasLoggedRecordToday();
      if (hasLogged) {
        // Cancel reminders if record already logged
        await cancelConditionalReminders();
        return;
      }

      const now = new Date();
      
      // 5 PM reminder
      const reminder5PMHour = 17; // 5 PM
      const reminder5PMMinute = 0;
      const reminder5PMDate = new Date();
      reminder5PMDate.setHours(reminder5PMHour, reminder5PMMinute, 0, 0);

      // 10 PM reminder
      const reminder10PMHour = 22; // 10 PM
      const reminder10PMMinute = 0;
      const reminder10PMDate = new Date();
      reminder10PMDate.setHours(reminder10PMHour, reminder10PMMinute, 0, 0);

      // Only schedule if time hasn't passed today
      if (reminder5PMDate >= now) {
        await Notifications.scheduleNotificationAsync({
          identifier: NOTIFICATION_IDS.WEIGHT_REMINDER_5PM,
          content: {
            title: 'Reminder: Log Your Weight 📊',
            body: 'You haven\'t logged your weight today. Don\'t forget to track your progress!',
            sound: Platform.OS === 'ios' ? 'default' : true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: reminder5PMDate,
          },
        });
      }

      if (reminder10PMDate >= now) {
        await Notifications.scheduleNotificationAsync({
          identifier: NOTIFICATION_IDS.WEIGHT_REMINDER_10PM,
          content: {
            title: 'Final Reminder: Log Your Weight! 📊',
            body: 'Last chance to log your weight for today. Track your progress now!',
            sound: Platform.OS === 'ios' ? 'default' : true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: reminder10PMDate,
          },
        });
      }
    } catch (error) {
      console.error('Error scheduling conditional reminders:', error);
    }
  };

  // Cancel conditional reminders when record is logged
  const cancelConditionalReminders = async () => {
    if (Platform.OS === 'web') return;
    try {
      await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.WEIGHT_REMINDER_5PM);
      await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.WEIGHT_REMINDER_10PM);
    } catch (error) {
      console.error('Error canceling conditional reminders:', error);
    }
  };

  // Show a simple local notification (legacy function, kept for compatibility)
  const showNotification = async (title, body) => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      
      if (status !== 'granted') {
        console.log('Notification permissions not granted');
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: title,
          body: body,
          sound: Platform.OS === 'ios' ? 'default' : true,
        },
        trigger: null, // Show immediately
      });
    } catch (error) {
      // Handle Expo Go limitations gracefully - local notifications should still work
      if (error.message && error.message.includes('push')) {
        // This is about push notifications, not local - ignore
        console.log('Push notifications not available in Expo Go (local notifications should still work)');
      } else {
        console.error('Error showing notification:', error);
      }
    }
  };

  // Request push notification permissions (only needed for remote push notifications)
  const registerForPushNotificationsAsync = async () => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      setPermissionStatus(finalStatus);

      if (finalStatus !== 'granted') {
        console.log('Notification permissions not granted');
        return null;
      }

      // Get the push token (for push notifications, not needed for local)
      // Note: This requires a development build, not Expo Go
      try {
        const token = (await Notifications.getExpoPushTokenAsync()).data;
        setExpoPushToken(token);
        return token;
      } catch (error) {
        console.log('Push token not available (requires development build):', error.message);
        return null;
      }
    } catch (error) {
      console.error('Error registering for push notifications:', error);
      return null;
    }
  };

  const value = {
    expoPushToken,
    permissionStatus,
    showNotification,
    registerForPushNotificationsAsync,
    initializeNotifications,
    cancelConditionalReminders,
    scheduleConditionalReminders,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationContext;
