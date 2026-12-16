import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Users, ChevronRight, Download } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Avatar, EmptyState, ErrorState, LoadingBlock, PageHeader, SearchInput, TierBadge } from '../components/ui';
import { formatCurrency, formatDate, formatNumber, timeAgo } from '../utils/format';
import { TIERS, TIER_ORDER } from '../utils/tiers';
import { downloadCsv } from '../utils/csv';

const SORTS = {
  recent: { label: 'Newest', fn: () => 0 },
  spend: { label: 'Top spenders', fn: (a, b) => (b.totalSpend || 0) - (a.totalSpend || 0) },
  active: { label: 'Recently active', fn: (a, b) => new Date(b.lastActive || 0) - new Date(a.lastActive || 0) },
  name: { label: 'Name A–Z', fn: (a, b) => (a.name || '').localeCompare(b.name || '') },
};


export default function Customers() {
  const { data, error, loading, reload } = useApi('/api/customers');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tier = TIERS[params.get('tier')] ? params.get('tier') : 'all';
  const setTier = (t) => setParams(t === 'all' ? {} : { tier: t }, { replace: true });

  const tierCounts = useMemo(
    () => (data || []).reduce((acc, c) => ({ ...acc, [c.tier]: (acc[c.tier] || 0) + 1 }), {}),
    [data]
  );

  const customers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data || []).filter(
      (c) => (tier === 'all' || c.tier === tier) && (!q || c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q))
    );
    return [...list].sort(SORTS[sort].fn);
  }, [data, query, sort, tier]);

  const exportCsv = () =>
    downloadCsv(`crmora-customers-${new Date().toISOString().slice(0, 10)}.csv`, [
      { header: 'Name', value: (c) => c.name },
      { header: 'Email', value: (c) => c.email },
      { header: 'Tier', value: (c) => TIERS[c.tier]?.label || '' },
      { header: 'Total spend (INR)', value: (c) => c.totalSpend },
      { header: 'Visits', value: (c) => c.visits },
      { header: 'Last active', value: (c) => formatDate(c.lastActive) },
      { header: 'Customer since', value: (c) => formatDate(c.createdAt) },
    ], customers);

  return (
    <>
      <PageHeader
        title="Customers"
        description={data ? `${formatNumber(data.length)} customers in your CRM` : 'Everyone who has bought from you'}
        actions={
          <>
            {customers.length > 0 && (
              <button onClick={exportCsv} className="btn-secondary"><Download className="size-4" /> Export CSV</button>
            )}
            <Link to="/customers/new" className="btn-primary"><Plus className="size-4" /> Add customer</Link>
          </>
        }
      />

      {data?.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by tier">
          {['all', ...TIER_ORDER].map((t) => {
            const on = tier === t;
            const count = t === 'all' ? data.length : tierCounts[t] || 0;
            return (
              <button
                key={t}
                onClick={() => setTier(t)}
                aria-pressed={on}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition ${
                  on ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300 hover:text-slate-900'
                }`}
              >
                {t !== 'all' && <span className={`size-2 rounded-full ${TIERS[t].dot}`} />}
                {t === 'all' ? 'All' : TIERS[t].label}
                <span className={`rounded-full px-1.5 text-xs tabular-nums ${on ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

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
          <p className="px-6 py-14 text-center text-sm text-slate-500">
            {query ? <>No customers match “{query}”{tier !== 'all' && ` in ${TIERS[tier].label}`}.</> : `No ${TIERS[tier]?.label ?? ''} customers right now.`}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-50/60">
                <tr>
                  <th className="table-head">Customer</th>
                  <th className="table-head">Tier</th>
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
                    <td className="table-cell"><TierBadge tier={c.tier} /></td>
                    <td className="table-cell text-right font-medium tabular-nums text-slate-900">{formatCurrency(c.totalSpend)}</td>
                    <td className="table-cell text-right tabular-nums">{formatNumber(c.visits)}</td>
                    <td className="table-cell">
                      <span className="whitespace-nowrap text-sm text-slate-500">{timeAgo(c.lastActive)}</span>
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
