import React, { useEffect, useState } from 'react';
import { Loader2, Mail, Phone, Save, ShieldCheck, User } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import authService from '../services/authService';
import { extractErrorMessage } from '../services/api';

const ProfilePage = () => {
  const { user, updateProfileState, addToast } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const data = await authService.updateMe({
        name: form.name,
        phone: form.phone,
      });
      updateProfileState(data.user || data);
      addToast('Profile updated successfully.', 'success');
    } catch (error) {
      addToast(extractErrorMessage(error, 'Unable to update profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-shell max-w-4xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">Account settings</p>
        <h1 className="page-title mt-1">My profile</h1>
        <p className="mt-2 text-sm text-slate-500">Manage the details associated with your BusCare account.</p>
      </div>
      <div className="mt-8 grid md:grid-cols-[240px_1fr] gap-6 items-start">
        <aside className="card p-6 text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-blue-600 to-navy-900 text-white flex items-center justify-center text-2xl font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <h2 className="mt-4 font-semibold text-slate-900">{user?.name}</h2>
          <p className="mt-1 text-xs uppercase tracking-widest font-bold text-blue-600">{user?.role}</p>
          <div className="mt-5 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-emerald-700">
            <ShieldCheck className="w-4 h-4" /> Verified account
          </div>
        </aside>

        <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-semibold text-slate-900">Personal information</h2>
            <p className="mt-1 text-xs text-slate-500">Keep your contact details up to date.</p>
          </div>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Full name</span>
            <div className="relative mt-1.5">
              <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input
                required
                minLength={2}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="input-field pl-10"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Email address</span>
            <div className="relative mt-1.5">
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input
                disabled
                type="email"
                value={user?.email || ''}
                className="input-field pl-10 bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Phone number</span>
            <div className="relative mt-1.5">
              <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                placeholder="+91 9876543210"
                className="input-field pl-10"
              />
            </div>
          </label>
          <div className="pt-2 flex justify-end">
            <button type="submit" disabled={saving} className="primary-button">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
