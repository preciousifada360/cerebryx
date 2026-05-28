import React from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from './src/context/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';

/**
 * Cerebryx Mobile Application Entry Point.
 * Sets up global Gesture Handler context, provides app-wide Authentication
 * context via AuthProvider, and mounts the RootNavigator stack.
 */
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <StatusBar barStyle="dark-content" />
        <RootNavigator />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
