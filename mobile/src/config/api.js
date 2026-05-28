import axios from 'axios';
import { Platform } from 'react-native';
import { getAccessToken, getRefreshToken, saveTokens, clearTokens } from '../utils/storage';

const getBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  if (__DEV__) {
    return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
  }
  return 'https://cerebryx-backend.onrender.com';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach access token
api.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle expired tokens silently
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Step 1 — Detect network failure:
    if (!error.response && (error.message === 'Network Error' || error.code === 'ECONNABORTED')) {
      throw { type: 'network', message: 'No internet connection. Check your connection and try again.' };
    }

    // Step 2 — Detect Render cold start (503 Service Unavailable):
    if (error.response?.status === 503) {
      throw { type: 'server_unavailable', message: 'Cerebryx is starting up. Please wait 30 seconds and try again.' };
    }

    const originalRequest = error.config;

    // Check if error is 401 and code is TOKEN_EXPIRED, and request hasn't been retried
    if (
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // Call the refresh endpoint directly using a clean axios instance to avoid loops
        const refreshResponse = await axios.post(`${getBaseUrl()}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = refreshResponse.data;

        // Save rotated tokens
        await saveTokens(newAccessToken, newRefreshToken);

        // Update Authorization header for original request
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        // Retry the original request
        return api(originalRequest);
      } catch (refreshError) {
        // If refresh fails, clear tokens and force re-login
        await clearTokens();
        if (typeof api.onUnauthorized === 'function') {
          api.onUnauthorized();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
