import api from './api';

const aiService = {
  async askQuestion({ question, bookingId, history }) {
    const { data } = await api.post('/ai/ask', {
      question,
      bookingId: bookingId || undefined,
      history,
    });
    return data;
  },

  async suggestReply(ticketId) {
    const { data } = await api.post(`/ai/suggest-reply/${ticketId}`);
    return data;
  },

  async getAIStatus() {
    const { data } = await api.get('/ai/status');
    return data;
  },

  async getCacheStatus() {
    const { data } = await api.get('/cache/status');
    return data;
  },

  async clearCache(scope = 'all') {
    const { data } = await api.post('/cache/clear', { scope });
    return data;
  },

  async ingestFaq(payload) {
    const { data } = await api.post('/ai/ingest-faq', payload);
    return data;
  },

  async ingestFaqFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post('/ai/ingest-faq', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async getFaqs(params = {}) {
    const { data } = await api.get('/faqs', { params });
    return data;
  },

  async createFaq(payload) {
    const { data } = await api.post('/faqs', payload);
    return data;
  },

  async updateFaq(id, payload) {
    const { data } = await api.put(`/faqs/${id}`, payload);
    return data;
  },

  async deleteFaq(id) {
    const { data } = await api.delete(`/faqs/${id}`);
    return data;
  },
};

export default aiService;
