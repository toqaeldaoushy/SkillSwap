import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import type { AuthUser, Profile } from '../types/auth.types';
import { supabase } from '../config/supabase';

const ACCESS_TOKEN_KEY = 'skillswap.access_token';
const REFRESH_TOKEN_KEY = 'skillswap.refresh_token';

type AuthState = {
  user: AuthUser | null;
  profile: Profile | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  initAuth: () => Promise<void>;
  setAuth: (
    user: AuthUser,
    profile: Profile | null,
    accessToken: string,
    refreshToken: string
  ) => Promise<void>;
  setProfile: (profile: Profile) => void;
  clearAuth: () => Promise<void>;
};

const applySupabaseSession = async (
  accessToken: string,
  refreshToken: string
): Promise<{ id: string; email: string } | null> => {
  try {
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) {
      console.warn('[authStore] setSession failed:', error.message);
      return null;
    }
    if (data.user) {
      return { id: data.user.id, email: data.user.email ?? '' };
    }
    return null;
  } catch (err) {
    console.warn('[authStore] setSession threw:', err);
    return null;
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isHydrating: true,

  initAuth: async () => {
    try {
      const accessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
      const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);

      if (accessToken && refreshToken) {
        const restoredUser = await applySupabaseSession(accessToken, refreshToken);
        set({
          accessToken,
          refreshToken,
          user: restoredUser,
          isAuthenticated: true,
          isHydrating: false,
        });
      } else {
        set({
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isHydrating: false,
        });
      }
    } catch (err) {
      console.warn('[authStore] initAuth failed', err);
      set({ isHydrating: false });
    }
  },

  setAuth: async (user, profile, accessToken, refreshToken) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
    await applySupabaseSession(accessToken, refreshToken);

    set({
      user,
      profile,
      accessToken,
      refreshToken,
      isAuthenticated: true,
    });
  },

  setProfile: (profile) => set({ profile }),

  clearAuth: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('[authStore] supabase signOut failed', err);
    }

    set({
      user: null,
      profile: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },
}));
