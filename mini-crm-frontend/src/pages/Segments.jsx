import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Plus, Send, Trash2, Users } from 'lucide-react';
import api, { errorMessage } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorState, LoadingBlock, PageHeader } from '../components/ui';
import { describeRules } from '../utils/rules';
import { formatDate, formatNumber } from '../utils/format';

export default function Segments() {
  const { data, error, loading, reload } = useApi('/api/segments');
  const [deleting, setDeleting] = useState(null);
  const toast = useToast();

  const remove = async (s) => {
    if (!window.confirm(`Delete the segment "${s.name}"? Past campaigns keep their logs.`)) return;
    setDeleting(s._id);
    try {
      await api.delete(`/api/segments/${s._id}`);
      toast.success('Segment deleted');
      reload();
    } catch (err) {
      toast.error('Could not delete segment', errorMessage(err));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Segments"
        description="Reusable audiences, kept up to date as your customer data changes"
        actions={<Link to="/segments/create" className="btn-primary"><Plus className="size-4" /> New segment</Link>}
      />

      {loading ? (
        <LoadingBlock label="Loading segments…" />
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : !data.length ? (
        <div className="card">
          <EmptyState
            icon={Layers}
            title="No segments yet"
            description="Describe an audience in plain English and let AI build the rules for you."
            action={<Link to="/segments/create" className="btn-primary"><Plus className="size-4" /> Create segment</Link>}
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((s) => (
            <div key={s._id} className="card group flex flex-col p-5 transition hover:shadow-md hover:shadow-slate-900/5">
              <div className="flex items-start justify-between gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><Layers className="size-5" /></div>
                <button onClick={() => remove(s)} disabled={deleting === s._id} className="rounded-lg p-1.5 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${s.name}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{s.name}</h3>
              <p className="mt-1 line-clamp-3 flex-1 text-sm text-slate-500">{describeRules(s.rules || [])}</p>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex items-center gap-1.5 text-sm">
                  <Users className="size-4 text-slate-400" />
                  <span className="font-semibold tabular-nums text-slate-900">{s.audienceSize == null ? '—' : formatNumber(s.audienceSize)}</span>
                  <span className="text-slate-500">customers</span>
                </div>
                <Link to={`/campaigns/launch?segment=${s._id}`} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500">
                  <Send className="size-3.5" /> Campaign
                </Link>
              </div>
              <p className="mt-2 text-xs text-slate-400">Created {formatDate(s.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
