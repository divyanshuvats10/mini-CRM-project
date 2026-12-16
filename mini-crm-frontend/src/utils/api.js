import axios from 'axios';

const TOKEN_KEY = 'authToken';

const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://mini-crm-backend-j7uq.onrender.com' : 'http://localhost:5000');

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const removeToken = () => localStorage.removeItem(TOKEN_KEY);

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 45000, // the free Render backend can take ~30s to wake up
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      removeToken();
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

/** A readable message for any API error. */
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. It may be waking up, so try again in a moment.';
  if (error?.code === 'ERR_NETWORK') return "Can't reach the server. Check your connection and try again.";
  return error?.response?.data?.error || fallback;
}

export default api;
