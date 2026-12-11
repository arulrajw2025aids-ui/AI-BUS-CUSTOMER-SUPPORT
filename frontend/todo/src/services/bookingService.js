import api from './api';

const bookingService = {
  async getBookings(params = {}) {
    const { data } = await api.get('/bookings', { params });
    return data;
  },

  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },

  async loadDemoBookings() {
    const { data } = await api.post('/bookings/demo');
    return data;
  },
};

export default bookingService;
