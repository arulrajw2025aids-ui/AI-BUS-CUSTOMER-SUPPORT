import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Tag, Ticket as TicketIcon } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import { formatDate } from '../utils/formatDate';

const TicketCard = ({ ticket }) => {
  return (
    <Link
      to={`/tickets/${ticket._id}`}
      className="block bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-md transition-all group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-blue-600">
            <TicketIcon className="w-3.5 h-3.5" />
            <span>{ticket.ticketNumber}</span>
            {ticket.bookingId && (
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-sans">
                Booking: {ticket.bookingId}
              </span>
            )}
          </div>
          <h3 className="font-semibold text-slate-900 group-hover:text-blue-700 transition line-clamp-1">
            {ticket.title}
          </h3>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0 mt-1" />
      </div>

      <p className="text-sm text-slate-600 mt-2 line-clamp-2">{ticket.description}</p>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200">
            <Tag className="w-3 h-3" />
            {ticket.category}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
          <Calendar className="w-3.5 h-3.5" />
          {formatDate(ticket.createdAt)}
        </span>
      </div>
    </Link>
  );
};

export default TicketCard;
