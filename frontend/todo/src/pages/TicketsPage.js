import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bus, CalendarDays, Database, Loader2, MapPin, Plus, Search, Ticket } from 'lucide-react';
import ticketService from '../services/ticketService';
import bookingService from '../services/bookingService';
import TicketCard from '../components/TicketCard';
import Pagination from '../components/Pagination';
import Loading from '../components/Loading';
import useAuth from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';
import { SUPPORT_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES } from '../utils/constants';
import { formatCurrency, formatDate } from '../utils/formatDate';

const TicketsPage = ({ createMode = false, bookingsMode = false }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToast } = useAuth();

  const [items, setItems] = useState([]);
  const [bookingsList, setBookingsList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    status: '',
    priority: '',
    page: 1,
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: SUPPORT_CATEGORIES[0],
    priority: 'Medium',
    bookingId: searchParams.get('bookingId') || '',
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (bookingsMode) {
        const data = await bookingService.getBookings({ limit: 50 });
        setItems(data.bookings || []);
      } else if (createMode) {
        const bData = await bookingService.getBookings({ limit: 20 });
        setBookingsList(bData.bookings || []);
      } else {
        const data = await ticketService.getTickets({
          search: filters.search || undefined,
          category: filters.category || undefined,
          status: filters.status || undefined,
          priority: filters.priority || undefined,
          page: filters.page,
          limit: 8,
        });
        setItems(data.tickets || []);
        setPagination(data.pagination || null);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load this information.'));
    } finally {
      setLoading(false);
    }
  }, [bookingsMode, createMode, filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLoadDemoBookings = async () => {
    setLoadingDemo(true);
    try {
      const data = await bookingService.loadDemoBookings();
      setItems(data.bookings || []);
      addToast('Demo bus bookings loaded for support testing.', 'success');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Unable to load demo bookings.'), 'error');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await ticketService.createTicket(form);
      addToast(`Ticket ${data.ticket?.ticketNumber || ''} created!`, 'success');
      navigate(`/tickets/${data.ticket?._id || data._id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to create your ticket.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && items.length === 0 && !createMode) {
    return <Loading fullScreen message={bookingsMode ? 'Loading your bookings...' : 'Loading your support tickets...'} />;
  }

  if (createMode) {
    return (
      <div className="page-shell max-w-4xl">
        <div className="mb-8">
          <p className="text-sm font-semibold text-blue-600">Customer support</p>
          <h1 className="page-title mt-1">Create a support ticket</h1>
          <p className="mt-2 text-sm text-slate-500">Give our support team the details they need to resolve your issue quickly.</p>
        </div>
        <form onSubmit={handleCreate} className="card p-5 sm:p-8 space-y-6">
          <div className="grid sm:grid-cols-2 gap-5">
            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-slate-700">Ticket title</span>
              <input
                required
                minLength={4}
                maxLength={200}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                className="input-field mt-1.5"
                placeholder="Briefly describe the issue (e.g., Payment deducted without ticket)"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Category</span>
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                className="input-field mt-1.5"
              >
                {SUPPORT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Priority</span>
              <select
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}
                className="input-field mt-1.5"
              >
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-slate-700">
                Booking ID <span className="text-slate-400">(optional)</span>
              </span>
              <div className="mt-1.5 grid sm:grid-cols-2 gap-3">
                <input
                  value={form.bookingId}
                  onChange={(event) => setForm({ ...form, bookingId: event.target.value })}
                  className="input-field"
                  placeholder="e.g. BUS-2026-1001"
                />
                {bookingsList.length > 0 && (
                  <select
                    value={form.bookingId}
                    onChange={(event) => setForm({ ...form, bookingId: event.target.value })}
                    className="input-field"
                  >
                    <option value="">Select from your bookings...</option>
                    {bookingsList.map((b) => (
                      <option key={b._id} value={b.bookingId}>
                        {b.bookingId} — {b.source} to {b.destination}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-slate-700">Describe what happened</span>
              <textarea
                required
                minLength={10}
                rows={6}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className="input-field mt-1.5 resize-y"
                placeholder="Include journey dates, boarding point, payment reference, or seat details..."
              />
            </label>
          </div>
          {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Link to="/tickets" className="secondary-button">Cancel</Link>
            <button type="submit" disabled={submitting} className="primary-button">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />} Submit ticket
            </button>
          </div>
        </form>
      </div>
    );
  }

  const filteredBookings = bookingsMode
    ? items.filter((item) =>
        `${item.bookingId} ${item.source} ${item.destination} ${item.busOperator}`
          .toLowerCase()
          .includes(filters.search.toLowerCase())
      )
    : items;

  return (
    <div className="page-shell">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">{bookingsMode ? 'Travel records' : 'Support desk'}</p>
          <h1 className="page-title mt-1">{bookingsMode ? 'Booking history' : 'My support tickets'}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {bookingsMode
              ? 'Review your bus journeys and attach a booking ID directly to support requests.'
              : 'Search, filter, and continue conversations with BusCare support.'}
          </p>
        </div>
        {bookingsMode ? (
          <button
            type="button"
            onClick={handleLoadDemoBookings}
            disabled={loadingDemo}
            className="secondary-button"
          >
            {loadingDemo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4 text-blue-600" />}
            Load demo bookings
          </button>
        ) : (
          <Link to="/tickets/new" className="primary-button"><Plus className="w-4 h-4" /> New ticket</Link>
        )}
      </div>

      {bookingsMode && (
        <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
          <span className="font-bold uppercase tracking-wider mr-2 px-1.5 py-0.5 rounded bg-blue-200/80">Demo Data</span>
          Booking records shown here are stored in MongoDB as demo records for customer support verification (no live bus operator GDS connection).
        </div>
      )}

      {/* Search & Filters */}
      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            value={filters.search}
            onChange={(event) => setFilters({ ...filters, search: event.target.value, page: 1 })}
            className="input-field pl-10"
            placeholder={bookingsMode ? 'Search booking ID or route...' : 'Search ticket # or title...'}
          />
        </div>

        {!bookingsMode && (
          <>
            <select
              value={filters.category}
              onChange={(event) => setFilters({ ...filters, category: event.target.value, page: 1 })}
              className="input-field"
            >
              <option value="">All Categories</option>
              {SUPPORT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={filters.status}
              onChange={(event) => setFilters({ ...filters, status: event.target.value, page: 1 })}
              className="input-field"
            >
              <option value="">All Statuses</option>
              {TICKET_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={filters.priority}
              onChange={(event) => setFilters({ ...filters, priority: event.target.value, page: 1 })}
              className="input-field"
            >
              <option value="">All Priorities</option>
              {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </>
        )}
      </div>

      {error && <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {bookingsMode ? (
        filteredBookings.length ? (
          <div className="mt-6 grid md:grid-cols-2 gap-4">
            {filteredBookings.map((booking) => (
              <article key={booking._id} className="card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                      <Bus className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-2">
                      {booking.isDemoData && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                          Demo
                        </span>
                      )}
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        booking.bookingStatus === 'Cancelled'
                          ? 'bg-rose-50 text-rose-700'
                          : booking.bookingStatus === 'Completed'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        {booking.bookingStatus}
                      </span>
                    </div>
                  </div>
                  <p className="mt-4 text-xs font-mono font-semibold text-blue-700">{booking.bookingId}</p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">
                    {booking.source} <span className="text-slate-400">→</span> {booking.destination}
                  </h2>
                  {booking.boardingPoint && (
                    <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {booking.boardingPoint}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap justify-between gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {formatDate(booking.journeyDate || booking.createdAt)}
                    </span>
                    <span>
                      {booking.busOperator} · Seats: {(booking.seatNumbers || []).join(', ')} ·{' '}
                      <strong className="text-slate-800">{formatCurrency(booking.totalAmount)}</strong>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Payment: <strong className="text-slate-700">{booking.paymentStatus}</strong>
                    </span>
                    <Link
                      to={`/tickets/new?bookingId=${encodeURIComponent(booking.bookingId)}`}
                      className="font-semibold text-blue-700 hover:text-blue-800"
                    >
                      Report issue →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="card mt-6 p-10 text-center">
            <Bus className="w-9 h-9 mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-800">No bookings found</p>
            <p className="mt-1 text-sm text-slate-500">Load sample demo bus bookings to test booking-linked support.</p>
            <button type="button" onClick={handleLoadDemoBookings} className="secondary-button mt-4">
              Load demo bookings
            </button>
          </div>
        )
      ) : items.length ? (
        <>
          <div className="mt-6 grid md:grid-cols-2 gap-4">
            {items.map((ticket) => <TicketCard key={ticket._id} ticket={ticket} />)}
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={(nextPage) => setFilters({ ...filters, page: nextPage })}
          />
        </>
      ) : (
        <div className="card mt-6 p-10 text-center">
          <Ticket className="w-9 h-9 mx-auto text-slate-300" />
          <p className="mt-3 font-semibold text-slate-800">No support tickets found</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing filters or create a new bus support request.</p>
        </div>
      )}
    </div>
  );
};

export default TicketsPage;
