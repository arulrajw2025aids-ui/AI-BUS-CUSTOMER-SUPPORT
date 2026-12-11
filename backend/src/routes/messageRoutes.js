const express = require('express');
const messageController = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createMessageValidator } = require('../validators/ticketValidator');

const router = express.Router({ mergeParams: true });

router.use(protect);

router
  .route('/')
  .post(createMessageValidator, validate, messageController.addMessage)
  .get(messageController.getMessages);

module.exports = router;
