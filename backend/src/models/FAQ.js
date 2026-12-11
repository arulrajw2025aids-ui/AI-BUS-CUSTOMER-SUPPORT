const mongoose = require('mongoose');
const { TICKET_CATEGORIES } = require('./Ticket');

const faqSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, 'FAQ question is required'],
      trim: true,
      maxlength: [500, 'Question cannot exceed 500 characters'],
    },
    answer: {
      type: String,
      required: [true, 'FAQ answer is required'],
      trim: true,
      maxlength: [10000, 'Answer cannot exceed 10000 characters'],
    },
    category: {
      type: String,
      enum: [...TICKET_CATEGORIES, 'General'],
      default: 'Booking Issues',
    },
    vectorId: {
      type: String,
      trim: true,
      default: '',
    },
    chunkIds: {
      type: [String],
      default: [],
    },
    active: {
      type: Boolean,
      default: true,
    },
    sourceDocument: {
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

faqSchema.index({ category: 1, active: 1 });

module.exports = mongoose.model('FAQ', faqSchema);
