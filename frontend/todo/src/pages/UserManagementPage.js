import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Search, ShieldPlus, UserCheck, UserX, Users } from 'lucide-react';
import authService from '../services/authService';
import useAuth from '../hooks/useAuth';
import Loading from '../components/Loading';
import Pagination from '../components/Pagination';
import { extractErrorMessage } from '../services/api';
import { formatDate } from '../utils/formatDate';

const UserManagementPage = () => {
  const { addToast } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [filters, setFilters] = useState({ search: '', role: '', page: 1 });
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'agent',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authService.getUsers({
        search: filters.search || undefined,
        role: filters.role || undefined,
        page: filters.page,
        limit: 12,
      });
      setUsers(res.users || []);
      setPagination(res.pagination || null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load users.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, addToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await authService.createUser(newUser);
      addToast(`${newUser.role} account created successfully.`, 'success');
      setNewUser({ name: '', email: '', password: '', phone: '', role: 'agent' });
      loadUsers();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Unable to create account.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (target) => {
    try {
      await authService.updateUser(target._id, { isActive: !target.isActive });
      addToast(`Updated ${target.name}'s account status.`, 'success');
      loadUsers();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to update user.'), 'error');
    }
  };

  const handleRoleChange = async (target, nextRole) => {
    try {
      await authService.updateUser(target._id, { role: nextRole });
      addToast(`Updated ${target.name} to ${nextRole}.`, 'success');
      loadUsers();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to change role.'), 'error');
    }
  };

  if (loading && users.length === 0) {
    return <Loading fullScreen message="Loading platform users..." />;
  }

  return (
    <div className="page-shell space-y-8">
      <div>
        <p className="text-sm font-semibold text-blue-600">Administration</p>
        <h1 className="page-title mt-1">User & Agent Management</h1>
        <p className="mt-2 text-sm text-slate-500">
          Create support agent or administrator accounts and manage passenger access.
        </p>
      </div>

      {/* Create Staff Account Form */}
      <form onSubmit={handleCreateAccount} className="card p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <ShieldPlus className="w-4 h-4 text-blue-600" />
          Provision Agent / Admin / Customer Account
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            required
            minLength={2}
            placeholder="Full name"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            className="input-field"
          />
          <input
            required
            type="email"
            placeholder="Email address"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            className="input-field"
          />
          <input
            required
            minLength={6}
            type="password"
            placeholder="Password (min 6 chars)"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            className="input-field"
          />
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            className="input-field"
          >
            <option value="agent">Support Agent</option>
            <option value="admin">Administrator</option>
            <option value="customer">Customer</option>
          </select>
          <button type="submit" disabled={creating} className="primary-button">
            {creating && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Account
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            placeholder="Search by name or email..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={filters.role}
          onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })}
          className="input-field w-full sm:w-48"
        >
          <option value="">All Roles</option>
          <option value="customer">Customers</option>
          <option value="agent">Support Agents</option>
          <option value="admin">Administrators</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Role</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Joined</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                      className="text-xs font-semibold rounded-lg border border-slate-200 px-2 py-1 bg-white"
                    >
                      <option value="customer">customer</option>
                      <option value="agent">agent</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        u.isActive !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.isActive !== false ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                        u.isActive !== false
                          ? 'border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100'
                          : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                      }`}
                    >
                      {u.isActive !== false ? (
                        <><UserX className="w-3.5 h-3.5" /> Deactivate</>
                      ) : (
                        <><UserCheck className="w-3.5 h-3.5" /> Activate</>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    No users match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        pagination={pagination}
        onPageChange={(nextPage) => setFilters({ ...filters, page: nextPage })}
      />
    </div>
  );
};

export default UserManagementPage;
