import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Users, Check, Wand2 } from 'lucide-react';
import api, { errorMessage } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { Field, PageHeader, Spinner } from '../components/ui';
import RuleBuilder from '../components/RuleBuilder';
import { describeRules, isCompleteRule } from '../utils/rules';
import { formatNumber } from '../utils/format';

const EXAMPLES = [
  'Spent over ₹5,000 but inactive for 3 months',
  'Loyal customers with more than 10 visits',
  'New customers with fewer than 2 visits',
  'Active in the last 30 days and spent over ₹10K',
];

export default function CreateSegment() {
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [rules, setRules] = useState([{ field: 'totalSpend', operator: '>', value: '' }]);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [preview, setPreview] = useState({ count: null, total: null, loading: false });
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const complete = rules.filter(isCompleteRule);
  const rulesKey = JSON.stringify(complete);

  // Live audience preview, debounced.
  useEffect(() => {
    const t = setTimeout(() => {
      setPreview((p) => ({ ...p, loading: true }));
      Promise.all([api.post('/api/segments/preview', { rules: JSON.parse(rulesKey) }), api.get('/api/customers/count')])
        .then(([a, b]) => setPreview({ count: a.data.count, total: b.data.count, loading: false }))
        .catch(() => setPreview({ count: null, total: null, loading: false }));
    }, 400);
    return () => clearTimeout(t);
  }, [rulesKey]);

  const generate = async (text = prompt) => {
    if (!text.trim()) return;
    setPrompt(text);
    setGenerating(true);
    setAiError('');
    try {
      const { data } = await api.post('/api/generate-rules', { prompt: text });
      setRules(data.rules.map((r) => ({ ...r, value: String(r.value) })));
      if (!name.trim()) setName(text.length > 60 ? `${text.slice(0, 57)}…` : text);
    } catch (err) {
      setAiError(errorMessage(err, 'Could not generate rules.'));
    } finally {
      setGenerating(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!complete.length) return toast.error('Add at least one complete rule');
    setSaving(true);
    try {
      const { data } = await api.post('/api/segments', { name, rules: complete, description: describeRules(complete) });
      toast.success('Segment saved', `"${data.name}" is ready for campaigns.`);
      navigate('/segments');
    } catch (err) {
      toast.error('Could not save segment', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const pct = preview.total ? Math.round((preview.count / preview.total) * 100) : 0;

  return (
    <>
      <PageHeader back={{ to: '/segments', label: 'Segments' }} title="Create segment" description="Describe who you want to reach, then fine-tune the rules." />

      <form onSubmit={save} className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* AI */}
          <section className="card relative overflow-hidden p-6">
            <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-fuchsia-200/30 blur-3xl" />
            <div className="flex items-center gap-2">
              <Sparkles className="size-5 text-fuchsia-500" />
              <h2 className="font-semibold text-slate-900">Describe your audience</h2>
            </div>
            <p className="mt-1 text-sm text-slate-500">Write it the way you'd say it. Gemini turns it into rules you can edit.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    generate();
                  }
                }}
                maxLength={500}
                className="input"
                placeholder="e.g. Customers who spent over ₹5,000 and haven't visited in 90 days"
              />
              <button type="button" onClick={() => generate()} disabled={!prompt.trim() || generating} className="btn-ai shrink-0">
                {generating ? <Spinner className="size-4 text-white" /> : <Wand2 className="size-4" />}
                {generating ? 'Thinking…' : 'Generate'}
              </button>
            </div>
            {aiError && <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{aiError}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" disabled={generating} onClick={() => generate(ex)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 transition hover:border-fuchsia-200 hover:bg-fuchsia-50 hover:text-fuchsia-700">
                  {ex}
                </button>
              ))}
            </div>
          </section>

          {/* Rules */}
          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Rules</h2>
            <p className="mt-1 text-sm text-slate-500">Customers must match every rule.</p>
            <div className="mt-4 rounded-2xl bg-slate-50 p-3">
              <RuleBuilder rules={rules} onChange={setRules} />
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <div className="card p-6">
            <Field label="Segment name" htmlFor="seg-name">
              <input id="seg-name" value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="High-value lapsed" required maxLength={80} />
            </Field>

            <div className="mt-6 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 p-5">
              <div className="flex items-center gap-2 text-sm font-medium text-indigo-900">
                <Users className="size-4" /> Audience size
                {preview.loading && <Spinner className="size-3.5" />}
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                {preview.count == null ? '—' : formatNumber(preview.count)}
              </p>
              <p className="text-xs text-slate-500">
                {preview.total != null ? `${pct}% of ${formatNumber(preview.total)} customers` : 'Preview updates as you edit'}
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-indigo-500 transition-[width] duration-500" style={{ width: `${pct}%` }} />
              </div>
            </div>

            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-400">Summary</p>
            <p className="mt-1 text-sm text-slate-700">{describeRules(rules)}</p>

            <button type="submit" disabled={saving || !complete.length} className="btn-primary mt-6 w-full">
              {saving ? <Spinner className="size-4 text-white" /> : <Check className="size-4" />} Save segment
            </button>
            <Link to="/segments" className="btn-ghost mt-2 w-full">Cancel</Link>
          </div>
        </aside>
      </form>
    </>
  );
}
