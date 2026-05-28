import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'cerebryx_access_token';
const REFRESH_TOKEN_KEY = 'cerebryx_refresh_token';

/**
 * Save both access and refresh tokens to secure storage.
 * @param {string} accessToken 
 * @param {string} refreshToken 
 */
export async function saveTokens(accessToken, refreshToken) {
  try {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  } catch (error) {
    console.error('SecureStore Error saving tokens:', error);
    throw error;
  }
}

/**
 * Retrieve the current access token from secure storage.
 * @returns {Promise<string|null>}
 */
export async function getAccessToken() {
  try {
    return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  } catch (error) {
    console.error('SecureStore Error getting access token:', error);
    return null;
  }
}

/**
 * Retrieve the current refresh token from secure storage.
 * @returns {Promise<string|null>}
 */
export async function getRefreshToken() {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('SecureStore Error getting refresh token:', error);
    return null;
  }
}

/**
 * Clear all authentication tokens from secure storage.
 */
export async function clearTokens() {
  try {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('SecureStore Error clearing tokens:', error);
    throw error;
  }
}

const ONBOARDING_COMPLETE_KEY = 'onboarding_complete';

/**
 * Save the onboarding complete flag.
 */
export async function saveOnboardingComplete() {
  try {
    await SecureStore.setItemAsync(ONBOARDING_COMPLETE_KEY, 'true');
  } catch (error) {
    console.error('SecureStore Error saving onboarding complete flag:', error);
    throw error;
  }
}

/**
 * Check if the onboarding flow has been completed.
 * @returns {Promise<boolean>}
 */
export async function isOnboardingComplete() {
  try {
    const value = await SecureStore.getItemAsync(ONBOARDING_COMPLETE_KEY);
    return value === 'true';
  } catch (error) {
    console.error('SecureStore Error getting onboarding complete flag:', error);
    return false;
  }
}

