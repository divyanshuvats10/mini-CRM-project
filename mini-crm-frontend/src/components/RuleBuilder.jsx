import { Plus, Trash2 } from 'lucide-react';
import { FIELDS, OPERATORS } from '../utils/rules';

export default function RuleBuilder({ rules, onChange }) {
  const update = (i, key, value) => onChange(rules.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const remove = (i) => onChange(rules.filter((_, j) => j !== i));
  const add = () => onChange([...rules, { field: 'totalSpend', operator: '>', value: '' }]);

  return (
    <div className="space-y-3">
      {rules.map((rule, i) => (
        <div key={i} className="flex animate-fade-in flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:flex-nowrap">
          <span className="w-12 shrink-0 text-center text-xs font-semibold uppercase text-slate-400">{i === 0 ? 'Where' : 'And'}</span>
          <select value={rule.field} onChange={(e) => update(i, 'field', e.target.value)} className="input min-w-0 flex-1 sm:max-w-60" aria-label="Field">
            {Object.entries(FIELDS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
          </select>
          <select value={rule.operator} onChange={(e) => update(i, 'operator', e.target.value)} className="input min-w-0 flex-1 sm:max-w-40" aria-label="Operator">
            {OPERATORS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="relative min-w-0 flex-1">
            <input
              type="number"
              min="0"
              inputMode="decimal"
              value={rule.value}
              onChange={(e) => update(i, 'value', e.target.value)}
              onWheel={(e) => e.currentTarget.blur()}
              placeholder={FIELDS[rule.field]?.placeholder}
              className="input pr-14"
              aria-label="Value"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{FIELDS[rule.field]?.unit}</span>
          </div>
          <button type="button" onClick={() => remove(i)} className="btn-danger shrink-0 px-2.5" aria-label="Remove rule">
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={add} className="btn-secondary w-full border-dashed">
        <Plus className="size-4" /> Add rule
      </button>
    </div>
  );
}
