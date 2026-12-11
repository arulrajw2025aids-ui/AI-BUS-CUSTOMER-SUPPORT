import api, { TOKEN_KEY } from './api';

const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    if (data.token) {
      localStorage.setItem(TOKEN_KEY, data.token);
    }
    return data;
  },

  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    if (data.token) {
      localStorage.setItem(TOKEN_KEY, data.token);
    }
    return data;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem(TOKEN_KEY);
    }
  },

  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async updateMe(payload) {
    const { data } = await api.put('/auth/me', payload);
    return data;
  },

  async getAgents() {
    const { data } = await api.get('/users/agents');
    return data;
  },

  async getUsers(params = {}) {
    const { data } = await api.get('/users', { params });
    return data;
  },

  async createUser(payload) {
    const { data } = await api.post('/users', payload);
    return data;
  },

  async updateUser(id, payload) {
    const { data } = await api.patch(`/users/${id}`, payload);
    return data;
  },
};

export default authService;
