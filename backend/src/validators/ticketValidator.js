const { body } = require('express-validator');
const {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} = require('../models/Ticket');

const createTicketValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 4, max: 200 })
    .withMessage('Title must be between 4 and 200 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(TICKET_CATEGORIES)
    .withMessage('Invalid bus support category'),
  body('priority')
    .optional()
    .isIn(TICKET_PRIORITIES)
    .withMessage(`Priority must be one of: ${TICKET_PRIORITIES.join(', ')}`),
  body('bookingId')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Booking ID cannot exceed 50 characters'),
];

const updateTicketValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 4, max: 200 })
    .withMessage('Title must be between 4 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters'),
  body('category')
    .optional()
    .isIn(TICKET_CATEGORIES)
    .withMessage('Invalid bus support category'),
  body('priority')
    .optional()
    .isIn(TICKET_PRIORITIES)
    .withMessage(`Priority must be one of: ${TICKET_PRIORITIES.join(', ')}`),
  body('status')
    .optional()
    .isIn(TICKET_STATUSES)
    .withMessage(`Status must be one of: ${TICKET_STATUSES.join(', ')}`),
  body('bookingId')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Booking ID cannot exceed 50 characters'),
];

const updateStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(TICKET_STATUSES)
    .withMessage(`Status must be one of: ${TICKET_STATUSES.join(', ')}`),
];

const assignTicketValidator = [
  body('assignedAgent')
    .optional({ nullable: true })
    .isMongoId()
    .withMessage('assignedAgent must be a valid user ID'),
  body('agentId')
    .optional({ nullable: true })
    .isMongoId()
    .withMessage('agentId must be a valid user ID'),
];

const createMessageValidator = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message text is required')
    .isLength({ min: 1, max: 5000 })
    .withMessage('Message must be between 1 and 5000 characters'),
  body('isAISuggested')
    .optional()
    .isBoolean()
    .withMessage('isAISuggested must be a boolean'),
];

module.exports = {
  createTicketValidator,
  updateTicketValidator,
  updateStatusValidator,
  assignTicketValidator,
  createMessageValidator,
};
