import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import HomeScreen from '../screens/home/HomeScreen';
import ChatScreen from '../screens/app/ChatScreen';
import UploadScreen from '../screens/app/UploadScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import TimelineScreen from '../screens/timeline/TimelineScreen';
import useTheme from '../hooks/useTheme';

const Tab = createBottomTabNavigator();

/**
 * Bottom Tab Navigator for the main application screens.
 * Exposes: Home, Chat, Upload, and Settings.
 * Styled dynamically using useTheme hook.
 */
export default function AppNavigator() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Home':
              iconName = 'home';
              break;
            case 'Chat':
              iconName = 'message-circle';
              break;
            case 'Upload':
              iconName = 'upload';
              break;
            case 'Settings':
              iconName = 'settings';
              break;
            default:
              iconName = 'home';
          }

          return <Feather name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.tabActive,
        tabBarInactiveTintColor: theme.colors.tabInactive,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBackground,
          borderTopWidth: 0.5,
          borderTopColor: theme.colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Upload" component={UploadScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
      <Tab.Screen 
        name="Timeline" 
        component={TimelineScreen} 
        options={{ tabBarButton: () => null }}
      />
    </Tab.Navigator>
  );
}
