const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const TOKEN_KEY = 'reviewdesk_access_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && typeof options.body !== 'string') {
    headers.set('Content-Type', 'application/json');
    options.body = JSON.stringify(options.body);
  }
  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const error = new Error(data?.message || data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
const query = (params) => { const p = new URLSearchParams(); Object.entries(params).forEach(([k,v]) => { if (v !== '' && v !== null && v !== undefined) p.set(k, v); }); return p.toString(); };

export const api = {
  login: (body) => request('/api/auth/login', { method:'POST', body }),
  register: (body) => request('/api/auth/register', { method:'POST', body }),
  forgotPassword: (body) => request('/api/auth/forgot-password', { method:'POST', body }),
  resetPassword: (body) => request('/api/auth/reset-password', { method:'POST', body }),
  logout: () => request('/api/auth/logout', { method:'POST' }),
  profile: () => request('/api/users/me'),
  updateProfile: (body) => request('/api/users/me', { method:'PUT', body }),
  history: (params = {}) => request(`/api/reviews?${query(params)}`),
  details: (id) => request(`/api/reviews/${id}`),
  status: (id) => request(`/api/reviews/${id}/status`),
  deleteReview: (id) => request(`/api/reviews/${id}`, { method:'DELETE' }),
  submitGithub: (body) => request('/api/reviews/github', { method:'POST', body }),
  submitPasted: (body) => request('/api/reviews', { method:'POST', body }),
  submitFiles: (files, title) => { const form = new FormData(); [...files].forEach(f => form.append('files', f)); return request(`/api/reviews${title ? `?title=${encodeURIComponent(title)}` : ''}`, { method:'POST', body:form }); },
  submitZip: (file, title) => { const form = new FormData(); form.append('file', file); return request(`/api/reviews/zip${title ? `?title=${encodeURIComponent(title)}` : ''}`, { method:'POST', body:form }); },
  exportReport: async (id, format) => {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/api/reviews/${id}/export?format=${format}`, { headers: token ? { Authorization:`Bearer ${token}` } : {} });
    if (!response.ok) { let message = `Export failed (${response.status})`; try { const d=await response.json(); message=d.message || message; } catch {} throw new Error(message); }
    return response.blob();
  }
};
