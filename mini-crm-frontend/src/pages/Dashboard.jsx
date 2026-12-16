import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, ShoppingBag, Layers, Send, IndianRupee, ArrowUpRight, Sparkles, UserPlus, PackagePlus, Megaphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { Avatar, Badge, ErrorState, PageHeader, ProgressBar, StatCard } from '../components/ui';
import { formatCompactCurrency, formatCurrency, formatDate, formatNumber, timeAgo } from '../utils/format';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function RevenueChart({ data }) {
  const [hover, setHover] = useState(null);
  // Fill in the last 30 days so gaps show as empty bars.
  const days = useMemo(() => {
    const byDate = Object.fromEntries((data || []).map((d) => [d.date, d]));
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      const key = d.toISOString().slice(0, 10);
      return { date: key, total: byDate[key]?.total || 0, count: byDate[key]?.count || 0 };
    });
  }, [data]);
  const max = Math.max(...days.map((d) => d.total), 1);
  const total = days.reduce((s, d) => s + d.total, 0);
  const shown = hover ?? null;

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">Revenue · last 30 days</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {shown ? formatCurrency(shown.total) : formatCurrency(total)}
          </p>
          <p className="mt-0.5 h-4 text-xs text-slate-500">
            {shown ? `${formatDate(shown.date)} · ${shown.count} order${shown.count === 1 ? '' : 's'}` : 'Hover a bar for daily detail'}
          </p>
        </div>
        <Link to="/orders" className="btn-ghost -mr-2 -mt-1 text-xs">
          All orders <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      <div className="mt-6 flex h-40 items-end gap-[3px]" onMouseLeave={() => setHover(null)}>
        {days.map((d) => (
          <div key={d.date} className="group flex h-full flex-1 items-end" onMouseEnter={() => setHover(d)}>
            <div
              className={`w-full rounded-t-[4px] transition-colors ${
                d.total ? (hover?.date === d.date ? 'bg-indigo-600' : 'bg-indigo-400/80 group-hover:bg-indigo-500') : 'bg-slate-100'
              }`}
              style={{ height: d.total ? `${Math.max(6, (d.total / max) * 100)}%` : '4px' }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-400">
        <span>{formatDate(days[0].date, { day: 'numeric', month: 'short' })}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

const ACTIONS = [
  { to: '/customers/new', label: 'Add customer', icon: UserPlus, color: 'bg-sky-50 text-sky-600' },
  { to: '/orders/new', label: 'Record order', icon: PackagePlus, color: 'bg-emerald-50 text-emerald-600' },
  { to: '/segments/create', label: 'Build segment', icon: Sparkles, color: 'bg-violet-50 text-violet-600' },
  { to: '/campaigns/launch', label: 'Launch campaign', icon: Megaphone, color: 'bg-amber-50 text-amber-600' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi('/api/stats');
  const firstName = user?.name?.split(' ')[0];
  const deliveryRate = data && data.messages.sent + data.messages.failed > 0
    ? data.messages.sent / (data.messages.sent + data.messages.failed)
    : null;

  return (
    <>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        description="Here's what's happening with your customers."
        actions={
          <Link to="/campaigns/launch" className="btn-primary">
            <Send className="size-4" /> New campaign
          </Link>
        }
      />

      {error ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Customers" icon={Users} tone="sky" loading={loading} value={formatNumber(data?.counts.customers)} />
            <StatCard label="Lifetime revenue" icon={IndianRupee} tone="emerald" loading={loading} value={formatCompactCurrency(data?.revenue)} hint={data && `${formatNumber(data.counts.orders)} orders`} />
            <StatCard label="Segments" icon={Layers} tone="violet" loading={loading} value={formatNumber(data?.counts.segments)} />
            <StatCard
              label="Campaigns"
              icon={Send}
              tone="amber"
              loading={loading}
              value={formatNumber(data?.counts.campaigns)}
              hint={deliveryRate !== null ? `${Math.round(deliveryRate * 100)}% delivery rate` : data && 'No messages sent yet'}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {loading ? <div className="card h-[292px] animate-pulse bg-slate-50" /> : <RevenueChart data={data?.revenueByDay} />}
            </div>
            <div className="card p-6">
              <p className="text-sm font-semibold text-slate-900">Quick actions</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {ACTIONS.map(({ to, label, icon: Icon, color }) => (
                  <Link key={to} to={to} className="group rounded-xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-900/5">
                    <div className={`grid size-9 place-items-center rounded-lg ${color}`}>
                      <Icon className="size-[18px]" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-700 group-hover:text-slate-900">{label}</p>
                  </Link>
                ))}
              </div>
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
                {!loading && !data?.recentCampaigns.length && (
                  <p className="px-6 py-10 text-center text-sm text-slate-500">No campaigns yet. Launch your first one to see results here.</p>
                )}
                {data?.recentCampaigns.map((c) => {
                  const total = c.stats.sent + c.stats.failed;
                  return (
                    <Link key={c._id} to={`/campaigns/${c._id}/logs`} className="flex items-center gap-4 px-6 py-3.5 transition hover:bg-slate-50">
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
                {!loading && !data?.topCustomers.length && (
                  <p className="px-6 py-10 text-center text-sm text-slate-500">No customers yet.</p>
                )}
                {data?.topCustomers.map((c, i) => (
                  <Link key={c._id} to={`/customers/${c._id}`} className="flex items-center gap-3 px-6 py-3 transition hover:bg-slate-50">
                    <span className="w-4 text-xs font-semibold text-slate-400">{i + 1}</span>
                    <Avatar name={c.name} size="size-8" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                      <p className="truncate text-xs text-slate-500">{c.email}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(c.totalSpend)}</p>
                      <Badge color="slate">{c.visits} visits</Badge>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
