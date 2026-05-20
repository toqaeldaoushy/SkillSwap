import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { HomeScreen } from '../screens/tasks/HomeScreen';
import { TaskDetailScreen } from '../screens/tasks/TaskDetailScreen';
import { PostTaskScreen } from '../screens/tasks/PostTaskScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';

import { SwapsScreen } from '../screens/swaps/SwapsScreen';
import { ActiveSwapScreen } from '../screens/swaps/ActiveSwapScreen';
import { SubmitDeliverableScreen } from '../screens/swaps/SubmitDeliverableScreen';

import { SearchScreen } from '../screens/search/SearchScreen';
import { UserProfileScreen as SearchUserProfileScreen } from '../screens/search/UserProfileScreen';

import { WalletScreen } from '../screens/wallet/WalletScreen';
import { TopUpScreen } from '../screens/wallet/TopUpScreen';

import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { UserProfileScreen } from '../screens/profile/UserProfileScreen';
import { ReviewScreen } from '../screens/profile/ReviewScreen';

import { colors } from '../theme';
import type {
  HomeStackParamList,
  SwapsStackParamList,
  SearchStackParamList,
  WalletStackParamList,
  ProfileStackParamList,
  MainTabsParamList,
} from './types';

const Tab = createBottomTabNavigator<MainTabsParamList>();

const HomeStackNav = createNativeStackNavigator<HomeStackParamList>();
const HomeStack: React.FC = () => (
  <HomeStackNav.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <HomeStackNav.Screen name="Home" component={HomeScreen} />
    <HomeStackNav.Screen name="TaskDetail" component={TaskDetailScreen} />
    <HomeStackNav.Screen name="PostTask" component={PostTaskScreen} />
    <HomeStackNav.Screen name="UserProfile" component={UserProfileScreen as any} />
    <HomeStackNav.Screen name="Notifications" component={NotificationsScreen} />
  </HomeStackNav.Navigator>
);

const SwapsStackNav = createNativeStackNavigator<SwapsStackParamList>();
const SwapsStack: React.FC = () => (
  <SwapsStackNav.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <SwapsStackNav.Screen name="Swaps" component={SwapsScreen} />
    <SwapsStackNav.Screen name="ActiveSwap" component={ActiveSwapScreen} />
    <SwapsStackNav.Screen name="SubmitDeliverable" component={SubmitDeliverableScreen} />
    <SwapsStackNav.Screen name="UserProfile" component={UserProfileScreen as any} />
    <SwapsStackNav.Screen name="Review" component={ReviewScreen as any} />
  </SwapsStackNav.Navigator>
);

const SearchStackNav = createNativeStackNavigator<SearchStackParamList>();
const SearchStack: React.FC = () => (
  <SearchStackNav.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <SearchStackNav.Screen name="Search" component={SearchScreen} />
    <SearchStackNav.Screen name="UserProfile" component={SearchUserProfileScreen as any} />
  </SearchStackNav.Navigator>
);

const WalletStackNav = createNativeStackNavigator<WalletStackParamList>();
const WalletStack: React.FC = () => (
  <WalletStackNav.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <WalletStackNav.Screen name="Wallet" component={WalletScreen} />
    <WalletStackNav.Screen name="TopUp" component={TopUpScreen} />
  </WalletStackNav.Navigator>
);

const ProfileStackNav = createNativeStackNavigator<ProfileStackParamList>();
const ProfileStack: React.FC = () => (
  <ProfileStackNav.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <ProfileStackNav.Screen name="Profile" component={ProfileScreen} />
    <ProfileStackNav.Screen name="EditProfile" component={EditProfileScreen} />
    <ProfileStackNav.Screen name="UserProfile" component={UserProfileScreen as any} />
  </ProfileStackNav.Navigator>
);

export const MainTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textSecondary,
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
      tabBarIconStyle: { marginTop: 4 },
      tabBarStyle: {
        backgroundColor: colors.card,
        borderTopColor: colors.border,
        height: 78,
        paddingTop: 8,
        paddingBottom: 12,
      },
    }}
  >
    <Tab.Screen
      name="HomeTab"
      component={HomeStack}
      options={({ route }) => {
        const routeName = getFocusedRouteNameFromRoute(route) ?? 'Home';
        const hideTabBar = routeName === 'Notifications';
        return {
          title: 'Home',
          tabBarStyle: hideTabBar
            ? { display: 'none' }
            : {
                backgroundColor: colors.card,
                borderTopColor: colors.border,
                height: 78,
                paddingTop: 8,
                paddingBottom: 12,
              },
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={26}
              color={color}
            />
          ),
        };
      }}
    />
    <Tab.Screen
      name="SwapsTab"
      component={SwapsStack}
      options={{
        title: 'Swaps',
        tabBarIcon: ({ focused, color }) => (
          <Ionicons
            name={focused ? 'swap-horizontal' : 'swap-horizontal-outline'}
            size={26}
            color={color}
          />
        ),
      }}
    />
    <Tab.Screen
      name="SearchTab"
      component={SearchStack}
      options={{
        title: 'Discover',
        tabBarIcon: ({ focused, color }) => (
          <Ionicons
            name={focused ? 'search' : 'search-outline'}
            size={26}
            color={color}
          />
        ),
      }}
    />
    <Tab.Screen
      name="WalletTab"
      component={WalletStack}
      options={{
        title: 'Wallet',
        tabBarIcon: ({ focused, color }) => (
          <Ionicons
            name={focused ? 'wallet' : 'wallet-outline'}
            size={26}
            color={color}
          />
        ),
      }}
    />
    <Tab.Screen
      name="ProfileTab"
      component={ProfileStack}
      options={{
        title: 'Profile',
        tabBarIcon: ({ focused, color }) => (
          <Ionicons
            name={focused ? 'person' : 'person-outline'}
            size={26}
            color={color}
          />
        ),
      }}
    />
  </Tab.Navigator>
);
