import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  Bus,
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  Ticket,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role || 'customer';

  const navGroups = [];

  if (role === 'customer') {
    navGroups.push({
      label: 'Passenger Support',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/ai-chat', label: 'AI Assistant', icon: Bot },
        { to: '/tickets/new', label: 'Create Ticket', icon: PlusCircle },
        { to: '/tickets', label: 'My Tickets', icon: Ticket },
        { to: '/bookings', label: 'Booking History', icon: Bus },
      ],
    });
  }

  if (role === 'agent') {
    navGroups.push({
      label: 'Agent Desk',
      items: [
        { to: '/agent', label: 'Agent Dashboard', icon: LayoutDashboard },
        { to: '/agent/assigned', label: 'Assigned & Queue', icon: ClipboardList },
        { to: '/ai-chat', label: 'AI Knowledge Chat', icon: Bot },
        { to: '/bookings', label: 'Booking Lookup', icon: Bus },
      ],
    });
  }

  if (role === 'admin') {
    navGroups.push({
      label: 'Administration',
      items: [
        { to: '/admin', label: 'Admin Dashboard', icon: ShieldCheck },
        { to: '/agent/assigned', label: 'All Support Tickets', icon: Ticket },
        { to: '/admin/users', label: 'User Management', icon: Users },
        { to: '/admin/faqs', label: 'FAQ Knowledge Base', icon: BookOpen },
        { to: '/ai-chat', label: 'Test AI Assistant', icon: Bot },
      ],
    });
  }

  navGroups.push({
    label: 'Account',
    items: [{ to: '/profile', label: 'My Profile', icon: UserCheck }],
  });

  const renderLink = ({ to, label, icon: Icon }) => (
    <NavLink
      key={to}
      to={to}
      end={['/tickets', '/agent', '/admin', '/dashboard'].includes(to)}
      onClick={onClose}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
          isActive
            ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-sm'
            : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`
      }
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </NavLink>
  );

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-navy-950 via-navy-900 to-slate-900 text-white flex flex-col shrink-0 transform transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="lg:hidden flex items-center justify-between px-4 h-16 border-b border-white/10">
          <span className="font-bold text-base">BusCare AI Menu</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-blue-300/80">
                {group.label}
              </p>
              <div className="space-y-1">{group.items.map(renderLink)}</div>
            </div>
          ))}
        </div>

        <div className="p-4 m-3 rounded-xl bg-white/5 border border-white/10">
          <p className="text-xs font-semibold text-blue-200">24/7 Passenger Help</p>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Grounded AI answers backed by verified BusCare FAQ policies and live ticket escalation.
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
