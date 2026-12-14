// Backend API base URL (including the /api prefix). Configure with
// REACT_APP_API_URL at build time; falls back to the local dev server.
export const baseUrl = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
