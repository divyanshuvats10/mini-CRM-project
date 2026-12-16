import { Link, useParams } from 'react-router-dom';
import { Mail, ShoppingBag, PackagePlus, IndianRupee, Footprints, CalendarClock } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Avatar, EmptyState, ErrorState, LoadingBlock, PageHeader, StatCard } from '../components/ui';
import { formatCurrency, formatDate, formatNumber, timeAgo } from '../utils/format';

function CustomerOrders({ email }) {
  const { data, error, loading, reload } = useApi(`/api/orders/by-email/${encodeURIComponent(email)}`);
  if (loading) return <LoadingBlock label="Loading orders…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="No orders yet"
        description="Orders recorded for this customer will appear here."
        action={<Link to={`/orders/new?email=${encodeURIComponent(email)}`} className="btn-secondary"><PackagePlus className="size-4" /> Record order</Link>}
      />
    );
  }
  return (
    <ul className="divide-y divide-slate-100">
      {data.map((o) => (
        <li key={o._id}>
          <Link to={`/orders/${o._id}`} className="flex items-center gap-4 px-6 py-3.5 transition hover:bg-slate-50">
            <div className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><ShoppingBag className="size-4" /></div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{o.items?.length ? o.items.join(', ') : 'Order'}</p>
              <p className="text-xs text-slate-500">{formatDate(o.date)}</p>
            </div>
            <p className="text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(o.amount)}</p>
          </Link>
        </li>
      ))}
    </ul>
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
            {c.name}
          </span>
        }
        actions={
          <>
            <a href={`mailto:${c.email}`} className="btn-secondary"><Mail className="size-4" /> Email</a>
            <Link to={`/orders/new?email=${encodeURIComponent(c.email)}`} className="btn-primary"><PackagePlus className="size-4" /> Record order</Link>
          </>
        }
      />
      <p className="-mt-6 mb-8 text-sm text-slate-500 sm:pl-16">{c.email} · customer since {formatDate(c.createdAt)}</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total spend" icon={IndianRupee} tone="emerald" value={formatCurrency(c.totalSpend)} />
        <StatCard label="Visits" icon={Footprints} tone="sky" value={formatNumber(c.visits)} />
        <StatCard label="Last active" icon={CalendarClock} tone="violet" value={timeAgo(c.lastActive)} hint={formatDate(c.lastActive)} />
      </div>

      <div className="card mt-6">
        <p className="px-6 pt-5 text-sm font-semibold text-slate-900">Order history</p>
        <div className="mt-2">
          <CustomerOrders email={c.email} />
        </div>
      </div>
    </>
  );
}
