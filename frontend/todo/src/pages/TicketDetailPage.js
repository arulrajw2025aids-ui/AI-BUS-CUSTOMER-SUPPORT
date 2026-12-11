import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Bus,
  CalendarDays,
  Clock3,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import ticketService from '../services/ticketService';
import messageService from '../services/messageService';
import bookingService from '../services/bookingService';
import aiService from '../services/aiService';
import authService from '../services/authService';
import useAuth from '../hooks/useAuth';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { extractErrorMessage } from '../services/api';
import { TICKET_PRIORITIES, TICKET_STATUSES, getDashboardPathByRole } from '../utils/constants';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatDate';

const TicketDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, addToast } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [booking, setBooking] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [replyText, setReplyText] = useState('');
  const [isAISuggested, setIsAISuggested] = useState(false);
  const [aiSources, setAiSources] = useState([]);
  const [sendingReply, setSendingReply] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [updatingMeta, setUpdatingMeta] = useState(false);

  const isStaff = ['agent', 'admin'].includes(user?.role);

  const loadTicketData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ticketRes, msgRes] = await Promise.all([
        ticketService.getTicketById(id),
        messageService.getMessages(id),
      ]);

      const loadedTicket = ticketRes.ticket;
      setTicket(loadedTicket);
      setMessages(msgRes.messages || []);

      if (loadedTicket?.bookingId) {
        bookingService
          .getBookingById(loadedTicket.bookingId)
          .then((bRes) => setBooking(bRes.booking))
          .catch(() => setBooking(null));
      }

      if (user?.role === 'admin') {
        authService
          .getAgents()
          .then((aRes) => setAgents(aRes.agents || []))
          .catch(() => {});
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load this ticket.'));
    } finally {
      setLoading(false);
    }
  }, [id, user?.role]);

  useEffect(() => {
    loadTicketData();
  }, [loadTicketData]);

  const handleSendReply = async (event) => {
    event.preventDefault();
    if (!replyText.trim()) return;

    setSendingReply(true);
    try {
      const res = await messageService.sendMessage(id, {
        message: replyText.trim(),
        isAISuggested,
      });
      setMessages((prev) => [...prev, res.data]);
      setReplyText('');
      setIsAISuggested(false);
      setAiSources([]);
      addToast('Reply sent successfully.', 'success');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to send reply.'), 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleSuggestAIReply = async () => {
    setGeneratingAI(true);
    try {
      const res = await aiService.suggestReply(id);
      setReplyText(res.suggestedReply || '');
      setIsAISuggested(true);
      setAiSources(res.sources || []);
      addToast('AI reply draft generated. Review before sending.', 'info');
    } catch (err) {
      addToast(extractErrorMessage(err, 'AI reply suggestion is temporarily unavailable.'), 'error');
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    setUpdatingMeta(true);
    try {
      const res = await ticketService.updateTicketStatus(id, nextStatus);
      setTicket(res.ticket);
      addToast(`Ticket marked as ${nextStatus}.`, 'success');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to update status.'), 'error');
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handlePriorityChange = async (nextPriority) => {
    setUpdatingMeta(true);
    try {
      const res = await ticketService.updateTicket(id, { priority: nextPriority });
      setTicket(res.ticket);
      addToast(`Priority updated to ${nextPriority}.`, 'success');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to update priority.'), 'error');
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleAssignAgent = async (agentId) => {
    setUpdatingMeta(true);
    try {
      const res = await ticketService.assignTicket(id, agentId || null);
      setTicket(res.ticket);
      addToast('Ticket assignment updated.', 'success');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to assign ticket.'), 'error');
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleDeleteTicket = async () => {
    try {
      await ticketService.deleteTicket(id);
      addToast('Ticket deleted.', 'info');
      navigate(getDashboardPathByRole(user?.role));
    } catch (err) {
      addToast(extractErrorMessage(err, 'Unable to delete ticket.'), 'error');
    }
  };

  if (loading) return <Loading fullScreen message="Loading ticket details..." />;

  if (error || !ticket) {
    return (
      <div className="page-shell">
        <div className="card p-10 text-center">
          <p className="font-semibold text-rose-700">{error || 'Ticket not found'}</p>
          <Link to={isStaff ? '/agent/assigned' : '/tickets'} className="secondary-button mt-5">
            Back to tickets
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isStaff ? '/agent/assigned' : '/tickets'}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4" /> Back to tickets
        </Link>

        {(user?.role === 'admin' || (user?.role === 'customer' && ticket.status === 'Open')) && (
          <button
            type="button"
            onClick={handleDeleteTicket}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Ticket
          </button>
        )}
      </div>

      <div className="mt-6 grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="space-y-6">
          {/* Ticket Body */}
          <article className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span className="text-xs font-mono font-semibold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                {ticket.ticketNumber}
              </span>
            </div>
            <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
              {ticket.title}
            </h1>
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </p>
          </article>

          {/* Conversation History */}
          <section className="card p-6 sm:p-8">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <MessageSquareText className="w-4 h-4 text-blue-600" />
              Conversation history ({messages.length})
            </h2>

            <div className="mt-5 space-y-4">
              {messages.length > 0 ? (
                messages.map((msg) => {
                  const isMine = msg.sender?._id === user?._id || msg.sender === user?._id;
                  const isStaffMsg = ['agent', 'admin'].includes(msg.senderRole);

                  return (
                    <div
                      key={msg._id}
                      className={`rounded-2xl p-4 border ${
                        isStaffMsg
                          ? 'bg-blue-50/70 border-blue-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {msg.sender?.name || (isStaffMsg ? 'Support Agent' : 'Customer')}
                            {isMine ? ' (You)' : ''}
                          </span>
                          <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                            {msg.senderRole}
                          </span>
                          {msg.isAISuggested && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                              <Sparkles className="w-2.5 h-2.5" /> AI-assisted
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(msg.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {msg.message}
                      </p>
                    </div>
                  );
                })
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No replies yet. Start the conversation below.
                </p>
              )}
            </div>

            {/* Reply Box */}
            <form onSubmit={handleSendReply} className="mt-6 pt-6 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="ticket-reply-input" className="text-sm font-semibold text-slate-800">
                  Add a reply
                </label>
                {isStaff && (
                  <button
                    type="button"
                    onClick={handleSuggestAIReply}
                    disabled={generatingAI}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-semibold transition disabled:opacity-50"
                  >
                    {generatingAI ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Bot className="w-3.5 h-3.5" />
                    )}
                    Generate AI Reply Suggestion
                  </button>
                )}
              </div>

              {aiSources.length > 0 && (
                <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 text-xs text-indigo-900">
                  <span className="font-semibold">AI Draft grounded in FAQs:</span>{' '}
                  {aiSources.map((s) => s.question).join(' • ')}
                </div>
              )}

              <textarea
                id="ticket-reply-input"
                rows={4}
                required
                value={replyText}
                onChange={(e) => {
                  setReplyText(e.target.value);
                  if (!e.target.value.trim()) setIsAISuggested(false);
                }}
                placeholder={
                  isStaff
                    ? 'Write a response to the passenger or generate an AI draft...'
                    : 'Reply to the support team with additional details...'
                }
                className="input-field resize-y"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingReply || !replyText.trim()}
                  className="primary-button"
                >
                  {sendingReply ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Send Reply
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Sidebar Details & Staff Controls */}
        <aside className="space-y-5">
          <div className="card p-5 space-y-4">
            <h2 className="font-semibold text-slate-900">Ticket details</h2>
            {[
              { icon: Tag, label: 'Category', value: ticket.category },
              { icon: User, label: 'Customer', value: `${ticket.customer?.name || '—'} (${ticket.customer?.email || ''})` },
              { icon: CalendarDays, label: 'Created', value: formatDate(ticket.createdAt) },
              { icon: Clock3, label: 'Last updated', value: formatDateTime(ticket.updatedAt) },
              {
                icon: User,
                label: 'Assigned agent',
                value: ticket.assignedAgent?.name || 'Pending assignment',
              },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex gap-3">
                <Icon className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="mt-0.5 text-sm font-medium text-slate-700 break-words">{value}</p>
                </div>
              </div>
            ))}

            {isStaff && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">Update Status</span>
                  <select
                    disabled={updatingMeta}
                    value={ticket.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="input-field mt-1 text-xs"
                  >
                    {TICKET_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">Update Priority</span>
                  <select
                    disabled={updatingMeta}
                    value={ticket.priority}
                    onChange={(e) => handlePriorityChange(e.target.value)}
                    className="input-field mt-1 text-xs"
                  >
                    {TICKET_PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </label>

                {user?.role === 'admin' && (
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-600">Assign Agent</span>
                    <select
                      disabled={updatingMeta}
                      value={ticket.assignedAgent?._id || ''}
                      onChange={(e) => handleAssignAgent(e.target.value)}
                      className="input-field mt-1 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {agents.map((ag) => (
                        <option key={ag._id} value={ag._id}>
                          {ag.name} ({ag.email})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {user?.role === 'agent' && !ticket.assignedAgent && (
                  <button
                    type="button"
                    disabled={updatingMeta}
                    onClick={() => handleAssignAgent(user._id)}
                    className="secondary-button w-full text-xs py-2"
                  >
                    Assign to me
                  </button>
                )}
              </div>
            )}
          </div>

          {ticket.bookingId && (
            <div className="card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Bus className="w-4 h-4 text-blue-600" />
                  Linked Booking
                </h3>
                {booking?.isDemoData && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                    Demo Data
                  </span>
                )}
              </div>
              <p className="text-xs font-mono font-semibold text-blue-700">{ticket.bookingId}</p>
              {booking ? (
                <div className="text-xs text-slate-600 space-y-1 pt-1">
                  <p className="font-semibold text-slate-800">
                    {booking.source} → {booking.destination}
                  </p>
                  <p>{booking.busOperator}</p>
                  <p>Journey: {formatDate(booking.journeyDate)}</p>
                  <p>Seats: {(booking.seatNumbers || []).join(', ')}</p>
                  <p>
                    Status: <strong>{booking.bookingStatus}</strong> · Payment:{' '}
                    <strong>{booking.paymentStatus}</strong> ({formatCurrency(booking.totalAmount)})
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Booking ID attached by passenger (no matching record found in booking database).
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default TicketDetailPage;
