const asyncHandler = require('../utils/asyncHandler');
const ticketService = require('../services/ticketService');

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Support ticket created successfully',
    ticket,
  });
});

const getTickets = asyncHandler(async (req, res) => {
  const result = await ticketService.getTickets(req.user, req.query);
  res.setHeader('X-Cache', result.cacheHit ? 'HIT' : 'MISS');
  res.status(200).json({
    success: true,
    tickets: result.tickets,
    pagination: result.pagination,
    cacheHit: result.cacheHit,
    cacheStatus: result.cacheHit ? 'Redis Cached' : 'Fresh',
  });
});

const getTicketStats = asyncHandler(async (req, res) => {
  const stats = await ticketService.getTicketStats(req.user);
  res.status(200).json({
    success: true,
    stats,
  });
});

const getTicketById = asyncHandler(async (req, res) => {
  const result = await ticketService.getTicketById(req.user, req.params.id);
  res.setHeader('X-Cache', result.cacheHit ? 'HIT' : 'MISS');
  res.status(200).json({
    success: true,
    ticket: result.ticket,
    cacheHit: result.cacheHit,
    cacheStatus: result.cacheHit ? 'Redis Cached' : 'Fresh',
  });
});

const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicket(req.user, req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Ticket updated successfully',
    ticket,
  });
});

const updateTicketStatus = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicketStatus(
    req.user,
    req.params.id,
    req.body.status
  );
  res.status(200).json({
    success: true,
    message: 'Ticket status updated successfully',
    ticket,
  });
});

const assignTicket = asyncHandler(async (req, res) => {
  const agentId = req.body.assignedAgent !== undefined ? req.body.assignedAgent : req.body.agentId;
  const ticket = await ticketService.assignTicket(req.user, req.params.id, agentId);
  res.status(200).json({
    success: true,
    message: 'Ticket assignment updated successfully',
    ticket,
  });
});

const deleteTicket = asyncHandler(async (req, res) => {
  await ticketService.deleteTicket(req.user, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Ticket deleted successfully',
  });
});

module.exports = {
  createTicket,
  getTickets,
  getTicketStats,
  getTicketById,
  updateTicket,
  updateTicketStatus,
  assignTicket,
  deleteTicket,
};
