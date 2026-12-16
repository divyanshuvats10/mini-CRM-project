import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PackagePlus, Plus, X } from 'lucide-react';
import api, { errorMessage } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { Field, PageHeader, Spinner } from '../components/ui';
import { todayISO } from '../utils/format';

export default function NewOrder() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ customerEmail: params.get('email') || '', amount: '', date: todayISO() });
  const [items, setItems] = useState([]);
  const [item, setItem] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { data: customers } = useApi('/api/customers');
  const toast = useToast();
  const navigate = useNavigate();

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const addItem = () => {
    const v = item.trim();
    if (v) setItems((list) => [...list, v]);
    setItem('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const pending = item.trim() ? [...items, item.trim()] : items;
      await api.post('/api/orders', { ...form, amount: Number(form.amount), items: pending });
      toast.success('Order recorded', "The customer's spend and visits will update in a moment.");
      navigate('/orders');
    } catch (err) {
      setError(errorMessage(err, 'Could not record the order.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back={{ to: '/orders', label: 'Orders' }} title="Record order" description="Log a purchase against an existing customer." />

      <form onSubmit={submit} className="card">
        <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <div className="sm:col-span-2">
            <Field label="Customer email" htmlFor="customerEmail" hint="Start typing to pick from your customers">
              <input id="customerEmail" name="customerEmail" type="email" list="customer-emails" value={form.customerEmail} onChange={set} className="input" placeholder="priya@example.com" required autoFocus={!form.customerEmail} />
              <datalist id="customer-emails">
                {customers?.map((c) => <option key={c._id} value={c.email}>{c.name}</option>)}
              </datalist>
            </Field>
          </div>
          <Field label="Amount (₹)" htmlFor="amount">
            <input id="amount" name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" value={form.amount} onChange={set} onWheel={(e) => e.currentTarget.blur()} className="input" placeholder="1499" required />
          </Field>
          <Field label="Order date" htmlFor="date">
            <input id="date" name="date" type="date" max={todayISO()} value={form.date} onChange={set} className="input" required />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Items" htmlFor="item" hint="Press Enter to add each item">
              <div className="flex gap-2">
                <input
                  id="item"
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addItem();
                    }
                  }}
                  className="input"
                  placeholder="e.g. Running shoes"
                />
                <button type="button" onClick={addItem} className="btn-secondary px-3" aria-label="Add item"><Plus className="size-4" /></button>
              </div>
            </Field>
            {items.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {items.map((it, i) => (
                  <span key={i} className="inline-flex items-center gap-1 rounded-full bg-indigo-50 py-1 pl-3 pr-1.5 text-sm text-indigo-700 ring-1 ring-inset ring-indigo-600/10">
                    {it}
                    <button type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="rounded-full p-0.5 hover:bg-indigo-100" aria-label={`Remove ${it}`}>
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {error && <p className="mx-6 mb-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-8">{error}</p>}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
          <Link to="/orders" className="btn-ghost">Cancel</Link>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Spinner className="size-4 text-white" /> : <PackagePlus className="size-4" />} Record order
          </button>
        </div>
      </form>
    </div>
  );
}
