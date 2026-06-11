import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import HomeScreen from '../screens/home/HomeScreen';
import SearchScreen from '../screens/search/SearchScreen';
import ChatScreen from '../screens/app/ChatScreen';
import UploadScreen from '../screens/app/UploadScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import TimelineScreen from '../screens/timeline/TimelineScreen';
import DailyBriefScreen from '../screens/brief/DailyBriefScreen';
import useTheme from '../hooks/useTheme';

const Tab = createBottomTabNavigator();

/**
 * Bottom Tab Navigator for the main application screens.
 * Home, Chat, Capture (Upload), Settings. Timeline is reachable but hidden from the bar.
 * Active tab shows a subtle 4px violet indicator dot below the icon.
 */
export default function AppNavigator() {
  const { theme } = useTheme();

  const renderIcon = (name, size) => ({ color, focused }) => (
    <View style={styles.iconWrap}>
      <Feather name={name} size={size} color={color} />
      <View style={[styles.dot, { backgroundColor: focused ? theme.colors.primary : 'transparent' }]} />
    </View>
  );

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textTertiary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopWidth: 0.5,
          borderTopColor: theme.colors.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
          marginTop: 2,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: 'Home', tabBarIcon: renderIcon('home', 22) }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{ tabBarLabel: 'Search', tabBarIcon: renderIcon('search', 22) }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{ tabBarLabel: 'Chat', tabBarIcon: renderIcon('message-circle', 22) }}
      />
      <Tab.Screen
        name="Upload"
        component={UploadScreen}
        options={{ tabBarLabel: 'Capture', tabBarIcon: renderIcon('plus-circle', 26) }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: 'Settings', tabBarIcon: renderIcon('settings', 22) }}
      />
      <Tab.Screen
        name="Timeline"
        component={TimelineScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="DailyBrief"
        component={DailyBriefScreen}
        options={{ tabBarButton: () => null }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
});
