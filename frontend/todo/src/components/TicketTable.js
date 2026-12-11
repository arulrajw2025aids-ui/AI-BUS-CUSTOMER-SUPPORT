import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, UserCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import { formatDate } from '../utils/formatDate';

const TicketTable = ({
  tickets,
  showCustomer = false,
  showAssignee = true,
  onSelfAssign,
  currentUserId,
}) => {
  return (
    <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200 shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Ticket
            </th>
            {showCustomer && (
              <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Customer
              </th>
            )}
            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Category
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Priority
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Status
            </th>
            {showAssignee && (
              <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Agent
              </th>
            )}
            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Created
            </th>
            <th className="px-4 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tickets.map((ticket) => {
            const isUnassigned = !ticket.assignedAgent;
            const assignedToMe =
              ticket.assignedAgent?._id === currentUserId ||
              ticket.assignedAgent === currentUserId;

            return (
              <tr key={ticket._id} className="hover:bg-blue-50/40 transition-colors">
                <td className="px-4 py-3.5">
                  <Link
                    to={`/tickets/${ticket._id}`}
                    className="font-semibold text-slate-900 hover:text-blue-700 block max-w-xs truncate"
                  >
                    {ticket.title}
                  </Link>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-mono text-blue-600 font-medium">
                      {ticket.ticketNumber}
                    </span>
                    {ticket.bookingId && (
                      <span className="text-[11px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {ticket.bookingId}
                      </span>
                    )}
                  </div>
                </td>

                {showCustomer && (
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800">{ticket.customer?.name || '—'}</p>
                    <p className="text-xs text-slate-500">{ticket.customer?.email || ''}</p>
                  </td>
                )}

                <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                  {ticket.category}
                </td>

                <td className="px-4 py-3.5">
                  <PriorityBadge priority={ticket.priority} />
                </td>

                <td className="px-4 py-3.5">
                  <StatusBadge status={ticket.status} />
                </td>

                {showAssignee && (
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    {ticket.assignedAgent?.name ? (
                      <span className="font-medium text-slate-800">
                        {assignedToMe ? `${ticket.assignedAgent.name} (You)` : ticket.assignedAgent.name}
                      </span>
                    ) : (
                      <span className="text-amber-600 font-medium">Unassigned</span>
                    )}
                  </td>
                )}

                <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                  {formatDate(ticket.createdAt)}
                </td>

                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    {onSelfAssign && isUnassigned && (
                      <button
                        type="button"
                        onClick={() => onSelfAssign(ticket._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Claim
                      </button>
                    )}
                    <Link
                      to={`/tickets/${ticket._id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default TicketTable;
