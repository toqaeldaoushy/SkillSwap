import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/tasks/HomeScreen';
import { TaskDetailScreen } from '../screens/tasks/TaskDetailScreen';
import { PostTaskScreen } from '../screens/tasks/PostTaskScreen';
import { UserProfileScreen } from '../screens/profile/UserProfileScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';
import type { HomeStackParamList } from './types';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export const HomeStackNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="Home" component={HomeScreen} />
    <Stack.Screen name="TaskDetail" component={TaskDetailScreen} />
    <Stack.Screen name="PostTask" component={PostTaskScreen} />
    <Stack.Screen name="UserProfile" component={UserProfileScreen as any} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
  </Stack.Navigator>
);
