import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Send, Sparkles, Wand2, Layers, Users, Check, MessageSquare } from 'lucide-react';
import api, { errorMessage } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorState, Field, LoadingBlock, PageHeader, Spinner } from '../components/ui';
import { describeRules } from '../utils/rules';
import { formatNumber } from '../utils/format';

export default function LaunchCampaign() {
  const [params] = useSearchParams();
  const segments = useApi('/api/segments');
  const [segmentId, setSegmentId] = useState(params.get('segment') || '');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [objective, setObjective] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [launching, setLaunching] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const selected = segments.data?.find((s) => s._id === segmentId);

  const suggest = async () => {
    setGenerating(true);
    setAiError('');
    try {
      const { data } = await api.post('/api/generate-messages', { objective });
      setSuggestions(data.messages);
    } catch (err) {
      setAiError(errorMessage(err, 'Could not generate messages.'));
    } finally {
      setGenerating(false);
    }
  };

  const launch = async (e) => {
    e.preventDefault();
    if (!segmentId) return toast.error('Choose a segment first');
    setLaunching(true);
    try {
      const { data } = await api.post('/api/campaigns', { name, segmentId, message });
      toast.success('Campaign launched', `${data.sent} of ${data.audienceSize} messages delivered.`);
      navigate(`/campaigns/${data.campaignId}/logs`);
    } catch (err) {
      toast.error('Could not launch campaign', errorMessage(err));
    } finally {
      setLaunching(false);
    }
  };

  if (segments.loading) return <LoadingBlock label="Loading segments…" />;
  if (segments.error) return <div className="card"><ErrorState message={segments.error} onRetry={segments.reload} /></div>;
  if (!segments.data.length) {
    return (
      <>
        <PageHeader title="Launch campaign" />
        <div className="card">
          <EmptyState icon={Layers} title="Create a segment first" description="Campaigns are sent to a segment. Build one in a few seconds with AI." action={<Link to="/segments/create" className="btn-primary">Create segment</Link>} />
        </div>
      </>
    );
  }

  const preview = message.replace(/\{\s*name\s*\}/gi, 'Priya');

  return (
    <>
      <PageHeader title="Launch campaign" description="Pick an audience, write a message, and send it." />

      <form onSubmit={launch} className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-7 place-items-center rounded-full bg-indigo-600 text-xs font-bold text-white">1</span>
              <h2 className="font-semibold text-slate-900">Choose an audience</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {segments.data.map((s) => {
                const active = s._id === segmentId;
                return (
                  <button
                    type="button"
                    key={s._id}
                    onClick={() => setSegmentId(s._id)}
                    className={`relative rounded-xl border p-4 text-left transition ${active ? 'border-indigo-500 bg-indigo-50/50 ring-4 ring-indigo-500/10' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
                  >
                    {active && <Check className="absolute right-3 top-3 size-4 text-indigo-600" />}
                    <p className="pr-6 text-sm font-semibold text-slate-900">{s.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{describeRules(s.rules || [])}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <Users className="size-3.5" /> {s.audienceSize == null ? '—' : formatNumber(s.audienceSize)} customers
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-7 place-items-center rounded-full bg-indigo-600 text-xs font-bold text-white">2</span>
              <h2 className="font-semibold text-slate-900">Write your message</h2>
            </div>

            <div className="mt-4 rounded-2xl border border-fuchsia-100 bg-gradient-to-br from-fuchsia-50/60 to-indigo-50/60 p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-800"><Sparkles className="size-4 text-fuchsia-500" /> Need ideas? Describe the goal.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (objective.trim()) suggest();
                    }
                  }}
                  maxLength={300}
                  className="input"
                  placeholder="e.g. Win back inactive customers with a 15% discount"
                />
                <button type="button" onClick={suggest} disabled={!objective.trim() || generating} className="btn-ai shrink-0">
                  {generating ? <Spinner className="size-4 text-white" /> : <Wand2 className="size-4" />} Suggest
                </button>
              </div>
              {aiError && <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{aiError}</p>}
              {suggestions.length > 0 && (
                <div className="mt-3 space-y-2">
                  {suggestions.map((s, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setMessage(s)}
                      className={`block w-full rounded-xl border bg-white p-3 text-left text-sm transition ${message === s ? 'border-indigo-500 ring-4 ring-indigo-500/10' : 'border-slate-200 hover:border-indigo-300'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="message" className="text-sm font-medium text-slate-700">Message</label>
                <button type="button" onClick={() => setMessage((m) => `${m}{name}`)} className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600 hover:bg-slate-200">
                  + {'{name}'}
                </button>
              </div>
              <textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={1000} required className="input resize-none" placeholder="Hi {name}, we miss you! Here's 15% off your next order." />
              <p className="mt-1.5 flex justify-between text-xs text-slate-500">
                <span>Use {'{name}'} to insert each customer's first name.</span>
                <span className="tabular-nums">{message.length}/1000</span>
              </p>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-10 lg:self-start">
          <div className="card p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-7 place-items-center rounded-full bg-indigo-600 text-xs font-bold text-white">3</span>
              <h2 className="font-semibold text-slate-900">Review & send</h2>
            </div>
            <div className="mt-4">
              <Field label="Campaign name" htmlFor="name">
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Winter win-back" required maxLength={100} />
              </Field>
            </div>

            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-400">Preview</p>
            <div className="mt-2 rounded-2xl bg-slate-100 p-4">
              <div className="flex items-start gap-2">
                <div className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-600 text-white"><MessageSquare className="size-3.5" /></div>
                <div className="rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm">
                  {preview || <span className="text-slate-400">Your message will appear here</span>}
                </div>
              </div>
            </div>

            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">Audience</dt><dd className="text-right font-medium text-slate-900">{selected?.name || '—'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Recipients</dt><dd className="font-medium tabular-nums text-slate-900">{selected?.audienceSize != null ? formatNumber(selected.audienceSize) : '—'}</dd></div>
            </dl>

            <button type="submit" disabled={launching || !segmentId || !message.trim() || !name.trim()} className="btn-primary mt-6 w-full">
              {launching ? <Spinner className="size-4 text-white" /> : <Send className="size-4" />}
              {launching ? 'Sending…' : 'Launch campaign'}
            </button>
            <p className="mt-3 text-center text-xs text-slate-400">Delivery is simulated; no real messages are sent.</p>
          </div>
        </aside>
      </form>
    </>
  );
}
