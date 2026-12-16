import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, ShoppingBag, Layers, Send, History, LogOut, Menu, X, Plus, FlaskConical,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './ui';

const NAV = [
  { section: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    section: 'Data',
    items: [
      { to: '/customers', label: 'Customers', icon: Users },
      { to: '/orders', label: 'Orders', icon: ShoppingBag },
    ],
  },
  {
    section: 'Marketing',
    items: [
      { to: '/segments', label: 'Segments', icon: Layers },
      { to: '/campaigns/launch', label: 'Launch campaign', icon: Send },
      { to: '/campaigns/history', label: 'Campaign history', icon: History },
    ],
  },
];

export function Logo({ className = '', dark = false }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`}>
      <img src="/favicon.svg" alt="" className="size-8" />
      <span className={`text-lg font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>Crmora</span>
    </Link>
  );
}

function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-slate-950 text-slate-300">
      {/* Soft brand glow behind the logo */}
      <div className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-indigo-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 size-72 rounded-full bg-fuchsia-600/10 blur-3xl" />

      <div className="relative flex h-16 items-center px-5">
        <Logo dark />
      </div>

      <div className="relative px-3">
        <Link
          to="/customers/new"
          onClick={onNavigate}
          className="btn w-full bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-900/40 hover:from-indigo-400 hover:to-violet-400"
        >
          <Plus className="size-4" /> New customer
        </Link>
      </div>

      <nav className="relative mt-6 flex-1 space-y-6 overflow-y-auto px-3">
        {NAV.map((group) => (
          <div key={group.section}>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{group.section}</p>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gradient-to-b from-indigo-400 to-fuchsia-400" />}
                      <Icon className={`size-[18px] ${isActive ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-300'}`} />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {user?.demo && (
        <div className="relative mx-3 mb-3 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs text-amber-100">
          <p className="flex items-center gap-1.5 font-semibold text-amber-200"><FlaskConical className="size-3.5" /> Demo mode</p>
          <p className="mt-1 text-amber-100/80">You're exploring sample data. Feel free to add customers and launch campaigns.</p>
        </div>
      )}

      <div className="relative border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={user?.name} src={user?.picture} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.name || 'Signed in'}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
          <button onClick={logout} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-slate-200" title="Sign out" aria-label="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-slate-950 px-4 lg:hidden">
        <Logo dark />
        <button onClick={() => setOpen(true)} className="rounded-xl p-2 text-slate-300 hover:bg-white/10" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-up shadow-xl">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 z-10 rounded-xl p-2 text-slate-400 hover:bg-white/10" aria-label="Close menu">
              <X className="size-5" />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div key={location.pathname} className="mx-auto max-w-6xl animate-slide-up px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
