import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUser } from '../../../services/userService';

const CreateAgent = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: '',
        first_name: '',
        last_name: '',
        extension_number: '',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [invitationLink, setInvitationLink] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setSuccess('');
        setInvitationLink('');

        if (!formData.email.trim()) {
            setError('Email address is required.');
            return;
        }

        if (!formData.first_name.trim()) {
            setError("The agent's first name is required.");
            return;
        }

        if (!formData.last_name.trim()) {
            setError("The agent's last name is required.");
            return;
        }

        try {
            setLoading(true);

            // Create the login account and linked agent profile
            // through the existing user-creation process.
            const payload = {
                email: formData.email.trim(),
                role: 'AGENT',
                first_name: formData.first_name.trim(),
                last_name: formData.last_name.trim(),
                extension_number:
                    formData.extension_number.trim() || null,
            };

            const response = await createUser(payload);

            setSuccess(
                response?.message ||
                'Agent account created successfully.'
            );

            if (response?.data?.invitation_link) {
                setInvitationLink(response.data.invitation_link);
            }

            setFormData({
                email: '',
                first_name: '',
                last_name: '',
                extension_number: '',
            });
        } catch (err) {
            console.error('Create agent error:', err);

            setError(
                err.response?.data?.message ||
                'Failed to create the agent. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const inputClass =
        'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white';

    const labelClass =
        'mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300';

    return (
        <div className="mx-auto w-full max-w-3xl">
            <div className="mb-6">
                <button
                    type="button"
                    onClick={() => navigate('/agents')}
                    className="mb-4 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                    ← Back to Agents
                </button>

                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Create Agent
                </h1>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Create an agent's login account and agent profile
                    together.
                </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="p-6">
                    {error && (
                        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-400">
                            {success}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="mb-5">
                            <label
                                htmlFor="email"
                                className={labelClass}
                            >
                                Email Address
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="agent@example.com"
                                disabled={loading}
                                className={inputClass}
                            />
                        </div>

                        <div className="mb-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="first_name"
                                    className={labelClass}
                                >
                                    First Name
                                </label>

                                <input
                                    id="first_name"
                                    name="first_name"
                                    type="text"
                                    autoComplete="given-name"
                                    required
                                    value={formData.first_name}
                                    onChange={handleChange}
                                    placeholder="First name"
                                    disabled={loading}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="last_name"
                                    className={labelClass}
                                >
                                    Last Name
                                </label>

                                <input
                                    id="last_name"
                                    name="last_name"
                                    type="text"
                                    autoComplete="family-name"
                                    required
                                    value={formData.last_name}
                                    onChange={handleChange}
                                    placeholder="Last name"
                                    disabled={loading}
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        <div className="mb-6">
                            <label
                                htmlFor="extension_number"
                                className={labelClass}
                            >
                                Extension Number (Optional)
                            </label>

                            <input
                                id="extension_number"
                                name="extension_number"
                                type="text"
                                value={formData.extension_number}
                                onChange={handleChange}
                                placeholder="e.g. 101"
                                disabled={loading}
                                className={inputClass}
                            />

                            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                You can assign an extension later if one
                                is not available yet.
                            </p>
                        </div>

                        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-4 dark:border-blue-900/50 dark:bg-blue-900/20">
                            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                                Login account and activation
                            </p>

                            <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
                                The agent will be added to Users with the
                                AGENT role. Their account will start as
                                pending until they activate it using the
                                invitation link.
                            </p>
                        </div>

                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => navigate('/agents')}
                                disabled={loading}
                                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={loading}
                                className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading
                                    ? 'Creating Agent...'
                                    : 'Create Agent'}
                            </button>
                        </div>
                    </form>

                    {invitationLink && (
                        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-900/20">
                            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                                Agent Invitation Link
                            </p>

                            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                                Email delivery is not connected yet.
                                Copy this link and share it securely with
                                the agent so they can set their password.
                            </p>

                            <div className="mt-3 break-all rounded-lg bg-white p-3 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                                {invitationLink}
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard.writeText(
                                        invitationLink
                                    );
                                }}
                                className="mt-3 rounded-lg border border-amber-300 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-900/40"
                            >
                                Copy Invitation Link
                            </button>

                            <div className="mt-4 flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={() => navigate('/users')}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                >
                                    View Users
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate('/agents')}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                                >
                                    View Agents
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CreateAgent;
