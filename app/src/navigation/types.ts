import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Onboarding: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  TaskDetail: { id: string };
  PostTask: undefined;
  UserProfile: { userId: string };
  Notifications: undefined;
};

export type SwapsStackParamList = {
  Swaps: undefined;
  ActiveSwap: { id: string };
  SubmitDeliverable: { id: string };
  UserProfile: { userId: string };
  Review: {
    swap_id: string;
    reviewee_id: string;
    reviewee_name?: string;
    reviewee_avatar?: string | null;
    reviewee_rating?: number;
  };
};

export type WalletStackParamList = {
  Wallet: undefined;
  TopUp: undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  UserProfile: { userId: string };
};

export type SearchStackParamList = {
  Search: undefined;
  UserProfile: { userId: string };
};

export type MainTabsParamList = {
  HomeTab: undefined;
  SwapsTab: undefined;
  SearchTab: undefined;
  WalletTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  MainTabs: undefined;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type HomeStackScreenProps<T extends keyof HomeStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, T>,
  BottomTabScreenProps<MainTabsParamList>
>;

export type SwapsStackScreenProps<T extends keyof SwapsStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<SwapsStackParamList, T>,
  BottomTabScreenProps<MainTabsParamList>
>;

export type WalletStackScreenProps<T extends keyof WalletStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<WalletStackParamList, T>,
  BottomTabScreenProps<MainTabsParamList>
>;

export type ProfileStackScreenProps<T extends keyof ProfileStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<ProfileStackParamList, T>,
  BottomTabScreenProps<MainTabsParamList>
>;

export type SearchStackScreenProps<T extends keyof SearchStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<SearchStackParamList, T>,
  BottomTabScreenProps<MainTabsParamList>
>;

export type RootScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;
