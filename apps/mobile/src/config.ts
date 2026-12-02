/**
 * Runtime configuration. EXPO_PUBLIC_* values are inlined at build time,
 * so they must never hold secrets.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/v1';
