// Fallback for local development. A tunnel URL goes stale, so set
// EXPO_PUBLIC_API_URL in .env to your machine's LAN address instead
// (see .env.example). Phones and emulators can't reach "localhost".
const DEV_API_BASE_URL = 'http://localhost:5176/api';

// EXPO_PUBLIC_* vars are baked in at Expo start time.
// If you change .env or this value, restart Expo with cache clear: npx expo start -c
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() || DEV_API_BASE_URL;
