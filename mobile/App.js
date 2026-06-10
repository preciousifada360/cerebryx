import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { registerRootComponent } from 'expo';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useShareIntent } from 'expo-share-intent';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider } from './src/context/ThemeContext';
import useTheme from './src/hooks/useTheme';
import useAuth from './src/hooks/useAuth';
import RootNavigator, { navigationRef } from './src/navigation/RootNavigator';
import api from './src/config/api';
import Toast from './src/components/ui/Toast';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Keep splash screen visible while fonts load
SplashScreen.preventAutoHideAsync().catch(() => {});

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

        // Navigate to Upload screen with shared text pre-filled for review
        setToast({
          visible: true,
          message: 'Shared text received — review before saving',
          type: 'info',
        });

        const navigateToUpload = () => {
          if (navigationRef.isReady()) {
            navigationRef.navigate('Upload', { sharedText: sharedText.trim() });
          } else {
            setTimeout(navigateToUpload, 100);
          }
        };
        navigateToUpload();
        resetShareIntent();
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
 * ErrorBoundary
 *
 * Catches render-time crashes anywhere in the React tree and shows a readable
 * error message instead of a silent white screen.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, backgroundColor: '#0F0F12', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ color: '#FF6B6B', fontSize: 16, textAlign: 'center', fontWeight: '600', marginBottom: 8 }}>Something went wrong</Text>
          <Text style={{ color: '#9090A8', fontSize: 12, textAlign: 'center' }}>{this.state.error?.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

/**
 * Cerebryx Mobile Application Entry Point.
 * Sets up global Gesture Handler context, provides app-wide Authentication
 * and Theme contexts, and mounts the root application content.
 */
function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F0F12', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#6C5CE7" size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <ThemeProvider>
            <AuthProvider>
              <AppContent />
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;

// Register the root component so the native runtime ("main") can mount the app.
// Without this the bundle loads but nothing renders → blank white screen.
registerRootComponent(App);
