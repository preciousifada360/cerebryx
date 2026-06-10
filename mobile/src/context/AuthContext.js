import React, { createContext, useState, useEffect } from 'react';
import api from '../config/api';
import {
  saveTokens,
  getAccessToken,
  getRefreshToken,
  clearTokens,
  saveOnboardingComplete,
  isOnboardingComplete,
} from '../utils/storage';

export const AuthContext = createContext(null);

/**
 * Authentication Context Provider.
 * Provides user profile, authentication state, login, register, logout,
 * and onboarding management methods app-wide.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [onboardingComplete, setOnboardingCompleteState] = useState(false);

  const isAuthenticated = !!user;

  // Initialize auth state on startup
  useEffect(() => {
    async function initializeAuth() {
      try {
        const [token, onboardingFlag] = await Promise.all([
          getAccessToken(),
          isOnboardingComplete(),
        ]);

        setOnboardingCompleteState(onboardingFlag);

        if (token) {
          try {
            const response = await api.get('/auth/test-protected');
            if (response.data?.success) {
              setUser({ 
                id: response.data.userId,
                email: response.data.email,
              });
            }
          } catch (e) {
            // Token is invalid/expired and silent refresh failed
            await clearTokens();
            setUser(null);
          }
        }
      } catch (error) {
        console.error('Failed to initialize authentication:', error);
      } finally {
        setIsLoading(false);
      }
    }

    initializeAuth();

    // Hook unauthorized logout events from the API client
    api.onUnauthorized = () => {
      setUser(null);
    };
  }, []);

  /**
   * Log in user using email and password.
   */
  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { user: userData, accessToken, refreshToken } = response.data;
      await saveTokens(accessToken, refreshToken);
      setUser(userData);
      return userData;
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to log in';
      throw new Error(message);
    }
  };

  /**
   * Register a new user account.
   */
  const register = async (email, password) => {
    try {
      const response = await api.post('/auth/register', { email, password });
      const { user: userData, accessToken, refreshToken } = response.data;
      await saveTokens(accessToken, refreshToken);
      setUser(userData);
      return userData;
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to register';
      throw new Error(message);
    }
  };

  /**
   * Log out current user and invalidate tokens.
   */
  const logout = async () => {
    try {
      const refreshToken = await getRefreshToken();
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } catch (error) {
      console.warn('Backend session revocation failed/skipped:', error.message);
    } finally {
      await clearTokens();
      setUser(null);
    }
  };

  /**
   * Set onboarding flag in secure store and local context state.
   */
  const completeOnboarding = async () => {
    try {
      await saveOnboardingComplete();
      setOnboardingCompleteState(true);
    } catch (error) {
      console.error('Failed to save onboarding completion state:', error);
      throw error; // Re-throw so callers (SeedBrainScreen) can show error UI
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        onboardingComplete,
        login,
        register,
        logout,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
