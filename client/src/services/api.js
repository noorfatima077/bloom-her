import axios from 'axios';
import { TOKEN_KEY } from '../utils/constants';
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Attach the login token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;