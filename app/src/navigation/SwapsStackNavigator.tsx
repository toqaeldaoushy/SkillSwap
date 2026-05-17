import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SwapsScreen } from '../screens/swaps/SwapsScreen';
import { ActiveSwapScreen } from '../screens/swaps/ActiveSwapScreen';
import { SubmitDeliverableScreen } from '../screens/swaps/SubmitDeliverableScreen';
import { UserProfileScreen } from '../screens/profile/UserProfileScreen';
import { ReviewScreen } from '../screens/profile/ReviewScreen';
import type { SwapsStackParamList } from './types';

const Stack = createNativeStackNavigator<SwapsStackParamList>();

export const SwapsStackNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="Swaps" component={SwapsScreen} />
    <Stack.Screen name="ActiveSwap" component={ActiveSwapScreen} />
    <Stack.Screen name="SubmitDeliverable" component={SubmitDeliverableScreen} />
    <Stack.Screen name="UserProfile" component={UserProfileScreen as any} />
    <Stack.Screen name="Review" component={ReviewScreen as any} />
  </Stack.Navigator>
);
