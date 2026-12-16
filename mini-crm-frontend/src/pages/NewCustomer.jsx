import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import api, { errorMessage } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { Field, PageHeader, Spinner } from '../components/ui';
import { todayISO } from '../utils/format';

const EMPTY = { name: '', email: '', totalSpend: '', visits: '', lastActive: '' };

export default function NewCustomer() {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e, addAnother) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/api/customers', {
        ...form,
        totalSpend: Number(form.totalSpend) || 0,
        visits: Number(form.visits) || 0,
      });
      toast.success('Customer added', `${form.name} will appear in your list in a moment.`);
      if (addAnother) setForm(EMPTY);
      else navigate('/customers');
    } catch (err) {
      setError(errorMessage(err, 'Could not add the customer.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back={{ to: '/customers', label: 'Customers' }} title="Add customer" description="Create a new customer profile. Spend and visits update automatically as orders come in." />

      <form onSubmit={(e) => submit(e, false)} className="card">
        <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <div className="sm:col-span-2">
            <Field label="Full name" htmlFor="name">
              <input id="name" name="name" value={form.name} onChange={set} className="input" placeholder="Priya Sharma" required autoFocus />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Email" htmlFor="email">
              <input id="email" name="email" type="email" value={form.email} onChange={set} className="input" placeholder="priya@example.com" required />
            </Field>
          </div>
          <Field label="Total spend so far (₹)" htmlFor="totalSpend" hint="Optional, for customers you're importing">
            <input id="totalSpend" name="totalSpend" type="number" min="0" step="0.01" inputMode="decimal" value={form.totalSpend} onChange={set} onWheel={(e) => e.currentTarget.blur()} className="input" placeholder="0" />
          </Field>
          <Field label="Visits so far" htmlFor="visits">
            <input id="visits" name="visits" type="number" min="0" step="1" inputMode="numeric" value={form.visits} onChange={set} onWheel={(e) => e.currentTarget.blur()} className="input" placeholder="0" />
          </Field>
          <Field label="Last active" htmlFor="lastActive" hint="Leave empty for today">
            <input id="lastActive" name="lastActive" type="date" max={todayISO()} value={form.lastActive} onChange={set} className="input" />
          </Field>
        </div>

        {error && <p className="mx-6 mb-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-8">{error}</p>}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
          <Link to="/customers" className="btn-ghost">Cancel</Link>
          <button type="button" disabled={saving} onClick={(e) => e.currentTarget.form.reportValidity() && submit(e, true)} className="btn-secondary">
            Save & add another
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Spinner className="size-4 text-white" /> : <UserPlus className="size-4" />} Add customer
          </button>
        </div>
      </form>
    </div>
  );
}
