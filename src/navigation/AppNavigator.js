import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from '../components/LoadingScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import UserTabs from './UserTabs';
import VerifierTabs from './VerifierTabs';
import UploadMealScreen from '../screens/user/UploadMealScreen';
import MealDetailScreen from '../screens/user/MealDetailScreen';
import ReviewScreen from '../screens/verifier/ReviewScreen';
import { colors } from '../constants/theme';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, profile, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerTintColor: colors.primary, headerBackTitle: 'Back' }}>
        {!user || !profile ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Signup" component={SignupScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: false }} />
          </>
        ) : profile.role === 'verifier' ? (
          <>
            <Stack.Screen name="VerifierTabs" component={VerifierTabs} options={{ headerShown: false }} />
            <Stack.Screen name="Review" component={ReviewScreen} options={{ title: 'Review Meal', headerBackTitle: 'Queue' }} />
            <Stack.Screen name="MealDetailVerifier" component={MealDetailScreen} options={{ title: 'Meal Detail' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="UserTabs" component={UserTabs} options={{ headerShown: false }} />
            <Stack.Screen name="UploadMeal" component={UploadMealScreen} options={{ title: 'Upload Meal', presentation: 'modal' }} />
            <Stack.Screen name="MealDetail" component={MealDetailScreen} options={{ title: 'Meal Detail' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
