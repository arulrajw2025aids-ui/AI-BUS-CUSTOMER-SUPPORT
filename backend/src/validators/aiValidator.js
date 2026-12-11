const { body } = require('express-validator');
const { TICKET_CATEGORIES } = require('../models/Ticket');

const askAIValidator = [
  body('question')
    .trim()
    .notEmpty()
    .withMessage('Question is required')
    .isLength({ min: 3, max: 1000 })
    .withMessage('Question must be between 3 and 1000 characters'),
  body('userId')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('userId cannot exceed 64 characters'),
  body('bookingId')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Booking ID cannot exceed 50 characters'),
  body('history')
    .optional()
    .isArray({ max: 10 })
    .withMessage('History must be an array of at most 10 turns'),
];

const ingestFaqValidator = [
  body('question')
    .optional()
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Question must be between 5 and 500 characters'),
  body('answer')
    .optional()
    .trim()
    .isLength({ min: 10, max: 10000 })
    .withMessage('Answer must be between 10 and 10000 characters'),
  body('category')
    .optional()
    .isIn([...TICKET_CATEGORIES, 'General'])
    .withMessage('Invalid FAQ category'),
  body('faqs')
    .optional()
    .isArray({ min: 1, max: 100 })
    .withMessage('faqs must be a non-empty array'),
];

module.exports = {
  askAIValidator,
  ingestFaqValidator,
};
