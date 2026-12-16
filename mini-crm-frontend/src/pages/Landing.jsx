import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Sparkles, Layers, Send, Zap, ShieldCheck, BarChart3, PlayCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../utils/api';
import { Logo } from '../components/Layout';
import { Spinner } from '../components/ui';

const FEATURES = [
  { icon: Sparkles, title: 'AI segmentation', text: 'Describe an audience in plain English and get precise filter rules instantly.' },
  { icon: Send, title: 'Personalised campaigns', text: 'Generate on-brand messages with each customer’s name filled in.' },
  { icon: BarChart3, title: 'Delivery insights', text: 'Track sent and failed messages for every campaign, per customer.' },
  { icon: Zap, title: 'Real-time ingestion', text: 'Customers and orders stream through Redis, so the UI never waits.' },
];

export default function Landing() {
  const { user, login, loginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, from, navigate]);

  const onSuccess = async ({ credential }) => {
    setSigningIn(true);
    setError('');
    try {
      await login(credential);
    } catch (err) {
      setError(errorMessage(err, 'Sign-in failed. Please try again.'));
    } finally {
      setSigningIn(false);
    }
  };

  const onDemo = async () => {
    setSigningIn(true);
    setError('');
    try {
      await loginDemo();
    } catch (err) {
      setError(errorMessage(err, 'Could not open the demo. Please try again.'));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-white">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(99,102,241,0.18),transparent)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,#000_40%,transparent_100%)]" />

      <header className="relative mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
        <Logo />
        <a href="https://github.com/divyanshuvats10/mini-CRM-project" target="_blank" rel="noreferrer" className="btn-ghost">
          GitHub
        </a>
      </header>

      <main className="relative mx-auto grid max-w-6xl items-center gap-16 px-6 pb-20 pt-8 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
        <section className="animate-slide-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="size-3.5" /> Powered by Google Gemini
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Know your customers.
            <br />
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
              Reach the right ones.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            Crmora is a lightweight CRM that turns plain-English audience descriptions into segments and launches
            personalised campaigns in seconds.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                  <Icon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{title}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="animate-slide-up [animation-delay:120ms]">
          <div className="card relative mx-auto max-w-md p-8 shadow-xl shadow-indigo-900/5 sm:p-10">
            <div className="absolute -top-px left-10 right-10 h-px bg-gradient-to-r from-transparent via-indigo-500 to-transparent" />
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Layers className="size-6" />
            </div>
            <h2 className="mt-5 text-center text-2xl font-bold tracking-tight text-slate-900">Welcome to Crmora</h2>
            <p className="mt-2 text-center text-sm text-slate-500">Sign in to open your dashboard, or explore a live demo.</p>

            <button onClick={onDemo} disabled={signingIn} className="btn-ai mt-8 w-full py-3">
              <PlayCircle className="size-4" /> Explore the live demo
            </button>
            <p className="mt-2 text-center text-xs text-slate-400">No account needed · sample data included</p>

            <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
            </div>

            <div className="flex min-h-11 justify-center">
              {signingIn ? (
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Spinner /> Signing you in…
                </div>
              ) : (
                <GoogleLogin
                  onSuccess={onSuccess}
                  onError={() => setError('Google sign-in was cancelled or failed.')}
                  shape="pill"
                  size="large"
                  text="continue_with"
                  width="300"
                />
              )}
            </div>

            {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-center text-sm text-rose-700">{error}</p>}

            <div className="mt-8 flex items-center justify-center gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500">
              <ShieldCheck className="size-4 text-emerald-500" /> Secure sign-in with your Google account
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            First load can take ~30 seconds while the free server wakes up.
          </p>
        </section>
      </main>
    </div>
  );
}
