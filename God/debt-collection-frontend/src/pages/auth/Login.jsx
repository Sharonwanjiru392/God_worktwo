import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Login failed. Please check your email and password.';

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-8">

      <div className="w-full max-w-5xl bg-white border border-slate-200 shadow-xl rounded-xl overflow-hidden flex flex-col md:flex-row min-h-[620px]">

        {/* LEFT BRAND PANEL */}
        <div className="md:w-[42%] bg-slate-900 text-white p-10 md:p-12 flex flex-col justify-between">

          <div>
            {/* Logo */}
            <div className="w-12 h-12 bg-white text-slate-900 rounded-md flex items-center justify-center mb-7">
              <span className="text-2xl font-bold">C</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight">
              CollectPro
            </h1>

            <p className="text-slate-300 text-sm mt-2">
              Debt Collection Management Platform
            </p>

            <div className="w-10 h-0.5 bg-slate-500 my-8"></div>

            <p className="text-slate-400 text-sm leading-7 max-w-sm">
              Manage accounts, agents, campaigns, payments and collections
              from one centralized platform.
            </p>
          </div>

          <div className="mt-12 text-xs text-slate-500 space-y-1">
            <p>© {new Date().getFullYear()} CollectPro</p>
            <p>Secure • Reliable • Professional</p>
          </div>
        </div>


        {/* RIGHT LOGIN PANEL */}
        <div className="flex-1 flex items-center justify-center p-8 md:p-12 lg:p-16">

          <div className="w-full max-w-md">

            {/* Heading */}
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight">
                Welcome back
              </h2>

              <p className="text-sm text-slate-500 mt-2">
                Sign in to continue to your account.
              </p>
            </div>


            {/* ERROR */}
            {error && (
              <div
                className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-md"
                role="alert"
              >
                <div className="w-5 h-5 shrink-0 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold">
                  !
                </div>

                <div>
                  <p className="text-sm font-semibold text-red-800">
                    Unable to sign in
                  </p>

                  <p className="text-xs text-red-700 mt-1 leading-5">
                    {error}
                  </p>
                </div>
              </div>
            )}


            {/* FORM */}
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* EMAIL */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-slate-700 mb-2"
                >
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
                  required
                  disabled={loading}
                  className="w-full h-11 px-3.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-600 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-50 disabled:cursor-not-allowed"
                />
              </div>


              {/* PASSWORD */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700 mb-2"
                >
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
                    className="w-full h-11 px-3.5 pr-16 bg-white border border-slate-300 rounded-md text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-600 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-50 disabled:cursor-not-allowed"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-900 transition disabled:cursor-not-allowed"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>


              {/* LOGIN BUTTON */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-md transition duration-150 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </button>

            </form>


            {/* SECURITY MESSAGE */}
            <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-center gap-2">
              <span className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center text-[10px] text-slate-500">
                ✓
              </span>

              <span className="text-xs text-slate-400">
                Your connection is secure
              </span>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;

