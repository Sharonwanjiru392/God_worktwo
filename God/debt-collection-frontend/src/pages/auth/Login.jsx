import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Check, Copy, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import logo from '../../images/sharonone.png';

const STYLES = `
@keyframes lg-fade-up { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes lg-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes lg-gradient { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
@keyframes lg-shake { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }

.lg-fade-up { animation: lg-fade-up .55s cubic-bezier(.2, .8, .2, 1) both; animation-delay: var(--d, 0s); }
.lg-float { animation: lg-float 5s ease-in-out infinite; }
.lg-shake { animation: lg-shake .4s ease-in-out; }
.lg-brand-bg {
  background: linear-gradient(135deg, #0f172a, #1e1b4b, #172554, #0f172a);
  background-size: 300% 300%;
  animation: lg-gradient 18s ease infinite;
}

@media (prefers-reduced-motion: reduce) {
  .lg-fade-up, .lg-float, .lg-shake, .lg-brand-bg { animation: none !important; }
}
`;

const inputBase =
  'h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/20 dark:disabled:bg-slate-800/60';

const labelClass = 'mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300';

function Logo() {
  const [failed, setFailed] = useState(false);

  return (
    <div className="lg-float relative mb-7 h-16 w-16">
      <div className="absolute inset-0 rounded-2xl bg-indigo-400/40 blur-xl" />

      <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-white shadow-xl ring-4 ring-white/10 transition-transform duration-300 hover:scale-105">
        {failed ? (
          <ShieldCheck size={30} className="text-slate-900" />
        ) : (
          <img
            src={logo}
            alt="Company logo"
            className="h-11 w-11 object-contain"
            onError={() => setFailed(true)}
          />
        )}
      </div>
    </div>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable; ignore.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
    >
      {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errorKey, setErrorKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaMode, setMfaMode] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaSecret, setMfaSecret] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [notice, setNotice] = useState('');

  const { login, completeLogin } = useAuth();
  const navigate = useNavigate();

  const resetMfa = () => {
    setMfaMode('');
    setMfaCode('');
    setMfaSecret('');
    setSetupToken('');
    setNotice('');
    setError('');
    setPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      if (mfaMode === 'setup') {
        const response = await api.post(
          '/auth/mfa/confirm',
          { code: mfaCode },
          { headers: { Authorization: `Bearer ${setupToken}` } }
        );
        completeLogin(response.data.data);
        navigate('/');
      } else if (mfaMode === 'verify') {
        await login(email, password, mfaCode);
        navigate('/');
      } else {
        const result = await login(email, password);

        if (result?.mfaSetupRequired) {
          // Fetch the secret first so a failed request never leaves an empty setup screen.
          const setup = await api.post(
            '/auth/mfa/setup',
            {},
            { headers: { Authorization: `Bearer ${result.setupToken}` } }
          );

          setSetupToken(result.setupToken);
          setMfaSecret(setup.data.data.secret);
          setMfaMode('setup');
          setNotice('Add this key to your authenticator app, then enter its current six-digit code below.');
          return;
        }

        navigate('/');
      }
    } catch (err) {
      if (err.response?.data?.code === 'MFA_REQUIRED') {
        setMfaMode('verify');
        setNotice('Enter the current six-digit code from your authenticator app.');
        return;
      }

      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Login failed. Please check your email and password.'
      );
      setErrorKey((key) => key + 1);
      if (mfaMode) setMfaCode('');
    } finally {
      setLoading(false);
    }
  };

  const title =
    mfaMode === 'setup' ? 'Secure your account' : mfaMode === 'verify' ? 'Verify it’s you' : 'Welcome back';

  const subtitle = mfaMode ? 'Two-step verification' : 'Sign in to continue to your account.';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 dark:bg-slate-950">
      <style>{STYLES}</style>

      <div className="lg-fade-up flex min-h-[520px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 md:flex-row">
        {/* BRAND PANEL */}
        <div className="lg-brand-bg flex flex-col justify-between p-8 text-white md:w-[40%] md:p-12">
          <div>
            <Logo />

            <h1 className="text-3xl font-bold tracking-tight">
              identity<span className="font-light text-indigo-300">contactcenter</span>
            </h1>

            <p className="mt-2 text-sm text-slate-300">Debt Collection Management Platform</p>

            <div className="my-6 h-0.5 w-10 rounded bg-indigo-400/70" />

            <p className="max-w-xs text-sm leading-7 text-slate-300">
              Manage accounts, agents, campaigns, payments and collections from one place.
            </p>
          </div>

          <p className="mt-10 hidden text-xs text-slate-400 md:block">© {new Date().getFullYear()} CollectPro</p>
        </div>

        {/* FORM PANEL */}
        <div className="flex flex-1 items-center justify-center p-6 sm:p-8 md:p-12">
          <div className="w-full max-w-sm">
            <div className="mb-7">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>

            {error && (
              <div
                key={errorKey}
                role="alert"
                className="lg-shake mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5 dark:border-red-500/30 dark:bg-red-500/10"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {!mfaMode && (
                <>
                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Email address
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      autoComplete="email"
                      autoFocus
                      required
                      disabled={loading}
                      className={inputBase}
                    />
                  </div>

                  <div>
                    <label htmlFor="password" className={labelClass}>
                      Password
                    </label>

                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        required
                        disabled={loading}
                        className={`${inputBase} pr-11`}
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        disabled={loading}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {mfaMode === 'setup' && (
                <div className="space-y-3 rounded-lg border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
                  <p className="text-sm text-indigo-900 dark:text-indigo-100">{notice}</p>

                  <div>
                    <p className="mb-1.5 text-xs font-medium text-indigo-800 dark:text-indigo-200">
                      Authenticator setup key
                    </p>

                    <div className="flex items-center gap-2">
                      <code className="min-w-0 flex-1 break-all rounded-md bg-white p-2.5 font-mono text-xs text-slate-800 dark:bg-slate-900 dark:text-slate-100">
                        {mfaSecret}
                      </code>
                      <CopyButton text={mfaSecret} />
                    </div>
                  </div>

                  <p className="text-xs text-indigo-800 dark:text-indigo-200">
                    The setup key is shown once. Store it in your authenticator app before continuing.
                  </p>
                </div>
              )}

              {mfaMode === 'verify' && notice && (
                <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
                  {notice}
                </p>
              )}

              {mfaMode && (
                <div>
                  <label htmlFor="mfaCode" className={labelClass}>
                    {mfaMode === 'setup' ? 'Current authenticator code' : 'Authenticator code'}
                  </label>

                  <input
                    id="mfaCode"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoFocus
                    required
                    disabled={loading}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className={`${inputBase} text-center text-lg font-semibold tabular-nums tracking-[.5em]`}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:from-indigo-500 hover:to-blue-500 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    {mfaMode ? 'Verifying…' : 'Signing in…'}
                  </>
                ) : mfaMode === 'setup' ? (
                  'Confirm authenticator'
                ) : mfaMode === 'verify' ? (
                  'Verify and sign in'
                ) : (
                  'Sign in'
                )}
              </button>

              {mfaMode && (
                <button
                  type="button"
                  onClick={resetMfa}
                  disabled={loading}
                  className="mx-auto flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:text-white"
                >
                  <ArrowLeft size={13} />
                  Use a different account
                </button>
              )}
            </form>

            <p className="mt-7 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
              <ShieldCheck size={14} className="text-emerald-500" />
              Your connection is secure
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;