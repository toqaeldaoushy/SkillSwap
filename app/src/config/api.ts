import axios from 'axios';
import Constants from 'expo-constants';
import { useAuthStore } from '../store/authStore';

const getApiUrl = () => {
  const expoHost = Constants.expoConfig?.hostUri;
  if (expoHost) {
    const ip = expoHost.split(':')[0];
    return `http://${ip}:3000`;
  }
  return process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
};

export const api = axios.create({
  baseURL: getApiUrl(),
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401) {
      await useAuthStore.getState().clearAuth();
    }
    return Promise.reject(error);
  }
);
