import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { HomeStackNavigator } from './HomeStackNavigator';
import { SwapsStackNavigator } from './SwapsStackNavigator';
import { WalletStackNavigator } from './WalletStackNavigator';
import { ProfileStackNavigator } from './ProfileStackNavigator';
import { colors } from '../theme';
import type { MainTabsParamList } from './types';

const Tab = createBottomTabNavigator<MainTabsParamList>();

export const MainTabsNavigator: React.FC = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textSecondary,
      tabBarLabelStyle: { fontWeight: '700', fontSize: 12 },
      tabBarStyle: {
        backgroundColor: colors.card,
        borderTopColor: colors.border,
        height: 64,
        paddingBottom: 8,
        paddingTop: 6,
      },
    }}
  >
    <Tab.Screen
      name="HomeTab"
      component={HomeStackNavigator}
      options={{
        title: 'Home',
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons
            name={focused ? 'home' : 'home-outline'}
            size={size}
            color={color}
          />
        ),
      }}
    />
    <Tab.Screen
      name="SwapsTab"
      component={SwapsStackNavigator}
      options={{
        title: 'Swaps',
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons
            name={focused ? 'swap-horizontal' : 'swap-horizontal-outline'}
            size={size}
            color={color}
          />
        ),
      }}
    />
    <Tab.Screen
      name="WalletTab"
      component={WalletStackNavigator}
      options={{
        title: 'Wallet',
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons
            name={focused ? 'wallet' : 'wallet-outline'}
            size={size}
            color={color}
          />
        ),
      }}
    />
    <Tab.Screen
      name="ProfileTab"
      component={ProfileStackNavigator}
      options={{
        title: 'Profile',
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons
            name={focused ? 'person' : 'person-outline'}
            size={size}
            color={color}
          />
        ),
      }}
    />
  </Tab.Navigator>
);
