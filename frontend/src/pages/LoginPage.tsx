import { FormEvent, useState } from 'react';
import { ShieldCheck, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { DEMO_ACCOUNTS, DemoAccount } from '../config/demoAccounts';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const signIn = async (credentials: { email: string; password: string }) => {
    setError(null);
    setLoading(true);
    try {
      await login(credentials.email, credentials.password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void signIn({ email, password });
  };

  /** Fills the form too, so the user can see which credentials were used. */
  const handleDemoSignIn = (account: DemoAccount) => {
    setEmail(account.email);
    setPassword(account.password);
    void signIn(account);
  };

  return (
    <div className="mx-auto mt-12 max-w-md px-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Sign In</h1>
        <p className="mt-1 text-sm text-slate-600">
          Access upcoming events and manage your ticket bookings.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          New here?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Create an account
          </Link>
        </p>

        <section aria-labelledby="demo-accounts-heading" className="mt-6 border-t border-slate-100 pt-6">
          <h2
            id="demo-accounts-heading"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Try a demo account
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => {
              const Icon = account.role === 'ADMIN' ? ShieldCheck : User;
              return (
                <button
                  key={account.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoSignIn(account)}
                  aria-label={`Use ${account.label} account`}
                  className="group rounded-xl border border-slate-200 p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                    <Icon className="h-4 w-4" />
                    {account.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">{account.description}</span>
                  <span className="mt-2 block font-mono text-xs text-slate-600">{account.email}</span>
                  <span className="block font-mono text-xs text-slate-600">{account.password}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
