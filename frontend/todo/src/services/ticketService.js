import api from './api';

const ticketService = {
  async createTicket(payload) {
    const { data } = await api.post('/tickets', payload);
    return data;
  },

  async getTickets(params = {}) {
    const { data } = await api.get('/tickets', { params });
    return data;
  },

  async getTicketStats() {
    const { data } = await api.get('/tickets/stats');
    return data;
  },

  async getTicketById(id) {
    const { data } = await api.get(`/tickets/${id}`);
    return data;
  },

  async updateTicket(id, payload) {
    const { data } = await api.put(`/tickets/${id}`, payload);
    return data;
  },

  async updateTicketStatus(id, status) {
    const { data } = await api.patch(`/tickets/${id}/status`, { status });
    return data;
  },

  async assignTicket(id, assignedAgent) {
    const { data } = await api.patch(`/tickets/${id}/assign`, { assignedAgent });
    return data;
  },

  async deleteTicket(id) {
    const { data } = await api.delete(`/tickets/${id}`);
    return data;
  },
};

export default ticketService;
