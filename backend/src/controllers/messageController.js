const asyncHandler = require('../utils/asyncHandler');
const ticketService = require('../services/ticketService');

const addMessage = asyncHandler(async (req, res) => {
  const created = await ticketService.addMessage(req.user, req.params.id, {
    message: req.body.message,
    isAISuggested: req.body.isAISuggested,
  });

  res.status(201).json({
    success: true,
    message: 'Reply sent successfully',
    data: created,
  });
});

const getMessages = asyncHandler(async (req, res) => {
  const messages = await ticketService.getMessages(req.user, req.params.id);
  res.status(200).json({
    success: true,
    messages,
  });
});

module.exports = {
  addMessage,
  getMessages,
};
