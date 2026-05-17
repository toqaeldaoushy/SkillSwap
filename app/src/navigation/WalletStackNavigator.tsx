import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { WalletScreen } from '../screens/wallet/WalletScreen';
import { TopUpScreen } from '../screens/wallet/TopUpScreen';
import type { WalletStackParamList } from './types';

const Stack = createNativeStackNavigator<WalletStackParamList>();

export const WalletStackNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="Wallet" component={WalletScreen} />
    <Stack.Screen name="TopUp" component={TopUpScreen} />
  </Stack.Navigator>
);
