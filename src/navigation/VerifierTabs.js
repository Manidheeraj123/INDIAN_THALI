import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import QueueScreen from '../screens/verifier/QueueScreen';
import ReviewedScreen from '../screens/verifier/ReviewedScreen';
import VerifierProfileScreen from '../screens/verifier/VerifierProfileScreen';
import { colors, fontSizes } from '../constants/theme';

const Tab = createBottomTabNavigator();

export default function VerifierTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Queue: focused ? 'list' : 'list-outline',
            Reviewed: focused ? 'checkmark-done' : 'checkmark-done-outline',
            Profile: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: '#fff' },
        tabBarLabelStyle: { fontSize: fontSizes.xs, fontWeight: '600' },
        headerTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontWeight: '700', fontSize: fontSizes.lg },
      })}
    >
      <Tab.Screen name="Queue" component={QueueScreen} options={{ title: 'Review Queue' }} />
      <Tab.Screen name="Reviewed" component={ReviewedScreen} options={{ title: 'Reviewed' }} />
      <Tab.Screen name="Profile" component={VerifierProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}
