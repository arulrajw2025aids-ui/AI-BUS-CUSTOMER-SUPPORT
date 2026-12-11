import api from './api';

const messageService = {
  async getMessages(ticketId) {
    const { data } = await api.get(`/tickets/${ticketId}/messages`);
    return data;
  },

  async sendMessage(ticketId, payload) {
    const { data } = await api.post(`/tickets/${ticketId}/messages`, payload);
    return data;
  },
};

export default messageService;
