const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} = Ticket;
const Message = require('../models/Message');
const User = require('../models/User');
const cacheService = require('./cacheService');
const ApiError = require('../utils/ApiError');

const buildListCacheKey = (user, query) => {
  const normalized = Object.keys(query || {})
    .sort((a, b) => a.localeCompare(b))
    .reduce((acc, k) => {
      if (query[k] !== undefined && query[k] !== '') {
        acc[k] = String(query[k]);
      }
      return acc;
    }, {});
  return `tickets:list:${user.role}:${user._id.toString()}:${JSON.stringify(normalized)}`;
};

const getDetailCacheKey = (ticketId) => `tickets:detail:${ticketId}`;

const invalidateTicketCaches = async (ticketId) => {
  if (ticketId) {
    await cacheService.del(getDetailCacheKey(ticketId));
  }
  await cacheService.invalidatePattern('tickets:list:*');
  await cacheService.invalidatePattern('tickets:stats:*');
};

const assertTicketReadAccess = (user, ticket) => {
  const customerId = ticket.customer?._id
    ? ticket.customer._id.toString()
    : ticket.customer.toString();

  if (user.role === 'customer' && customerId !== user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to access this ticket');
  }

  if (user.role === 'agent') {
    const assignedId = ticket.assignedAgent?._id
      ? ticket.assignedAgent._id.toString()
      : ticket.assignedAgent?.toString();

    if (assignedId && assignedId !== user._id.toString()) {
      throw new ApiError(403, 'This ticket is assigned to another support agent');
    }
  }
};

const assertAgentWriteAccess = (user, ticket) => {
  if (user.role === 'admin') {
    return;
  }
  if (user.role === 'agent') {
    const assignedId = ticket.assignedAgent?._id
      ? ticket.assignedAgent._id.toString()
      : ticket.assignedAgent?.toString();

    if (assignedId && assignedId !== user._id.toString()) {
      throw new ApiError(403, 'You can only modify unassigned tickets or tickets assigned to you');
    }
    return;
  }
  throw new ApiError(403, 'Only support agents or administrators can perform this operation');
};

/**
 * Create a new bus support ticket for the authenticated customer.
 */
const createTicket = async (user, { title, description, category, priority, bookingId }) => {
  const ticket = await Ticket.create({
    title,
    description,
    category,
    priority: priority || 'Medium',
    customer: user._id,
    bookingId: bookingId || '',
    status: 'Open',
  });

  await invalidateTicketCaches(ticket._id.toString());

  return Ticket.findById(ticket._id)
    .populate('customer', 'name email phone role')
    .populate('assignedAgent', 'name email role');
};

/**
 * Retrieve paginated and filtered tickets using Redis cache-aside strategy.
 */
const getTickets = async (user, query = {}) => {
  const cacheKey = buildListCacheKey(user, query);

  const { data, cacheHit } = await cacheService.getOrSet(cacheKey, async () => {
    const filter = {};

    if (user.role === 'customer') {
      filter.customer = user._id;
    } else if (user.role === 'agent') {
      if (query.assignedToMe === 'true') {
        filter.assignedAgent = user._id;
      } else if (query.unassigned === 'true') {
        filter.assignedAgent = null;
      } else {
        // Agents see tickets assigned to them or unassigned queue
        filter.$or = [{ assignedAgent: user._id }, { assignedAgent: null }];
      }
    } else if (user.role === 'admin' && typeof query.assignedAgent === 'string' && query.assignedAgent) {
      if (query.assignedAgent === 'unassigned') {
        filter.assignedAgent = null;
      } else if (mongoose.Types.ObjectId.isValid(query.assignedAgent)) {
        filter.assignedAgent = new mongoose.Types.ObjectId(query.assignedAgent);
      }
    }

    if (typeof query.category === 'string') {
      const matchedCategory = TICKET_CATEGORIES.find((c) => c === query.category);
      if (matchedCategory) filter.category = matchedCategory;
    }
    if (typeof query.status === 'string') {
      const matchedStatus = TICKET_STATUSES.find((s) => s === query.status);
      if (matchedStatus) filter.status = matchedStatus;
    }
    if (typeof query.priority === 'string') {
      const matchedPriority = TICKET_PRIORITIES.find((p) => p === query.priority);
      if (matchedPriority) filter.priority = matchedPriority;
    }

    const searchTerm =
      typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';

    if (typeof query.dateFrom === 'string' || typeof query.dateTo === 'string') {
      const dateRange = {};
      if (typeof query.dateFrom === 'string' && query.dateFrom) {
        const startMs = Date.parse(query.dateFrom);
        if (!Number.isNaN(startMs)) {
          dateRange.$gte = new Date(startMs);
        }
      }
      if (typeof query.dateTo === 'string' && query.dateTo) {
        const endMs = Date.parse(query.dateTo);
        if (!Number.isNaN(endMs)) {
          const endDate = new Date(endMs);
          endDate.setHours(23, 59, 59, 999);
          dateRange.$lte = endDate;
        }
      }
      if (Object.keys(dateRange).length > 0) {
        filter.createdAt = dateRange;
      }
    }

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    if (searchTerm) {
      const allMatched = await Ticket.find(filter)
        .populate('customer', 'name email phone role')
        .populate('assignedAgent', 'name email role')
        .sort({ createdAt: -1 })
        .lean();

      const filteredTickets = allMatched.filter((t) =>
        `${t.ticketNumber || ''} ${t.title || ''} ${t.bookingId || ''}`
          .toLowerCase()
          .includes(searchTerm)
      );

      const total = filteredTickets.length;
      return {
        tickets: filteredTickets.slice(skip, skip + limit),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      };
    }

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate('customer', 'name email phone role')
        .populate('assignedAgent', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Ticket.countDocuments(filter),
    ]);

    return {
      tickets,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    };
  });

  return { ...data, cacheHit };
};

/**
 * Retrieve a single ticket by ID (with Redis cache-aside and strict ownership check).
 */
const getTicketById = async (user, ticketId) => {
  const cacheKey = getDetailCacheKey(ticketId);

  const { data: ticket, cacheHit } = await cacheService.getOrSet(cacheKey, async () => {
    const found = await Ticket.findById(ticketId)
      .populate('customer', 'name email phone role')
      .populate('assignedAgent', 'name email role')
      .lean();

    if (!found) {
      throw new ApiError(404, 'Support ticket not found');
    }
    return found;
  });

  assertTicketReadAccess(user, ticket);
  return { ticket, cacheHit };
};

/**
 * Update ticket details (customer can edit own Open ticket content; agent/admin can update priority/status).
 */
const updateTicket = async (user, ticketId, payload) => {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Support ticket not found');
  }

  if (user.role === 'customer') {
    if (ticket.customer.toString() !== user._id.toString()) {
      throw new ApiError(403, 'You can only update your own tickets');
    }
    if (ticket.status !== 'Open') {
      throw new ApiError(400, 'Only open tickets can be edited by customers');
    }
    const allowedCustomerFields = ['title', 'description', 'category', 'bookingId'];
    for (const key of allowedCustomerFields) {
      if (payload[key] !== undefined) {
        ticket[key] = payload[key];
      }
    }
  } else {
    assertAgentWriteAccess(user, ticket);
    const allowedStaffFields = [
      'title',
      'description',
      'category',
      'priority',
      'status',
      'bookingId',
    ];
    for (const key of allowedStaffFields) {
      if (payload[key] !== undefined) {
        ticket[key] = payload[key];
      }
    }
  }

  await ticket.save();
  await invalidateTicketCaches(ticketId);

  return Ticket.findById(ticketId)
    .populate('customer', 'name email phone role')
    .populate('assignedAgent', 'name email role');
};

/**
 * Update ticket status (agent/admin only).
 */
const updateTicketStatus = async (user, ticketId, status) => {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Support ticket not found');
  }

  assertAgentWriteAccess(user, ticket);
  ticket.status = status;
  if (user.role === 'agent' && !ticket.assignedAgent) {
    ticket.assignedAgent = user._id;
  }

  await ticket.save();
  await invalidateTicketCaches(ticketId);

  return Ticket.findById(ticketId)
    .populate('customer', 'name email phone role')
    .populate('assignedAgent', 'name email role');
};

/**
 * Assign a ticket to a support agent.
 * Admins can assign to any agent; agents can only self-assign unassigned tickets.
 */
const assignTicket = async (user, ticketId, agentId) => {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Support ticket not found');
  }

  if (user.role === 'agent') {
    if (!agentId || agentId !== user._id.toString()) {
      throw new ApiError(403, 'Support agents can only assign unassigned tickets to themselves');
    }
    if (ticket.assignedAgent && ticket.assignedAgent.toString() !== user._id.toString()) {
      throw new ApiError(403, 'Ticket is already assigned to another agent');
    }
    ticket.assignedAgent = user._id;
    if (ticket.status === 'Open') {
      ticket.status = 'In Progress';
    }
  } else if (user.role === 'admin') {
    if (agentId) {
      const targetAgent = await User.findById(agentId);
      if (!targetAgent || !['agent', 'admin'].includes(targetAgent.role)) {
        throw new ApiError(400, 'Target assignee must be a valid support agent or admin');
      }
      ticket.assignedAgent = targetAgent._id;
      if (ticket.status === 'Open') {
        ticket.status = 'In Progress';
      }
    } else {
      ticket.assignedAgent = null;
    }
  } else {
    throw new ApiError(403, 'Only agents or administrators can assign tickets');
  }

  await ticket.save();
  await invalidateTicketCaches(ticketId);

  return Ticket.findById(ticketId)
    .populate('customer', 'name email phone role')
    .populate('assignedAgent', 'name email role');
};

/**
 * Delete a ticket (admin only, or customer for their own Open ticket).
 */
const deleteTicket = async (user, ticketId) => {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Support ticket not found');
  }

  if (user.role === 'agent') {
    throw new ApiError(403, 'Support agents are not authorized to delete tickets');
  }

  if (user.role === 'customer') {
    if (ticket.customer.toString() !== user._id.toString()) {
      throw new ApiError(403, 'You can only delete your own tickets');
    }
    if (ticket.status !== 'Open') {
      throw new ApiError(400, 'Only open tickets can be deleted');
    }
  }

  await Message.deleteMany({ ticketId: ticket._id });
  await Ticket.findByIdAndDelete(ticketId);
  await invalidateTicketCaches(ticketId);
};

/**
 * Add a message to a ticket's conversation history.
 */
const addMessage = async (user, ticketId, { message, isAISuggested = false }) => {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Support ticket not found');
  }

  assertTicketReadAccess(user, ticket);

  const created = await Message.create({
    ticketId: ticket._id,
    sender: user._id,
    senderRole: user.role,
    message,
    isAISuggested: Boolean(isAISuggested),
  });

  if (user.role === 'agent' && !ticket.assignedAgent) {
    ticket.assignedAgent = user._id;
  }
  if (['agent', 'admin'].includes(user.role) && ticket.status === 'Open') {
    ticket.status = 'In Progress';
  }
  ticket.updatedAt = new Date();
  await ticket.save();
  await invalidateTicketCaches(ticketId);

  return Message.findById(created._id).populate('sender', 'name email role');
};

/**
 * Retrieve all messages for a ticket.
 */
const getMessages = async (user, ticketId) => {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Support ticket not found');
  }

  assertTicketReadAccess(user, ticket);

  return Message.find({ ticketId: ticket._id })
    .populate('sender', 'name email role')
    .sort({ createdAt: 1 });
};

/**
 * Get dashboard analytics and summary counts scoped by user role.
 */
const getTicketStats = async (user) => {
  const cacheKey = `tickets:stats:${user.role}:${user._id.toString()}`;
  const { data } = await cacheService.getOrSet(cacheKey, async () => {
    const matchStage = {};
    if (user.role === 'customer') {
      matchStage.customer = user._id;
    } else if (user.role === 'agent') {
      matchStage.$or = [{ assignedAgent: user._id }, { assignedAgent: null }];
    }

    const [byStatus, byPriority, byCategory, total] = await Promise.all([
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Ticket.countDocuments(matchStage),
    ]);

    const statusMap = { Open: 0, 'In Progress': 0, Resolved: 0, Closed: 0 };
    byStatus.forEach((item) => {
      statusMap[item._id] = item.count;
    });

    const priorityMap = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    byPriority.forEach((item) => {
      priorityMap[item._id] = item.count;
    });

    let userCounts = null;
    if (user.role === 'admin') {
      const [customers, agents, admins] = await Promise.all([
        User.countDocuments({ role: 'customer' }),
        User.countDocuments({ role: 'agent' }),
        User.countDocuments({ role: 'admin' }),
      ]);
      userCounts = { customers, agents, admins };
    }

    return {
      total,
      statusCounts: statusMap,
      priorityCounts: priorityMap,
      categoryBreakdown: byCategory.map((c) => ({ category: c._id, count: c.count })),
      userCounts,
    };
  }, 120);

  return data;
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  updateTicketStatus,
  assignTicket,
  deleteTicket,
  addMessage,
  getMessages,
  getTicketStats,
  invalidateTicketCaches,
};
