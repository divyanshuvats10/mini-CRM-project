import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Users, Inbox } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Avatar, Badge, EmptyState, ErrorState, LoadingBlock, PageHeader, SearchInput, StatCard } from '../components/ui';
import { formatDateTime, formatNumber } from '../utils/format';

const TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'SENT', label: 'Delivered' },
  { key: 'FAILED', label: 'Failed' },
];

export default function CampaignLogs() {
  const { campaignId } = useParams();
  const campaign = useApi(`/api/campaigns/${campaignId}`);
  const logs = useApi(`/api/campaigns/${campaignId}/logs`);
  const [tab, setTab] = useState('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (logs.data || []).filter(
      (l) =>
        (tab === 'ALL' || l.status === tab) &&
        (!q || l.customerId?.name?.toLowerCase().includes(q) || l.customerId?.email?.toLowerCase().includes(q))
    );
  }, [logs.data, tab, query]);

  if (campaign.loading) return <LoadingBlock label="Loading campaign…" />;
  if (campaign.error) return <div className="card"><ErrorState message={campaign.error} onRetry={campaign.reload} /></div>;

  const c = campaign.data;
  const total = c.stats.sent + c.stats.failed;
  const counts = { ALL: logs.data?.length || 0, SENT: c.stats.sent, FAILED: c.stats.failed };

  return (
    <>
      <PageHeader
        back={{ to: '/campaigns/history', label: 'Campaign history' }}
        title={c.name}
        description={`Sent ${formatDateTime(c.createdAt)} to ${c.segmentId?.name || 'a deleted segment'}`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Audience" icon={Users} tone="indigo" value={formatNumber(c.stats.audienceSize)} />
        <StatCard label="Delivered" icon={CheckCircle2} tone="emerald" value={formatNumber(c.stats.sent)} hint={total ? `${Math.round((c.stats.sent / total) * 100)}% delivery rate` : undefined} />
        <StatCard label="Failed" icon={XCircle} tone="amber" value={formatNumber(c.stats.failed)} />
      </div>

      <div className="card mt-6 p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Message template</p>
        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{c.message}</p>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {t.label} <span className="ml-1 tabular-nums text-slate-400">{counts[t.key]}</span>
              </button>
            ))}
          </div>
          <SearchInput value={query} onChange={setQuery} placeholder="Search recipients" />
        </div>

        {logs.loading ? (
          <LoadingBlock label="Loading delivery log…" />
        ) : logs.error ? (
          <ErrorState message={logs.error} onRetry={logs.reload} />
        ) : !filtered.length ? (
          <EmptyState icon={Inbox} title="Nothing here" description="No messages match this filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-50/60">
                <tr>
                  <th className="table-head">Recipient</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Message</th>
                  <th className="table-head">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l) => (
                  <tr key={l._id} className="hover:bg-slate-50">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <Avatar name={l.customerId?.name} size="size-8" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{l.customerId?.name || 'Deleted customer'}</p>
                          <p className="truncate text-xs text-slate-500">{l.customerId?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      {l.status === 'SENT' ? (
                        <Badge color="green"><CheckCircle2 className="size-3" /> Delivered</Badge>
                      ) : (
                        <Badge color="red"><XCircle className="size-3" /> Failed</Badge>
                      )}
                    </td>
                    <td className="table-cell max-w-md"><p className="line-clamp-2 text-slate-600">{l.message}</p></td>
                    <td className="table-cell whitespace-nowrap text-xs text-slate-500">{formatDateTime(l.sentAt)}</td>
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
