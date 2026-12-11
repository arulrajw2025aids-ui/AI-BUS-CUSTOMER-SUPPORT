import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock3,
  Database,
  Flame,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import useAuth from '../hooks/useAuth';
import ticketService from '../services/ticketService';
import aiService from '../services/aiService';
import TicketTable from '../components/TicketTable';
import Pagination from '../components/Pagination';
import Loading from '../components/Loading';
import { extractErrorMessage } from '../services/api';
import { SUPPORT_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES } from '../utils/constants';

const StaffDashboard = ({ queueMode = false, adminMode = false }) => {
  const { user, addToast } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [stats, setStats] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [cacheStatus, setCacheStatus] = useState(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    status: '',
    priority: '',
    page: 1,
  });

  const load = useCallback(async () => {
    try {
      const requests = [
        ticketService.getTickets({
          search: filters.search || undefined,
          category: filters.category || undefined,
          status: filters.status || undefined,
          priority: filters.priority || undefined,
          page: filters.page,
          limit: 10,
        }),
        ticketService.getTicketStats(),
      ];

      if (adminMode) {
        requests.push(aiService.getAIStatus());
        requests.push(aiService.getCacheStatus());
      }

      const [ticketResult, statResult, aiResult, cacheResult] = await Promise.allSettled(requests);

      if (ticketResult.status === 'fulfilled') {
        setTickets(ticketResult.value.tickets || []);
        setPagination(ticketResult.value.pagination || null);
      }
      if (statResult.status === 'fulfilled') {
        setStats(statResult.value.stats || null);
      }
      if (aiResult && aiResult.status === 'fulfilled') {
        setAiStatus(aiResult.value.status || null);
      }
      if (cacheResult && cacheResult.status === 'fulfilled') {
        setCacheStatus(cacheResult.value || null);
      }
    } finally {
      setLoading(false);
    }
  }, [adminMode, filters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSelfAssign = async (ticketId) => {
    try {
      await ticketService.assignTicket(ticketId, user._id);
      addToast('Ticket claimed and assigned to your queue.', 'success');
      load();
    } catch (error) {
      addToast(extractErrorMessage(error, 'Unable to claim this ticket.'), 'error');
    }
  };

  const handleClearRedisCache = async () => {
    setClearingCache(true);
    try {
      const res = await aiService.clearCache('all');
      addToast(res.message || 'Redis cache cleared.', res.cleared ? 'success' : 'info');
      const refreshed = await aiService.getCacheStatus();
      setCacheStatus(refreshed);
    } catch (error) {
      addToast(extractErrorMessage(error, 'Failed to clear Redis cache.'), 'error');
    } finally {
      setClearingCache(false);
    }
  };

  const openCount = stats?.statusCounts?.Open ?? 0;
  const activeCount = stats?.statusCounts?.['In Progress'] ?? 0;
  const resolvedCount = (stats?.statusCounts?.Resolved ?? 0) + (stats?.statusCounts?.Closed ?? 0);
  const criticalCount = stats?.priorityCounts?.Critical ?? 0;
  const totalTickets = stats?.total ?? tickets.length;
  const categoryChartData = (stats?.categoryBreakdown || []).slice(0, 6);

  if (loading && tickets.length === 0) {
    return <Loading fullScreen message="Loading support operations..." />;
  }

  return (
    <div className="page-shell space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            {adminMode ? 'Operations overview' : queueMode ? 'Ticket queue' : 'Agent workspace'}
          </p>
          <h1 className="page-title mt-1">
            {adminMode
              ? 'Support administration'
              : queueMode
                ? 'Support tickets queue'
                : `Good to see you, ${user?.name?.split(' ')[0]}.`}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {adminMode
              ? 'Monitor customers, support agents, ticket analytics, and RAG knowledge health.'
              : 'Prioritize passenger issues, update statuses, and draft AI-assisted responses.'}
          </p>
        </div>

        {adminMode && (
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/users" className="secondary-button">
              <Users className="w-4 h-4 text-blue-600" /> Manage Users
            </Link>
            <Link to="/admin/faqs" className="primary-button">
              <BookOpen className="w-4 h-4" /> Manage FAQs & AI Index
            </Link>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Open tickets', value: openCount, icon: AlertCircle, color: 'bg-amber-50 text-amber-700' },
          { label: 'In progress', value: activeCount, icon: Clock3, color: 'bg-blue-50 text-blue-700' },
          { label: 'Critical issues', value: criticalCount, icon: Flame, color: 'bg-rose-50 text-rose-700' },
          { label: 'Resolved & closed', value: resolvedCount, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-950">{value}</p>
              <p className="text-xs font-medium text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Admin Extra KPIs & Analytics Chart */}
      {adminMode && (
        <div className="grid lg:grid-cols-[1.4fr_.6fr] gap-6">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Ticket Volume by Bus Category</h2>
                <p className="text-xs text-slate-500">Total tickets across system: {totalTickets}</p>
              </div>
            </div>
            {categoryChartData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} interval={0} angle={-12} textAnchor="end" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-slate-400">
                No ticket analytics data yet.
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" /> Platform Accounts
              </h3>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-bold text-slate-900">{stats?.userCounts?.customers ?? 0}</p>
                  <p className="text-[11px] text-slate-500">Customers</p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3">
                  <p className="text-xl font-bold text-blue-700">{stats?.userCounts?.agents ?? 0}</p>
                  <p className="text-[11px] text-blue-700">Agents</p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-3">
                  <p className="text-xl font-bold text-indigo-700">{stats?.userCounts?.admins ?? 0}</p>
                  <p className="text-[11px] text-indigo-700">Admins</p>
                </div>
              </div>
            </div>

            <div className="card p-5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Bot className="w-4 h-4 text-blue-600" /> AI & Vector Health
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">LLM / Embeddings</span>
                  <span className={`font-semibold ${aiStatus?.openaiConfigured ? 'text-emerald-700' : 'text-amber-600'}`}>
                    {aiStatus?.openaiConfigured ? 'Configured' : 'Missing Key'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pinecone Vector DB</span>
                  <span className={`font-semibold ${aiStatus?.pineconeConfigured ? 'text-emerald-700' : 'text-amber-600'}`}>
                    {aiStatus?.pineconeConfigured ? 'Configured' : 'Missing Key'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Chat Model</span>
                  <span className="font-mono text-slate-700">{aiStatus?.chatModel || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pinecone Index</span>
                  <span className="font-mono text-slate-700">{aiStatus?.pineconeIndex || '—'}</span>
                </div>
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Database className="w-4 h-4 text-blue-600" /> Redis Cache
                </h3>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    cacheStatus?.connected
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {cacheStatus?.connected ? 'Connected' : 'Fallback'}
                </span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <span className="font-medium text-slate-800">{cacheStatus?.status || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cached Keys</span>
                  <span className="font-mono text-slate-700">
                    {cacheStatus?.totalCachedKeys ?? 0} (Tickets: {cacheStatus?.ticketCacheKeys ?? 0}, AI: {cacheStatus?.aiCacheKeys ?? 0})
                  </span>
                </div>
                {cacheStatus?.lastError && (
                  <p className="text-[11px] text-amber-700 pt-1">
                    {cacheStatus.lastError}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleClearRedisCache}
                disabled={clearingCache}
                className="secondary-button w-full mt-3 py-2 text-xs"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                {clearingCache ? 'Clearing...' : 'Clear Redis Cache'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value, page: 1 })}
              className="input-field pl-10"
              placeholder="Search ticket # or title..."
            />
          </div>
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
            className="input-field"
          >
            <option value="">All Categories</option>
            {SUPPORT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="input-field"
          >
            <option value="">All Statuses</option>
            {TICKET_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value, page: 1 })}
            className="input-field"
          >
            <option value="">All Priorities</option>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {tickets.length ? (
          <>
            <TicketTable
              tickets={tickets}
              showCustomer
              onSelfAssign={user?.role === 'agent' ? handleSelfAssign : undefined}
              currentUserId={user?._id}
            />
            <Pagination
              pagination={pagination}
              onPageChange={(nextPage) => setFilters({ ...filters, page: nextPage })}
            />
          </>
        ) : (
          <div className="card p-10 text-center">
            <Ticket className="w-9 h-9 mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-800">No tickets found</p>
            <p className="mt-1 text-sm text-slate-500">The support queue is clear for the selected filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffDashboard;
