import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bus, Eye, EyeOff, Loader2, LockKeyhole, Mail, User } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';
import { getDashboardPathByRole } from '../utils/constants';

const AuthPage = ({ mode }) => {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (isRegister && form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = isRegister
        ? await register({ name: form.name, email: form.email, password: form.password })
        : await login({ email: form.email, password: form.password });
      navigate(location.state?.from?.pathname || getDashboardPathByRole(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to continue. Check your details and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-128px)] grid lg:grid-cols-2">
      <div className="hidden lg:flex relative overflow-hidden bg-navy-950 text-white p-12 items-end">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(37,99,235,.45),transparent_35%),radial-gradient(circle_at_80%_70%,rgba(14,165,233,.2),transparent_30%)]" />
        <div className="relative max-w-lg">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center">
            <Bus className="w-6 h-6" />
          </div>
          <h2 className="mt-8 text-4xl font-bold leading-tight">Your journey deserves support that moves with you.</h2>
          <p className="mt-5 text-blue-100 leading-relaxed">
            Access AI guidance, booking context, and support tickets from one calm, secure workspace.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Bus className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl">BusCare AI</span>
          </div>
          <p className="text-sm font-semibold text-blue-600">{isRegister ? 'Create your account' : 'Welcome back'}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy-950">
            {isRegister ? 'Start your support journey' : 'Sign in to BusCare'}
          </h1>
          <p className="mt-3 text-sm text-slate-500">
            {isRegister ? 'It takes less than a minute.' : 'Access your bookings, tickets, and AI assistant.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isRegister && (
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
                    placeholder="Alex Morgan"
                  />
                </div>
              </label>
            )}

            <label className="block">
              <span className="text-sm font-medium text-slate-700">Email address</span>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  className="input-field pl-10"
                  placeholder="you@example.com"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-700">Password</span>
              <div className="relative mt-1.5">
                <LockKeyhole className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  required
                  minLength={6}
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  className="input-field pl-10 pr-11"
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-3 p-1 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {isRegister && (
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Confirm password</span>
                <div className="relative mt-1.5">
                  <LockKeyhole className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    required
                    minLength={6}
                    type={showPassword ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
                    className="input-field pl-10"
                    placeholder="Repeat your password"
                  />
                </div>
              </label>
            )}

            {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

            <button type="submit" disabled={submitting} className="primary-button w-full">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {isRegister ? 'Already have an account?' : 'New to BusCare AI?'}{' '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-blue-700 hover:text-blue-800">
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
