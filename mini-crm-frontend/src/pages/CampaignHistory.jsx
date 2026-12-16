import { Link } from 'react-router-dom';
import { History, Send, ChevronRight, Users } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Badge, EmptyState, ErrorState, LoadingBlock, PageHeader, ProgressBar } from '../components/ui';
import { formatDateTime, formatNumber } from '../utils/format';

function rateBadge(rate) {
  if (rate == null) return <Badge>No recipients</Badge>;
  const pct = `${Math.round(rate * 100)}%`;
  if (rate >= 0.9) return <Badge color="green">{pct} delivered</Badge>;
  if (rate >= 0.7) return <Badge color="amber">{pct} delivered</Badge>;
  return <Badge color="red">{pct} delivered</Badge>;
}

export default function CampaignHistory() {
  const { data, error, loading, reload } = useApi('/api/campaigns');

  return (
    <>
      <PageHeader
        title="Campaign history"
        description="Every campaign you've sent, newest first"
        actions={<Link to="/campaigns/launch" className="btn-primary"><Send className="size-4" /> New campaign</Link>}
      />

      {loading ? (
        <LoadingBlock label="Loading campaigns…" />
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : !data.length ? (
        <div className="card">
          <EmptyState icon={History} title="No campaigns yet" description="Launched campaigns and their delivery results show up here." action={<Link to="/campaigns/launch" className="btn-primary"><Send className="size-4" /> Launch campaign</Link>} />
        </div>
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden">
          {data.map((c) => {
            const total = (c.stats?.sent || 0) + (c.stats?.failed || 0);
            const rate = total ? c.stats.sent / total : null;
            return (
              <Link key={c._id} to={`/campaigns/${c._id}/logs`} className="group flex flex-col gap-4 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-center">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600"><Send className="size-[18px]" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    {rateBadge(rate)}
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-slate-500">{c.message}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{c.segmentId?.name || 'Deleted segment'}</span>
                    <span>{formatDateTime(c.createdAt)}</span>
                  </p>
                </div>
                <div className="w-full sm:w-44">
                  <ProgressBar value={rate} />
                  <div className="mt-1.5 flex justify-between text-xs tabular-nums text-slate-500">
                    <span>{formatNumber(c.stats?.sent)} sent</span>
                    <span className={c.stats?.failed ? 'text-rose-500' : ''}>{formatNumber(c.stats?.failed)} failed</span>
                  </div>
                </div>
                <ChevronRight className="hidden size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 sm:block" />
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
