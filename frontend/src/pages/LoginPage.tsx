import { FormEvent, useState } from 'react';
import { ShieldCheck, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Alert, Button, Field, Input } from '../components/ui';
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
    <AuthLayout
      title="Sign in"
      description="Welcome back. Sign in to book and manage your tickets."
      footer={
        <>
          <p className="mt-6 text-center text-sm text-zinc-500">
            New to StagePass?{' '}
            <Link to="/register" className="font-medium text-zinc-900 underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>

          <section aria-labelledby="demo-accounts-heading" className="mt-10">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-zinc-200" />
              <h2
                id="demo-accounts-heading"
                className="text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                Try a demo account
              </h2>
              <span className="h-px flex-1 bg-zinc-200" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {DEMO_ACCOUNTS.map((account) => {
                const Icon = account.role === 'ADMIN' ? ShieldCheck : User;
                return (
                  <button
                    key={account.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoSignIn(account)}
                    aria-label={`Use ${account.label} account`}
                    className="group rounded-lg border border-zinc-200 bg-white p-3 text-left shadow-xs transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex items-center justify-between text-sm font-medium text-zinc-900">
                      {account.label}
                      <Icon className="h-4 w-4 text-zinc-400 group-hover:text-zinc-600" aria-hidden="true" />
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-zinc-500">
                      {account.description}
                    </span>
                    <span className="mt-2.5 block truncate font-mono text-[11px] text-zinc-500">
                      {account.email}
                    </span>
                    <span className="block font-mono text-[11px] text-zinc-400">{account.password}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" htmlFor="login-email">
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </Field>

        <Field label="Password" htmlFor="login-password">
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </Field>

        {error && <Alert tone="error">{error}</Alert>}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
