import { CalendarDays, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { cx } from '../utils/cx';
import { Button } from './ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const items: NavItem[] = [
    { to: '/', label: 'Events', icon: CalendarDays, end: true },
    { to: '/bookings', label: 'My Bookings', icon: Ticket },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin', icon: ShieldCheck }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-8 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-zinc-900"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-white">
            <Ticket className="h-4 w-4" aria-hidden="true" />
          </span>
          StagePass
        </Link>

        {user && (
          <nav aria-label="Main" className="flex items-center gap-1">
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                aria-label={label}
                className={({ isActive }) =>
                  cx(
                    'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-zinc-100 font-medium text-zinc-900'
                      : 'text-zinc-500 hover:text-zinc-900'
                  )
                }
              >
                <Icon className="h-4 w-4 sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            ))}
          </nav>
        )}

        {user && (
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-600">
                {initials(user.name)}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-medium text-zinc-900">{user.name}</p>
                <p className="text-xs text-zinc-500">{isAdmin ? 'Administrator' : 'Member'}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Logout">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
