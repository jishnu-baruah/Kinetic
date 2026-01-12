// API Configuration for backend connection
// Update this with your computer's IP address when running the dev server

// Get the API URL from environment or use default
// For local development, use your computer's IP address
// Example: http://192.168.1.100:3000
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

// Helper function to construct full API URLs
export function getApiUrl(path: string): string {
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  // Remove trailing slash from base URL if present
  const baseUrl = API_BASE_URL.endsWith('/')
    ? API_BASE_URL.slice(0, -1)
    : API_BASE_URL;

  return `${baseUrl}${normalizedPath}`;
}

// Common API endpoints
export const API_ENDPOINTS = {
  DATASET_DOWNLOAD: (sessionId: string) => getApiUrl(`/api/dataset/${sessionId}/download`),
  DATASET_ACCESS: (sessionId: string) => getApiUrl(`/api/access/${sessionId}`),
  MARKETPLACE: getApiUrl('/api/marketplace'),
  SESSIONS: getApiUrl('/api/sessions'),
};
