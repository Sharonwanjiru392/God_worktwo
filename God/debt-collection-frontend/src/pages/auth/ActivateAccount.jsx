import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import api from '../../services/api';

const ActivateAccount = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const token = searchParams.get('token');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');

        if (!token) {
            setError('This activation link is invalid.');
            return;
        }

        if (!password || !confirmPassword) {
            setError('Please enter your password and confirm it.');
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters.');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        try {
            setLoading(true);

            await api.post('/users/activate', {
                token,
                password,
                confirmPassword
            });

            setSuccess(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to activate your account. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
                <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 text-center">

                    <div className="flex justify-center mb-5">
                        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                            <CheckCircle
                                size={36}
                                className="text-green-600"
                            />
                        </div>
                    </div>

                    <h1 className="text-2xl font-bold text-slate-900 mb-2">
                        Account Activated
                    </h1>

                    <p className="text-slate-600 mb-6">
                        Your account has been successfully activated.
                        You can now log in using your email and new password.
                    </p>

                    <button
                        onClick={() => navigate('/login')}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition"
                    >
                        Go to Login
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-8">

            <div className="w-full max-w-md">

                <div className="bg-white rounded-2xl shadow-2xl p-8">

                    <div className="text-center mb-8">

                        <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-indigo-100 flex items-center justify-center">
                            <Mail
                                size={28}
                                className="text-indigo-600"
                            />
                        </div>

                        <h1 className="text-2xl font-bold text-slate-900">
                            Activate Your Account
                        </h1>

                        <p className="text-slate-500 mt-2 text-sm">
                            Create a password to activate your CollectPro account.
                        </p>

                    </div>

                    {error && (
                        <div className="mb-5 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                New Password
                            </label>

                            <div className="relative">

                                <Lock
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>

                            </div>
                        </div>


                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                Confirm Password
                            </label>

                            <div className="relative">

                                <Lock
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    type={
                                        showConfirmPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    value={confirmPassword}
                                    onChange={(e) =>
                                        setConfirmPassword(e.target.value)
                                    }
                                    placeholder="Confirm your password"
                                    className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>

                            </div>
                        </div>


                        <div className="text-xs text-slate-500">
                            Password must contain at least 8 characters.
                        </div>


                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-3 rounded-lg transition"
                        >
                            {loading
                                ? 'Activating Account...'
                                : 'Activate Account'}
                        </button>

                    </form>

                </div>

            </div>

        </div>
    );
};

export default ActivateAccount;


