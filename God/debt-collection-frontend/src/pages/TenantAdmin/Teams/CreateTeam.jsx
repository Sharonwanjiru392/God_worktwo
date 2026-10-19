import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Users, Save, X, AlertCircle, CheckCircle } from 'lucide-react';
import { createTeam } from '../../../services/teamService';

export default function CreateTeam() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        team_name: '',
        description: '',
        status: 'ACTIVE',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError('');
        setSuccess('');

        if (!formData.team_name.trim()) {
            setError('Please enter a team name.');
            return;
        }

        try {
            setLoading(true);

            const response = await createTeam({
                team_name: formData.team_name.trim(),
                description: formData.description.trim(),
                status: formData.status,
            });
            
            if (response?.success === false) {
                throw new Error(response.message || 'Could not create team.');
            }

            setSuccess('Team created successfully!');

            setTimeout(() => {
                navigate('/teams');
            }, 800);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Something went wrong while creating the team.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-4xl">
                <Link
                    to="/teams"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                    <ArrowLeft size={18} />
                    Back to Teams
                </Link>

                <div className="mb-6">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <Users size={25} />
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        Create New Team
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Create a collection team and manage its details.
                    </p>
                </div>

                {error && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                {success && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                        <CheckCircle size={19} className="mt-0.5 shrink-0" />
                        <p>{success}</p>
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                    <div className="border-b border-slate-200 px-5 py-5 sm:px-7">
                        <h2 className="font-semibold text-slate-900">
                            Team Information
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Enter the basic details for this team.
                        </p>
                    </div>

                    <div className="space-y-6 px-5 py-6 sm:px-7">
                        <div>
                            <label
                                htmlFor="team_name"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Team Name <span className="text-red-500">*</span>
                            </label>

                            <input
                                id="team_name"
                                name="team_name"
                                type="text"
                                value={formData.team_name}
                                onChange={handleChange}
                                placeholder="e.g. Team Alpha"
                                maxLength={100}
                                required
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                            />

                            <p className="mt-2 text-xs text-slate-500">
                                Choose a clear name that identifies this collection team.
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="description"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Description
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Describe the team's responsibilities..."
                                rows={4}
                                maxLength={1000}
                                className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                            />

                            <p className="mt-2 text-xs text-slate-500">
                                Optional. Explain the team's purpose or collection targets.
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="status"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Team Status
                            </label>

                            <select
                                id="status"
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                            >
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>

                            <p className="mt-2 text-xs text-slate-500">
                                Active teams can be managed for collection operations.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-5 py-5 sm:flex-row sm:justify-end sm:px-7">
                        <button
                            type="button"
                            onClick={() => navigate('/teams')}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <X size={17} />
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Save size={17} />
                            {loading ? 'Creating Team...' : 'Create Team'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}