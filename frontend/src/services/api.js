// When deployed, set VITE_API_URL to your backend URL (e.g. https://your-app.railway.app)
const API_BASE = import.meta.env.VITE_API_URL || '';
const BASE = API_BASE ? `${API_BASE.replace(/\/$/, '')}/api` : '/api';

export function getToken() {
  return localStorage.getItem('token');
}

export const api = {
  async request(method, path, data = null, opts = {}) {
    const url = path.startsWith('http') ? path : `${BASE}${path}`;
    const headers = { 'Content-Type': 'application/json', ...opts.headers };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const config = { method, headers, credentials: 'include', ...opts };
    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) config.body = JSON.stringify(data);
    const res = await fetch(url, config);
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (_) {}
    if (!res.ok) throw new Error(body?.message || res.statusText || 'Request failed');
    return { data: body, status: res.status };
  },
  get(path, opts) {
    return this.request('GET', path, null, opts).then(r => r);
  },
  post(path, data, opts) {
    return this.request('POST', path, data, opts).then(r => r);
  },
  put(path, data, opts) {
    return this.request('PUT', path, data, opts).then(r => r);
  },
  patch(path, data, opts) {
    return this.request('PATCH', path, data, opts).then(r => r);
  },
};

// Axios-style for components that expect .data
const proxy = {};
['get', 'post', 'put', 'patch', 'delete'].forEach(method => {
  proxy[method] = function(path, data) {
    const m = method === 'delete' ? 'DELETE' : method.toUpperCase();
    return api.request(m, path, data).then(r => r);
  };
});
export default api;
