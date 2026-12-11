const express = require('express');
const { body } = require('express-validator');
const faqController = require('../controllers/faqController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { TICKET_CATEGORIES } = require('../models/Ticket');

const faqBodyValidator = [
  body('question')
    .trim()
    .notEmpty()
    .withMessage('FAQ question is required')
    .isLength({ min: 5, max: 500 }),
  body('answer')
    .trim()
    .notEmpty()
    .withMessage('FAQ answer is required')
    .isLength({ min: 10, max: 10000 }),
  body('category')
    .optional()
    .isIn([...TICKET_CATEGORIES, 'General'])
    .withMessage('Invalid FAQ category'),
];

const router = express.Router();

router.get('/', faqController.getFaqs);

router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  faqBodyValidator,
  validate,
  faqController.createFaq
);

router.put('/:id', protect, authorizeRoles('admin'), faqController.updateFaq);
router.delete('/:id', protect, authorizeRoles('admin'), faqController.deleteFaq);

module.exports = router;
