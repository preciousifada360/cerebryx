import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Notifications from 'expo-notifications';
import { useShareIntent } from 'expo-share-intent';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider } from './src/context/ThemeContext';
import useTheme from './src/hooks/useTheme';
import useAuth from './src/hooks/useAuth';
import RootNavigator, { navigationRef } from './src/navigation/RootNavigator';
import api from './src/config/api';
import Toast from './src/components/ui/Toast';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Handle foreground notifications presentation
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function AppContent() {
  const { isDark } = useTheme();
  const { user } = useAuth();

  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });

  // Handle share intent
  useEffect(() => {
    if (hasShareIntent && shareIntent) {
      // Check if it's text sharing
      if (shareIntent.type === 'text' || shareIntent.type === 'weburl') {
        const sharedText = shareIntent.value;
        if (!sharedText || !sharedText.trim()) {
          resetShareIntent();
          return;
        }

        if (!user) {
          setToast({
            visible: true,
            message: 'Please log in first',
            type: 'error',
          });
          const navigateToLogin = () => {
            if (navigationRef.isReady()) {
              navigationRef.navigate('Login');
            } else {
              setTimeout(navigateToLogin, 100);
            }
          };
          navigateToLogin();
          resetShareIntent();
          return;
        }

        // Saving shared text to brain
        setToast({
          visible: true,
          message: 'Saving to your brain...',
          type: 'info',
        });

        api.post('/upload', { text: sharedText.trim(), sourceLabel: 'share sheet' })
          .then((response) => {
            const stored = response.data?.stored || 0;
            setToast({
              visible: true,
              message: `Saved! ${stored} ${stored === 1 ? 'memory' : 'memories'} added`,
              type: 'success',
            });
          })
          .catch((error) => {
            console.error('Failed to save shared text:', error);
            setToast({
              visible: true,
              message: 'Failed to save. Try again.',
              type: 'error',
            });
          })
          .finally(() => {
            resetShareIntent();
          });
      } else {
        // If other content type was shared, reset
        resetShareIntent();
      }
    }
  }, [hasShareIntent, shareIntent, user]);

  // Register push notifications when user logs in/authenticates
  useEffect(() => {
    if (!user) return;

    async function registerForPushNotifications() {
      try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        // If not granted and not explicitly denied (e.g. undetermined), request permissions
        if (existingStatus !== 'granted' && existingStatus !== 'denied') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (finalStatus !== 'granted') {
          console.log('Permission not granted for push notifications.');
          return;
        }

        // Get Expo push token
        const tokenData = await Notifications.getExpoPushTokenAsync();
        const token = tokenData.data;

        if (token) {
          await api.post('/notify/register', { token });
          console.log('Successfully registered Expo push token:', token);
        }
      } catch (error) {
        console.warn('Failed to register for push notifications:', error);
      }
    }

    registerForPushNotifications();
  }, [user]);

  // Handle notification response tap
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const memoryId = response.notification.request.content.data?.memoryId;
      console.log('Notification tapped. MemoryId:', memoryId);
      if (memoryId) {
        // Navigate to Timeline screen and highlight the memory
        const navigateToMemory = () => {
          if (navigationRef.isReady()) {
            navigationRef.navigate('Timeline', { selectedId: memoryId });
          } else {
            setTimeout(navigateToMemory, 100);
          }
        };
        navigateToMemory();
      }
    });

    return () => subscription.remove();
  }, []);

  return (
    <>
      <StatusBar 
        style={isDark ? 'light' : 'dark'} 
        backgroundColor="transparent"
        translucent
      />
      <RootNavigator />
      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </>
  );
}

/**
 * Cerebryx Mobile Application Entry Point.
 * Sets up global Gesture Handler context, provides app-wide Authentication
 * and Theme contexts, and mounts the root application content.
 */
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
