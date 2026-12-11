const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');

/**
 * Get authenticated user's bookings (or all/customer-filtered for agents/admins).
 */
const getBookings = async (user, query = {}) => {
  const filter = {};
  if (user.role === 'customer') {
    filter.customer = user._id;
  } else if (query.customerId) {
    filter.customer = query.customerId;
  }

  if (query.bookingStatus) {
    filter.bookingStatus = query.bookingStatus;
  }

  const bookings = await Booking.find(filter)
    .populate('customer', 'name email phone')
    .sort({ journeyDate: -1 })
    .lean();

  return {
    bookings,
    isDemoNotice: true,
    notice:
      'Showing BusCare AI demo booking records stored in MongoDB (no live bus operator GDS integration).',
  };
};

/**
 * Retrieve a single booking by MongoDB _id or bookingId code (e.g. BUS-2026-1001).
 */
const getBookingById = async (user, idOrCode) => {
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrCode);
  const query = isObjectId ? { _id: idOrCode } : { bookingId: idOrCode };

  const booking = await Booking.findOne(query)
    .populate('customer', 'name email phone')
    .lean();

  if (!booking) {
    throw new ApiError(404, 'Booking record not found');
  }

  if (
    user.role === 'customer' &&
    booking.customer._id.toString() !== user._id.toString()
  ) {
    throw new ApiError(403, 'You are not authorized to view this booking');
  }

  return booking;
};

/**
 * Explicitly generate demo bus booking records for a customer so they can test
 * booking-linked support tickets and AI booking context lookups.
 */
const seedDemoBookingsForCustomer = async (customerId) => {
  const existingCount = await Booking.countDocuments({ customer: customerId });
  if (existingCount > 0) {
    return Booking.find({ customer: customerId }).sort({ journeyDate: -1 }).lean();
  }

  const suffix = customerId.toString().slice(-4).toUpperCase();
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const samples = [
    {
      bookingId: `BUS-2026-${suffix}1`,
      customer: customerId,
      busOperator: 'BlueLine Express Travels',
      source: 'Chennai',
      destination: 'Bengaluru',
      boardingPoint: 'Koyambedu Omni Bus Terminus - Bay 4',
      journeyDate: new Date(now + 3 * dayMs),
      seatNumbers: ['L4', 'L5'],
      totalAmount: 1450,
      bookingStatus: 'Confirmed',
      paymentStatus: 'Paid',
      isDemoData: true,
    },
    {
      bookingId: `BUS-2026-${suffix}2`,
      customer: customerId,
      busOperator: 'Coastal Horizon Sleeper',
      source: 'Coimbatore',
      destination: 'Hyderabad',
      boardingPoint: 'Gandhipuram Central Stand',
      journeyDate: new Date(now - 5 * dayMs),
      seatNumbers: ['U12'],
      totalAmount: 1299,
      bookingStatus: 'Cancelled',
      paymentStatus: 'Refund Initiated',
      isDemoData: true,
    },
    {
      bookingId: `BUS-2026-${suffix}3`,
      customer: customerId,
      busOperator: 'MetroStar AC Volvo',
      source: 'Bengaluru',
      destination: 'Mysuru',
      boardingPoint: 'Majestic Terminal Platform 9',
      journeyDate: new Date(now - 14 * dayMs),
      seatNumbers: ['A2'],
      totalAmount: 550,
      bookingStatus: 'Completed',
      paymentStatus: 'Paid',
      isDemoData: true,
    },
  ];

  await Booking.insertMany(samples);
  return Booking.find({ customer: customerId }).sort({ journeyDate: -1 }).lean();
};

module.exports = {
  getBookings,
  getBookingById,
  seedDemoBookingsForCustomer,
};
