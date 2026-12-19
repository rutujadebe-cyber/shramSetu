import axios from 'axios';

const TOKEN_KEY = 'shramsetu_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Normalise every failure into an Error with a readable message plus any
// field errors from the API, so pages can show them without digging.
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const data = err.response?.data;
    const error = new Error(data?.message || (err.response ? 'Request failed' : 'Cannot reach the server'));
    error.status = err.response?.status;
    error.fields = Object.fromEntries((data?.details || []).map((d) => [d.field, d.message]));
    if (error.status === 401) window.dispatchEvent(new Event('auth:expired'));
    return Promise.reject(error);
  }
);

export default api;
