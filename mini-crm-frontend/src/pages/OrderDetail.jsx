import { Link, useParams } from 'react-router-dom';
import { Package, User } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { ErrorState, LoadingBlock, PageHeader } from '../components/ui';
import { formatCurrency, formatDate } from '../utils/format';

function CustomerCard({ email }) {
  const { data: c } = useApi(`/api/customers/by-email/${encodeURIComponent(email)}`);
  if (!c) return <p className="mt-2 text-sm text-slate-700">{email}</p>;
  return (
    <Link to={`/customers/${c._id}`} className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/40">
      <div className="grid size-9 place-items-center rounded-full bg-indigo-50 text-indigo-600"><User className="size-4" /></div>
      <div>
        <p className="text-sm font-medium text-slate-900">{c.name}</p>
        <p className="text-xs text-slate-500">{email}</p>
      </div>
    </Link>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const { data: o, error, loading, reload } = useApi(`/api/orders/${id}`);

  if (loading) return <LoadingBlock label="Loading order…" />;
  if (error) return <div className="card"><ErrorState message={error} onRetry={reload} /></div>;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back={{ to: '/orders', label: 'Orders' }} title={`Order #${o._id.slice(-6).toUpperCase()}`} description={`Placed ${formatDate(o.date, { dateStyle: 'full' })}`} />

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-6 text-white sm:px-8">
          <div>
            <p className="text-sm text-indigo-100">Order total</p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatCurrency(o.amount)}</p>
          </div>
          <Package className="size-10 text-white/30" />
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Customer</p>
          <CustomerCard email={o.customerEmail} />

          <p className="mt-8 text-xs font-semibold uppercase tracking-wide text-slate-400">Items</p>
          {o.items?.length ? (
            <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {o.items.map((item, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3 text-sm text-slate-700">
                  <span className="grid size-6 place-items-center rounded-md bg-slate-100 text-xs font-semibold text-slate-500">{i + 1}</span>
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No items were listed for this order.</p>
          )}
        </div>
      </div>
    </div>
  );
}
