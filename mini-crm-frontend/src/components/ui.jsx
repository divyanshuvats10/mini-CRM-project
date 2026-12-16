import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Loader2, RotateCw } from 'lucide-react';
import { TIERS } from '../utils/tiers';
import { initials } from '../utils/format';

export function PageHeader({ title, description, actions, back }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link to={back.to} className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-indigo-600">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.7rem]">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Spinner({ className = 'size-5' }) {
  return <Loader2 className={`animate-spin text-indigo-500 ${className}`} />;
}

export function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-sm text-slate-500">
      <Spinner className="size-6" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-500">
        <AlertTriangle className="size-6" />
      </div>
      <p className="max-w-sm text-sm text-slate-600">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary">
          <RotateCw className="size-4" /> Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-500 ring-8 ring-indigo-50/50">
        <Icon className="size-6" />
      </div>
      <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-violet-100 text-violet-700',
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-teal-100 text-teal-700',
];

export function Avatar({ name, src, size = 'size-9' }) {
  if (src) return <img src={src} alt="" referrerPolicy="no-referrer" className={`${size} shrink-0 rounded-full object-cover`} />;
  const hash = [...(name || '?')].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <div className={`${size} grid shrink-0 place-items-center rounded-full text-xs font-semibold ${AVATAR_COLORS[hash % AVATAR_COLORS.length]}`}>
      {initials(name)}
    </div>
  );
}

const BADGE = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/10',
};

export function Badge({ color = 'slate', children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${BADGE[color]}`}>
      {children}
    </span>
  );
}

/** Percentage change from previous to current, shown as a green or red pill. */
export function Delta({ current, previous, invert = false, className = '' }) {
  if (!previous && !current) return null;
  if (!previous) return <span className={`inline-flex items-center rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 ${className}`}>New</span>;
  const pct = ((current - previous) / previous) * 100;
  const up = pct >= 0;
  const good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${good ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'} ${className}`}>
      <Icon className="size-3" />{Math.abs(pct) < 10 ? Math.abs(pct).toFixed(1) : Math.round(Math.abs(pct))}%
    </span>
  );
}

export function StatCard({ label, value, icon: Icon, hint, loading, tone = 'indigo', delta }) {
  const tones = {
    indigo: 'bg-indigo-500/10 text-indigo-600 ring-indigo-500/20',
    violet: 'bg-violet-500/10 text-violet-600 ring-violet-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/20',
    sky: 'bg-sky-500/10 text-sky-600 ring-sky-500/20',
  };
  const glow = {
    indigo: 'from-indigo-500/10', violet: 'from-violet-500/10', emerald: 'from-emerald-500/10', amber: 'from-amber-500/10', sky: 'from-sky-500/10',
  };
  return (
    <div className="card relative overflow-hidden p-5">
      <div className={`pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-gradient-to-br ${glow[tone]} to-transparent blur-2xl`} />
      <div className="relative flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon && (
          <div className={`grid size-9 place-items-center rounded-xl ring-1 ring-inset ${tones[tone]}`}>
            <Icon className="size-[18px]" />
          </div>
        )}
      </div>
      {loading ? (
        <div className="mt-3 h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
      ) : (
        <div className="relative mt-2 flex items-baseline gap-2">
          <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
          {delta && <Delta {...delta} />}
        </div>
      )}
      {hint && <p className="relative mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function TierBadge({ tier, className = '' }) {
  const t = TIERS[tier];
  if (!t) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${t.chip} ${className}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} />{t.label}
    </span>
  );
}

/** A donut chart from [{ key, value, color }]. */
export function Donut({ parts, size = 168, stroke = 22, children }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const shown = parts.filter((p) => p.value > 0);
  const gap = shown.length > 1 ? 2 : 0;
  const arcs = shown.map((p, i) => {
    const start = shown.slice(0, i).reduce((s, q) => s + (q.value / total) * c, 0);
    return { ...p, len: (p.value / total) * c, start };
  });
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
        {arcs.map((p) => (
          <circle
            key={p.key}
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={stroke}
            strokeDasharray={`${Math.max(p.len - gap, 0)} ${c}`} strokeDashoffset={-p.start}
            className="transition-[stroke-dasharray] duration-700"
          />
        ))}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
        </label>
      )}
      {children}
      {error ? <p className="mt-1.5 text-xs text-rose-600">{error}</p> : hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="relative w-full sm:w-72">
      <svg className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-9" />
    </div>
  );
}

/** A thin horizontal bar showing a 0..1 ratio. */
export function ProgressBar({ value, tone = 'bg-emerald-500' }) {
  const pct = Math.max(0, Math.min(1, value || 0)) * 100;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${tone} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}
