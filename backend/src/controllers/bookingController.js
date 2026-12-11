const asyncHandler = require('../utils/asyncHandler');
const bookingService = require('../services/bookingService');

const getBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.getBookings(req.user, req.query);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingById(req.user, req.params.id);
  res.status(200).json({
    success: true,
    booking,
    isDemoNotice: Boolean(booking.isDemoData),
  });
});

const loadDemoBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.seedDemoBookingsForCustomer(req.user._id);
  res.status(201).json({
    success: true,
    message: 'Demo bus bookings loaded for your account',
    bookings,
    isDemoNotice: true,
  });
});

module.exports = {
  getBookings,
  getBookingById,
  loadDemoBookings,
};
