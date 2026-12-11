const mongoose = require('mongoose');
const crypto = require('crypto');

const TICKET_CATEGORIES = [
  'Booking Issues',
  'Payment Issues',
  'Ticket Cancellation',
  'Refund Status',
  'Bus Delays',
  'Boarding Point Issues',
  'Seat Selection',
  'Rescheduling',
  'Passenger Details',
  'Luggage Issues',
  'Operator Complaints',
  'Other Issues',
];

const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Ticket title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Ticket description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      enum: TICKET_CATEGORIES,
      required: [true, 'Support category is required'],
      default: 'Other Issues',
    },
    priority: {
      type: String,
      enum: TICKET_PRIORITIES,
      default: 'Medium',
    },
    status: {
      type: String,
      enum: TICKET_STATUSES,
      default: 'Open',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer reference is required'],
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    bookingId: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

ticketSchema.index({ customer: 1, createdAt: -1 });
ticketSchema.index({ assignedAgent: 1, status: 1 });
ticketSchema.index({ status: 1, priority: 1 });
ticketSchema.index({ category: 1 });
ticketSchema.index({ title: 'text', ticketNumber: 'text' });

ticketSchema.pre('validate', function generateTicketNumber(next) {
  if (!this.ticketNumber) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const dateCode = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    this.ticketNumber = `BC-${dateCode}-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Ticket', ticketSchema);
module.exports.TICKET_CATEGORIES = TICKET_CATEGORIES;
module.exports.TICKET_PRIORITIES = TICKET_PRIORITIES;
module.exports.TICKET_STATUSES = TICKET_STATUSES;
