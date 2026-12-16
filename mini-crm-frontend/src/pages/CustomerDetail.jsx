import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Mail, PackagePlus, IndianRupee, Footprints, CalendarClock, Receipt, Megaphone, Activity, Calculator,
} from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Avatar, EmptyState, ErrorState, LoadingBlock, PageHeader, StatCard, TierBadge } from '../components/ui';
import { formatCurrency, formatDate, formatDateTime, formatNumber, timeAgo } from '../utils/format';

const TIER_HINT = {
  champion: 'Spends a lot and bought recently. Reward them.',
  loyal: 'Comes back often. Keep them engaged.',
  new: 'Joined in the last 30 days. A good time for a welcome offer.',
  active: 'Bought in the last 60 days.',
  atRisk: 'Quiet for 60–120 days. A win-back message could help.',
  lost: 'No activity for over 120 days.',
};

const FILTERS = [
  { key: 'all', label: 'Everything' },
  { key: 'order', label: 'Orders' },
  { key: 'message', label: 'Messages' },
];

function Timeline({ id, email }) {
  const { data, error, loading, reload } = useApi(`/api/customers/${id}/activity`);
  const [filter, setFilter] = useState('all');
  const events = useMemo(() => (data || []).filter((e) => filter === 'all' || e.type === filter), [data, filter]);

  if (loading) return <LoadingBlock label="Loading activity…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity yet"
        description="Orders and campaign messages for this customer will appear here."
        action={<Link to={`/orders/new?email=${encodeURIComponent(email)}`} className="btn-secondary"><PackagePlus className="size-4" /> Record order</Link>}
      />
    );
  }

  return (
    <>
      <div className="flex gap-1 px-6 pt-3">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${filter === f.key ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <ol className="relative px-6 py-5">
        <span className="absolute bottom-8 left-[42px] top-8 w-px bg-slate-200" aria-hidden="true" />
        {events.map((e) => (
          <li key={`${e.type}-${e.id}`} className="relative flex gap-4 pb-5 last:pb-0">
            {e.type === 'order' ? (
              <div className="z-10 grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-4 ring-white"><Receipt className="size-4" /></div>
            ) : (
              <div className={`z-10 grid size-9 shrink-0 place-items-center rounded-xl ring-4 ring-white ${e.status === 'SENT' ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-600'}`}>
                <Megaphone className="size-4" />
              </div>
            )}
            <div className="min-w-0 flex-1 pt-0.5">
              {e.type === 'order' ? (
                <>
                  <div className="flex items-baseline justify-between gap-3">
                    <Link to={`/orders/${e.id}`} className="truncate text-sm font-medium text-slate-900 hover:text-indigo-600">
                      Ordered {e.items?.length ? e.items.join(', ') : 'items'}
                    </Link>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(e.amount)}</span>
                  </div>
                  <p className="text-xs text-slate-500">{formatDate(e.at)} · {timeAgo(e.at)}</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-slate-900">
                    {e.status === 'SENT' ? 'Received' : 'Failed to deliver'}{' '}
                    {e.campaign ? <Link to={`/campaigns/${e.campaign.id}/logs`} className="text-indigo-600 hover:text-indigo-500">{e.campaign.name}</Link> : 'a campaign'}
                  </p>
                  <p className="mt-1 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">{e.message}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatDateTime(e.at)}</p>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

export default function CustomerDetail() {
  const { id } = useParams();
  const { data: c, error, loading, reload } = useApi(`/api/customers/${id}`);

  if (loading) return <LoadingBlock label="Loading customer…" />;
  if (error) return <div className="card"><ErrorState message={error} onRetry={reload} /></div>;

  return (
    <>
      <PageHeader
        back={{ to: '/customers', label: 'Customers' }}
        title={
          <span className="flex items-center gap-4">
            <Avatar name={c.name} size="size-12 text-base" />
            <span>
              {c.name}
              <span className="mt-1 flex flex-wrap items-center gap-2 text-sm font-normal tracking-normal text-slate-500">
                <TierBadge tier={c.tier} /> {c.email}
              </span>
            </span>
          </span>
        }
        actions={
          <>
            <a href={`mailto:${c.email}`} className="btn-secondary"><Mail className="size-4" /> Email</a>
            <Link to={`/orders/new?email=${encodeURIComponent(c.email)}`} className="btn-primary"><PackagePlus className="size-4" /> Record order</Link>
          </>
        }
      />

      {TIER_HINT[c.tier] && (
        <p className="-mt-4 mb-6 text-sm text-slate-500">
          {TIER_HINT[c.tier]} Customer since {formatDate(c.createdAt)}.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total spend" icon={IndianRupee} tone="emerald" value={formatCurrency(c.totalSpend)} />
        <StatCard label="Visits" icon={Footprints} tone="sky" value={formatNumber(c.visits)} />
        <StatCard label="Average order" icon={Calculator} tone="violet" value={formatCurrency(c.visits ? c.totalSpend / c.visits : 0)} />
        <StatCard label="Last active" icon={CalendarClock} tone="amber" value={timeAgo(c.lastActive)} hint={formatDate(c.lastActive)} />
      </div>

      <div className="card mt-6">
        <p className="px-6 pt-5 text-sm font-semibold text-slate-900">Activity</p>
        <Timeline id={c._id} email={c.email} />
      </div>
    </>
  );
}
