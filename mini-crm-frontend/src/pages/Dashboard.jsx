import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, ShoppingBag, Send, IndianRupee, ArrowUpRight, Sparkles, UserPlus, PackagePlus, Megaphone, Receipt, Package,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { Avatar, Donut, ErrorState, ProgressBar, StatCard } from '../components/ui';
import { formatCompactCurrency, formatCurrency, formatDate, formatNumber, timeAgo } from '../utils/format';
import { TIERS } from '../utils/tiers';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** Smooth area chart of daily revenue for the last 30 days, with a hover readout. */
function RevenueChart({ data }) {
  const [hover, setHover] = useState(null);
  const days = useMemo(() => {
    const byDate = Object.fromEntries((data || []).map((d) => [d.date, d]));
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      const key = d.toISOString().slice(0, 10);
      return { date: key, total: byDate[key]?.total || 0, count: byDate[key]?.count || 0 };
    });
  }, [data]);

  const W = 600;
  const H = 180;
  const max = Math.max(...days.map((d) => d.total), 1) * 1.1;
  const x = (i) => (i / (days.length - 1)) * W;
  const y = (v) => H - (v / max) * H;
  const pts = days.map((d, i) => [x(i), y(d.total)]);
  // Catmull-Rom to cubic Bézier for a smooth line.
  const line = pts.reduce((acc, [px, py], i) => {
    if (i === 0) return `M${px},${py}`;
    const [x0, y0] = pts[i - 2] || pts[i - 1];
    const [x1, y1] = pts[i - 1];
    const [x3, y3] = pts[i + 1] || [px, py];
    const c1 = [x1 + (px - x0) / 6, y1 + (py - y0) / 6];
    const c2 = [px - (x3 - x1) / 6, py - (y3 - y1) / 6];
    return `${acc} C${c1[0]},${Math.min(H, c1[1])} ${c2[0]},${Math.min(H, c2[1])} ${px},${py}`;
  }, '');
  const area = `${line} L${W},${H} L0,${H} Z`;
  const total = days.reduce((s, d) => s + d.total, 0);
  const hi = hover != null ? days[hover] : null;

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">Revenue · last 30 days</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{formatCurrency(hi ? hi.total : total)}</p>
          <p className="mt-0.5 h-4 text-xs text-slate-500">
            {hi ? `${formatDate(hi.date)} · ${hi.count} order${hi.count === 1 ? '' : 's'}` : 'Hover the chart for daily detail'}
          </p>
        </div>
        <Link to="/orders" className="btn-ghost -mr-2 -mt-1 text-xs">All orders <ArrowUpRight className="size-3.5" /></Link>
      </div>
      <div className="relative mt-6">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-44 w-full overflow-visible" onMouseLeave={() => setHover(null)}>
          <defs>
            <linearGradient id="rev-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="rev-line" x1="0" x2="1">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#c026d3" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#e2e8f0" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={area} fill="url(#rev-fill)" />
          <path d={line} fill="none" stroke="url(#rev-line)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          {hi && (
            <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="#6366f1" strokeOpacity="0.35" vectorEffect="non-scaling-stroke" />
          )}
          {days.map((d, i) => (
            <rect key={d.date} x={x(i) - W / 60} y="0" width={W / 30} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
          ))}
        </svg>
        {hi && (
          <span
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-600 shadow"
            style={{ left: `${(hover / 29) * 100}%`, top: `${(y(hi.total) / H) * 100}%` }}
          />
        )}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-400">
        <span>{formatDate(days[0].date, { day: 'numeric', month: 'short' })}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

function TierBreakdown({ tiers, total }) {
  const parts = tiers.map((t) => ({ key: t.key, value: t.count, color: TIERS[t.key]?.hex || '#cbd5e1' }));
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">Customer health</p>
        <Link to="/customers" className="text-xs font-medium text-indigo-600 hover:text-indigo-500">Explore</Link>
      </div>
      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row lg:flex-col 2xl:flex-row">
        <Donut parts={parts}>
          <div>
            <p className="text-2xl font-bold tabular-nums text-slate-900">{formatNumber(total)}</p>
            <p className="text-xs text-slate-500">customers</p>
          </div>
        </Donut>
        <ul className="w-full space-y-1.5">
          {tiers.map((t) => (
            <li key={t.key}>
              <Link to={`/customers?tier=${t.key}`} title={t.description} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm transition hover:bg-slate-50">
                <span className={`size-2.5 rounded-full ${TIERS[t.key]?.dot}`} />
                <span className="flex-1 text-slate-600">{t.label}</span>
                <span className="font-semibold tabular-nums text-slate-900">{t.count}</span>
                <span className="w-10 text-right text-xs tabular-nums text-slate-400">{total ? Math.round((t.count / total) * 100) : 0}%</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const ACTIONS = [
  { to: '/customers/new', label: 'Add customer', icon: UserPlus },
  { to: '/orders/new', label: 'Record order', icon: PackagePlus },
  { to: '/segments/create', label: 'Build segment', icon: Sparkles },
  { to: '/campaigns/launch', label: 'Launch campaign', icon: Megaphone },
];

function Hero({ firstName, data }) {
  const rev = data?.period.revenue;
  const atRisk = data?.tiers.find((t) => t.key === 'atRisk')?.count || 0;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-900/15 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-24 size-80 rounded-full bg-white/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-fuchsia-300/20 blur-3xl" />
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]" aria-hidden="true">
        <defs>
          <pattern id="hero-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="white" /></pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-dots)" />
      </svg>

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-100">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{greeting()}{firstName ? `, ${firstName}` : ''}</h1>
          {data && (
            <p className="mt-2 max-w-lg text-sm text-indigo-100">
              You made <span className="font-semibold text-white">{formatCurrency(rev.current)}</span> in the last {data.period.days} days
              {atRisk > 0 && <> and <Link to="/customers?tier=atRisk" className="font-semibold text-white underline decoration-white/40 underline-offset-2 hover:decoration-white">{atRisk} customers are at risk</Link> of drifting away</>}.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {ACTIONS.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2 text-sm font-medium text-white ring-1 ring-inset ring-white/20 backdrop-blur transition hover:bg-white/25">
              <Icon className="size-4" /> {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi('/api/stats');
  const firstName = user?.demo ? null : user?.name?.split(' ')[0];
  const p = data?.period;
  const deliveryRate = data && data.messages.sent + data.messages.failed > 0
    ? data.messages.sent / (data.messages.sent + data.messages.failed)
    : null;

  if (error) return <div className="card"><ErrorState message={error} onRetry={reload} /></div>;

  return (
    <div className="space-y-6">
      <Hero firstName={firstName} data={data} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Revenue (30 days)" icon={IndianRupee} tone="emerald" loading={loading}
          value={formatCompactCurrency(p?.revenue.current)} delta={p && p.revenue}
          hint={data && `${formatCompactCurrency(data.revenue)} lifetime`}
        />
        <StatCard
          label="Orders (30 days)" icon={ShoppingBag} tone="sky" loading={loading}
          value={formatNumber(p?.orders.current)} delta={p && p.orders}
          hint={p && `${formatCurrency(p.averageOrder.current)} average order`}
        />
        <StatCard
          label="New customers" icon={Users} tone="violet" loading={loading}
          value={formatNumber(p?.newCustomers.current)} delta={p && p.newCustomers}
          hint={data && `${formatNumber(data.counts.customers)} in total`}
        />
        <StatCard
          label="Campaigns" icon={Send} tone="amber" loading={loading}
          value={formatNumber(data?.counts.campaigns)}
          hint={deliveryRate !== null ? `${Math.round(deliveryRate * 100)}% delivery rate` : data && 'No messages sent yet'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading ? <div className="card h-[320px] animate-pulse bg-slate-50" /> : <RevenueChart data={data?.revenueByDay} />}
        </div>
        {loading ? <div className="card h-[320px] animate-pulse bg-slate-50" /> : <TierBreakdown tiers={data.tiers} total={data.counts.customers} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between px-6 pt-5">
            <p className="text-sm font-semibold text-slate-900">Latest orders</p>
            <Link to="/orders" className="text-xs font-medium text-indigo-600 hover:text-indigo-500">View all</Link>
          </div>
          <ul className="mt-2 divide-y divide-slate-100">
            {loading && <li className="m-6 h-24 animate-pulse rounded-xl bg-slate-50" />}
            {!loading && !data.recentOrders.length && <li className="px-6 py-10 text-center text-sm text-slate-500">No orders yet.</li>}
            {data?.recentOrders.map((o) => (
              <li key={o._id}>
                <Link to={`/orders/${o._id}`} className="flex items-center gap-3 px-6 py-3 transition hover:bg-slate-50">
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 ring-1 ring-inset ring-emerald-500/20">
                    <Receipt className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{o.customerName || o.customerEmail}</p>
                    <p className="truncate text-xs text-slate-500">{o.items?.length ? o.items.join(', ') : 'Order'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(o.amount)}</p>
                    <p className="text-xs text-slate-400">{timeAgo(o.date)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-6">
          <p className="text-sm font-semibold text-slate-900">Best sellers <span className="font-normal text-slate-400">· 30 days</span></p>
          {loading && <div className="mt-4 h-40 animate-pulse rounded-xl bg-slate-50" />}
          {!loading && !data.topItems.length && <p className="py-10 text-center text-sm text-slate-500">No items sold yet.</p>}
          <ul className="mt-4 space-y-4">
            {data?.topItems.map((item, i) => (
              <li key={item.name}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <Package className="size-4 text-slate-400" /> {item.name}
                  </span>
                  <span className="tabular-nums text-slate-500">{item.count} sold</span>
                </div>
                <ProgressBar
                  value={item.count / data.topItems[0].count}
                  tone={['bg-indigo-500', 'bg-violet-500', 'bg-fuchsia-500', 'bg-sky-500', 'bg-emerald-500'][i]}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="flex items-center justify-between px-6 pt-5">
            <p className="text-sm font-semibold text-slate-900">Recent campaigns</p>
            <Link to="/campaigns/history" className="text-xs font-medium text-indigo-600 hover:text-indigo-500">View all</Link>
          </div>
          <div className="mt-2 divide-y divide-slate-100">
            {loading && <div className="m-6 h-24 animate-pulse rounded-xl bg-slate-50" />}
            {!loading && !data.recentCampaigns.length && (
              <p className="px-6 py-10 text-center text-sm text-slate-500">No campaigns yet. Launch your first one to see results here.</p>
            )}
            {data?.recentCampaigns.map((c) => {
              const total = c.stats.sent + c.stats.failed;
              return (
                <Link key={c._id} to={`/campaigns/${c._id}/logs`} className="flex items-center gap-4 px-6 py-3.5 transition hover:bg-slate-50">
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600 ring-1 ring-inset ring-amber-500/20">
                    <Megaphone className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.segmentId?.name || 'Deleted segment'} · {timeAgo(c.createdAt)}</p>
                  </div>
                  <div className="w-28">
                    <ProgressBar value={total ? c.stats.sent / total : 0} />
                    <p className="mt-1 text-right text-xs tabular-nums text-slate-500">{c.stats.sent}/{total} sent</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between px-6 pt-5">
            <p className="text-sm font-semibold text-slate-900">Top customers</p>
            <Link to="/customers" className="text-xs font-medium text-indigo-600 hover:text-indigo-500">View all</Link>
          </div>
          <div className="mt-2 divide-y divide-slate-100">
            {loading && <div className="m-6 h-24 animate-pulse rounded-xl bg-slate-50" />}
            {!loading && !data.topCustomers.length && <p className="px-6 py-10 text-center text-sm text-slate-500">No customers yet.</p>}
            {data?.topCustomers.map((c, i) => (
              <Link key={c._id} to={`/customers/${c._id}`} className="flex items-center gap-3 px-6 py-3 transition hover:bg-slate-50">
                <span className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-slate-200 text-slate-600' : i === 2 ? 'bg-orange-100 text-orange-700' : 'text-slate-400'}`}>{i + 1}</span>
                <Avatar name={c.name} size="size-8" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                  <p className="truncate text-xs text-slate-500">{c.visits} visits · active {timeAgo(c.lastActive)}</p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(c.totalSpend)}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {p && (
        <p className="text-center text-xs text-slate-400">
          Changes compare the last {p.days} days with the {p.days} days before.
        </p>
      )}
    </div>
  );
}

