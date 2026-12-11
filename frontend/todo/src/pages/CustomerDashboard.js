import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Bus, CalendarDays, CheckCircle2, Clock3, Plus, Ticket } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import bookingService from '../services/bookingService';
import ticketService from '../services/ticketService';
import ChatWindow from '../components/ChatWindow';
import TicketCard from '../components/TicketCard';
import Loading from '../components/Loading';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      ticketService.getTickets({ limit: 5 }),
      bookingService.getBookings({ limit: 10 }),
      ticketService.getTicketStats(),
    ])
      .then(([ticketResult, bookingResult, statsResult]) => {
        if (!active) return;
        setTickets(ticketResult.status === 'fulfilled' ? ticketResult.value.tickets || [] : []);
        setBookings(bookingResult.status === 'fulfilled' ? bookingResult.value.bookings || [] : []);
        setStats(statsResult.status === 'fulfilled' ? statsResult.value.stats : null);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const openTickets =
    stats?.statusCounts
      ? (stats.statusCounts.Open || 0) + (stats.statusCounts['In Progress'] || 0)
      : tickets.filter((ticket) => ['Open', 'In Progress'].includes(ticket.status)).length;

  const resolvedTickets =
    stats?.statusCounts
      ? (stats.statusCounts.Resolved || 0) + (stats.statusCounts.Closed || 0)
      : tickets.filter((ticket) => ['Resolved', 'Closed'].includes(ticket.status)).length;

  if (loading) return <Loading fullScreen message="Preparing your support dashboard..." />;

  return (
    <div className="page-shell">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">Passenger workspace</p>
          <h1 className="page-title mt-1">Welcome back, {user?.name?.split(' ')[0] || 'traveller'}.</h1>
          <p className="mt-2 text-sm text-slate-500">Everything you need for a smoother journey, in one place.</p>
        </div>
        <Link to="/tickets/new" className="primary-button">
          <Plus className="w-4 h-4" /> Create support ticket
        </Link>
      </div>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total bookings', value: bookings.length, icon: Bus, color: 'bg-violet-50 text-violet-700' },
          { label: 'Open tickets', value: openTickets, icon: Ticket, color: 'bg-blue-50 text-blue-700' },
          { label: 'Resolved tickets', value: resolvedTickets, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700' },
          { label: 'AI support', value: '24/7', icon: Bot, color: 'bg-sky-50 text-sky-700' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-950">{value}</p>
              <p className="text-xs font-medium text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid xl:grid-cols-[1.15fr_.85fr] gap-6 items-start">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Recent support tickets</h2>
              <p className="text-xs text-slate-500 mt-1">Track your latest requests and agent responses.</p>
            </div>
            <Link to="/tickets" className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {tickets.length ? (
            <div className="space-y-3">{tickets.slice(0, 4).map((ticket) => <TicketCard key={ticket._id} ticket={ticket} />)}</div>
          ) : (
            <div className="card p-8 text-center">
              <Ticket className="w-8 h-8 mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-800">No support tickets yet</p>
              <p className="mt-1 text-sm text-slate-500">Create one if you need help with a booking or journey.</p>
              <Link to="/tickets/new" className="secondary-button mt-5">Create your first ticket</Link>
            </div>
          )}
        </div>

        <div>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Ask BusCare AI</h2>
            <p className="text-xs text-slate-500 mt-1">Get a fast answer before creating a ticket.</p>
          </div>
          <ChatWindow bookings={bookings} compact />
        </div>
      </div>

      <div className="mt-8 grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-navy-900 p-6 text-white">
          <CalendarDays className="w-6 h-6 text-blue-200" />
          <h3 className="mt-4 font-semibold">Your booking history</h3>
          <p className="mt-2 text-sm text-blue-100">Review journeys and use booking context in support conversations.</p>
          <Link to="/bookings" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">View bookings <ArrowRight className="w-4 h-4" /></Link>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-6">
          <Clock3 className="w-6 h-6 text-blue-600" />
          <h3 className="mt-4 font-semibold text-slate-900">Need help right now?</h3>
          <p className="mt-2 text-sm text-slate-600">Ask the AI assistant for instant guidance or escalate to a support agent.</p>
          <Link to="/ai-chat" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700">Open assistant <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
