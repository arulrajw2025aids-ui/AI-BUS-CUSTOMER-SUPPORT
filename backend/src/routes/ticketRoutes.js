const express = require('express');
const ticketController = require('../controllers/ticketController');
const messageRoutes = require('./messageRoutes');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createTicketValidator,
  updateTicketValidator,
  updateStatusValidator,
  assignTicketValidator,
} = require('../validators/ticketValidator');

const router = express.Router();

router.use(protect);

router.get('/stats', ticketController.getTicketStats);

router
  .route('/')
  .post(createTicketValidator, validate, ticketController.createTicket)
  .get(ticketController.getTickets);

router
  .route('/:id')
  .get(ticketController.getTicketById)
  .put(updateTicketValidator, validate, ticketController.updateTicket)
  .delete(ticketController.deleteTicket);

router.patch(
  '/:id/status',
  authorizeRoles('agent', 'admin'),
  updateStatusValidator,
  validate,
  ticketController.updateTicketStatus
);

router.patch(
  '/:id/assign',
  authorizeRoles('agent', 'admin'),
  assignTicketValidator,
  validate,
  ticketController.assignTicket
);

router.use('/:id/messages', messageRoutes);

module.exports = router;
