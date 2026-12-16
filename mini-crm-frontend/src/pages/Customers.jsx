import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Users, ChevronRight } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Avatar, Badge, EmptyState, ErrorState, LoadingBlock, PageHeader, SearchInput } from '../components/ui';
import { formatCurrency, formatNumber, timeAgo } from '../utils/format';

const SORTS = {
  recent: { label: 'Newest', fn: () => 0 },
  spend: { label: 'Top spenders', fn: (a, b) => (b.totalSpend || 0) - (a.totalSpend || 0) },
  active: { label: 'Recently active', fn: (a, b) => new Date(b.lastActive || 0) - new Date(a.lastActive || 0) },
  name: { label: 'Name A–Z', fn: (a, b) => (a.name || '').localeCompare(b.name || '') },
};

const DAY = 86400000;
function activityBadge(lastActive) {
  if (!lastActive) return <Badge>Never</Badge>;
  const days = (Date.now() - new Date(lastActive)) / DAY;
  if (days <= 30) return <Badge color="green">Active</Badge>;
  if (days <= 90) return <Badge color="amber">Cooling</Badge>;
  return <Badge color="red">Inactive</Badge>;
}

export default function Customers() {
  const { data, error, loading, reload } = useApi('/api/customers');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const navigate = useNavigate();

  const customers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data || []).filter((c) => !q || c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q));
    return [...list].sort(SORTS[sort].fn);
  }, [data, query, sort]);

  return (
    <>
      <PageHeader
        title="Customers"
        description={data ? `${formatNumber(data.length)} customers in your CRM` : 'Everyone who has bought from you'}
        actions={<Link to="/customers/new" className="btn-primary"><Plus className="size-4" /> Add customer</Link>}
      />

      <div className="card overflow-hidden">
        {data?.length > 0 && (
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput value={query} onChange={setQuery} placeholder="Search by name or email" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input sm:w-48" aria-label="Sort customers">
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        )}

        {loading ? (
          <LoadingBlock label="Loading customers…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data.length ? (
          <EmptyState
            icon={Users}
            title="No customers yet"
            description="Add your first customer to start building segments and campaigns."
            action={<Link to="/customers/new" className="btn-primary"><Plus className="size-4" /> Add customer</Link>}
          />
        ) : !customers.length ? (
          <p className="px-6 py-14 text-center text-sm text-slate-500">No customers match “{query}”.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-50/60">
                <tr>
                  <th className="table-head">Customer</th>
                  <th className="table-head text-right">Total spend</th>
                  <th className="table-head text-right">Visits</th>
                  <th className="table-head">Last active</th>
                  <th className="table-head"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c._id} onClick={() => navigate(`/customers/${c._id}`)} className="group cursor-pointer transition hover:bg-slate-50">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <Avatar name={c.name} />
                        <div className="min-w-0">
                          <Link to={`/customers/${c._id}`} onClick={(e) => e.stopPropagation()} className="block truncate font-medium text-slate-900 hover:text-indigo-600">{c.name}</Link>
                          <p className="truncate text-xs text-slate-500">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell text-right font-medium tabular-nums text-slate-900">{formatCurrency(c.totalSpend)}</td>
                    <td className="table-cell text-right tabular-nums">{formatNumber(c.visits)}</td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        {activityBadge(c.lastActive)}
                        <span className="text-xs text-slate-500">{timeAgo(c.lastActive)}</span>
                      </div>
                    </td>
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
