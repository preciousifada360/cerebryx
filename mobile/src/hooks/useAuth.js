import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

/**
 * Custom hook to consume the central authentication context.
 * Exposes: user, isAuthenticated, isLoading, onboardingComplete, login, register, logout, completeOnboarding.
 */
export default function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
