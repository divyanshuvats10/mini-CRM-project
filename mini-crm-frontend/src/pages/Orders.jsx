import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ShoppingBag, ChevronRight } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { EmptyState, ErrorState, LoadingBlock, PageHeader, SearchInput, StatCard } from '../components/ui';
import { formatCurrency, formatDate, formatNumber } from '../utils/format';

export default function Orders() {
  const { data, error, loading, reload } = useApi('/api/orders');
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const orders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter(
      (o) => !q || o.customerEmail?.includes(q) || o.items?.some((i) => i.toLowerCase().includes(q))
    );
  }, [data, query]);

  const total = (data || []).reduce((s, o) => s + (o.amount || 0), 0);

  return (
    <>
      <PageHeader
        title="Orders"
        description="Every purchase recorded in Crmora"
        actions={<Link to="/orders/new" className="btn-primary"><Plus className="size-4" /> Record order</Link>}
      />

      {data?.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Orders" value={formatNumber(data.length)} />
          <StatCard label="Revenue" value={formatCurrency(total)} />
          <StatCard label="Average order" value={formatCurrency(total / data.length)} />
        </div>
      )}

      <div className="card overflow-hidden">
        {data?.length > 0 && (
          <div className="border-b border-slate-100 p-4">
            <SearchInput value={query} onChange={setQuery} placeholder="Search by email or item" />
          </div>
        )}
        {loading ? (
          <LoadingBlock label="Loading orders…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data.length ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders yet"
            description="Record an order and the customer's spend and visits update automatically."
            action={<Link to="/orders/new" className="btn-primary"><Plus className="size-4" /> Record order</Link>}
          />
        ) : !orders.length ? (
          <p className="px-6 py-14 text-center text-sm text-slate-500">No orders match “{query}”.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-50/60">
                <tr>
                  <th className="table-head">Customer</th>
                  <th className="table-head">Items</th>
                  <th className="table-head">Date</th>
                  <th className="table-head text-right">Amount</th>
                  <th className="table-head"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o._id} onClick={() => navigate(`/orders/${o._id}`)} className="group cursor-pointer transition hover:bg-slate-50">
                    <td className="table-cell font-medium text-slate-900">
                      <Link to={`/orders/${o._id}`} onClick={(e) => e.stopPropagation()} className="hover:text-indigo-600">{o.customerEmail}</Link>
                    </td>
                    <td className="table-cell max-w-xs">
                      <p className="truncate text-slate-600">{o.items?.length ? o.items.join(', ') : <span className="text-slate-400">—</span>}</p>
                    </td>
                    <td className="table-cell whitespace-nowrap text-slate-500">{formatDate(o.date)}</td>
                    <td className="table-cell text-right font-semibold tabular-nums text-slate-900">{formatCurrency(o.amount)}</td>
                    <td className="table-cell w-10 text-right">
                      <ChevronRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
