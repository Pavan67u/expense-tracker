import { Platform } from 'react-native';
import Constants from 'expo-constants';

const API_PORT = '5001';
const API_PATH = '/api';

// Placeholder for Clerk getToken function - will be set from app initialization
let getTokenFn = null;

export function setClerkTokenFn(fn) {
  getTokenFn = fn;
}

function normalizeApiUrl(rawUrl) {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Accept full API URLs and append /api when only host:port is provided.
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.endsWith(API_PATH) ? trimmed : `${trimmed}${API_PATH}`;
  }

  return `http://${trimmed}${API_PATH}`;
}

function getExpoHostApiUrl() {
  const hostUri =
    Constants?.expoConfig?.hostUri ||
    Constants?.manifest2?.extra?.expoClient?.hostUri ||
    Constants?.manifest?.debuggerHost;

  if (!hostUri) return '';

  const host = String(hostUri).split(':')[0];
  if (!host) return '';

  return `http://${host}:${API_PORT}${API_PATH}`;
}

function getDefaultApiUrl() {
  // Android emulators cannot resolve localhost to host machine.
  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${API_PORT}${API_PATH}`;
  }

  return `http://localhost:${API_PORT}${API_PATH}`;
}

const envApiUrl = normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);

// Resolution order:
// 1) EXPO_PUBLIC_API_URL (recommended for physical devices and CI)
// 2) Expo dev host URI when available (Expo Go/dev builds)
// 3) Platform-safe fallback (10.0.2.2 for Android emulator, localhost for iOS)
export const API_URL = envApiUrl || getExpoHostApiUrl() || getDefaultApiUrl();

/**
 * Authenticated fetch wrapper that adds Clerk token to Authorization header
 * @param {string} url - The endpoint URL
 * @param {object} options - Fetch options
 * @returns {Promise<Response>}
 */
export async function authenticatedFetch(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Add Clerk authorization token if available
  if (getTokenFn) {
    try {
      const token = await getTokenFn();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('Failed to get Clerk token:', err.message);
    }
  }

  return fetch(url, {
    ...options,
    headers,
  });
}
