
import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
    ArrowLeft,
    Users,
    Save,
    RefreshCw,
    AlertCircle,
    CheckCircle,
    Layers,
} from 'lucide-react';

import { getTeamById, updateTeam } from '../../../services/teamService';

const EditTeam = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        team_name: '',
        description: '',
        status: 'ACTIVE',
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const loadTeam = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await getTeamById(id);
                const team = response?.data ?? response;

                if (!team || !team.team_id) {
                    throw new Error('Team details could not be found.');
                }

                setFormData({
                    team_name: team.team_name || '',
                    description: team.description || '',
                    status: team.status || 'ACTIVE',
                });
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    'Failed to load team details.'
                );
            } finally {
                setLoading(false);
            }
        };

        loadTeam();
    }, [id]);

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

        const teamName = formData.team_name.trim();

        if (!teamName) {
            setError('Please enter a team name.');
            return;
        }

        try {
            setSaving(true);

            await updateTeam(id, {
                team_name: teamName,
                description: formData.description.trim(),
                status: formData.status,
            });

            setSuccess('Team updated successfully.');

            setTimeout(() => {
                navigate('/teams');
            }, 1000);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Failed to update team. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-64 items-center justify-center">
                <RefreshCw className="mr-3 h-5 w-5 animate-spin text-indigo-600" />
                <span className="text-sm text-gray-600">
                    Loading team details...
                </span>
            </div>
        );
    }

    if (error && !formData.team_name) {
        return (
            <div className="mx-auto max-w-3xl p-6">
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
                    <div className="flex items-center gap-2 font-semibold">
                        <AlertCircle size={20} />
                        Unable to load team
                    </div>
                    <p className="mt-2 text-sm">{error}</p>

                    <button
                        type="button"
                        onClick={() => navigate('/teams')}
                        className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-100"
                    >
                        Back to Teams
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link
                        to="/teams"
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
                    >
                        <ArrowLeft size={16} />
                        Back to Teams
                    </Link>

                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                        Edit Team
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Update your team's details and status.
                    </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Users size={24} />
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            {success && (
                <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    <CheckCircle size={19} className="mt-0.5 shrink-0" />
                    <p>{success}</p>
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
            >
                <div className="border-b border-gray-200 bg-gray-50 px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                            <Layers size={20} />
                        </div>

                        <div>
                            <h2 className="font-semibold text-gray-900">
                                Team Information
                            </h2>
                            <p className="text-sm text-gray-500">
                                Edit the information below and save your changes.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-6 p-6">
                    <div>
                        <label
                            htmlFor="team_name"
                            className="mb-2 block text-sm font-semibold text-gray-700"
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
                            required
                            maxLength={100}
                            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="description"
                            className="mb-2 block text-sm font-semibold text-gray-700"
                        >
                            Description
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows={4}
                            maxLength={1000}
                            placeholder="Describe the team's responsibilities..."
                            className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />

                        <p className="mt-1 text-right text-xs text-gray-400">
                            {formData.description.length}/1000 characters
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor="status"
                            className="mb-2 block text-sm font-semibold text-gray-700"
                        >
                            Team Status
                        </label>

                        <select
                            id="status"
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        >
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>

                        <p className="mt-2 text-xs text-gray-500">
                            Changing a team's status does not change its assigned members or team leader.
                        </p>
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={() => navigate('/teams')}
                        disabled={saving}
                        className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving ? (
                            <>
                                <RefreshCw size={17} className="animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EditTeam;
