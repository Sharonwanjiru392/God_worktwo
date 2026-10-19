
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Building2,
    Save,
    AlertCircle,
    RefreshCw,
} from 'lucide-react';

import {
    getClientById,
    updateClient,
} from '../../../services/clientService';

const EditClient = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        client_name: '',
        status: 'ACTIVE',
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadClient = async () => {
            setLoading(true);
            setError('');

            try {
                const response = await getClientById(id);
                const client = response?.data ?? response;

                if (!client || !client.client_id) {
                    throw new Error('Client information was not found.');
                }

                setFormData({
                    client_name: client.client_name || '',
                    status: client.status || 'ACTIVE',
                });
            } catch (err) {
                console.error('Load client error:', err);

                setError(
                    err.response?.data?.message ||
                    err.message ||
                    'Failed to load client details.'
                );
            } finally {
                setLoading(false);
            }
        };

        loadClient();
    }, [id]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');

        const clientName = formData.client_name.trim();

        if (!clientName) {
            setError('Client company name is required.');
            return;
        }

        setSaving(true);

        try {
            await updateClient(id, {
                client_name: clientName,
                status: formData.status,
            });

            navigate('/clients', {
                replace: true,
                state: {
                    message: 'Client updated successfully.',
                },
            });
        } catch (err) {
            console.error('Update client error:', err);

            setError(
                err.response?.data?.message ||
                'Failed to update client. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-slate-500">
                <RefreshCw size={26} className="animate-spin text-blue-600" />
                <p className="text-sm">Loading client details...</p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
            <Link
                to="/clients"
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
            >
                <ArrowLeft size={17} />
                Back to Clients
            </Link>

            <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                    <Building2 size={26} />
                </div>

                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Edit Client
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Update this client's information.
                    </p>
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={20} className="shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
                <div className="border-b border-slate-200 px-6 py-5">
                    <h2 className="font-semibold text-slate-900">
                        Client Information
                    </h2>
                </div>

                <div className="space-y-6 p-6">
                    <div>
                        <label
                            htmlFor="client_name"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Client Company Name
                        </label>

                        <input
                            id="client_name"
                            name="client_name"
                            type="text"
                            value={formData.client_name}
                            onChange={handleChange}
                            maxLength={150}
                            required
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="status"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Client Status
                        </label>

                        <select
                            id="status"
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
                    <Link
                        to="/clients"
                        className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Save size={17} />
                        {saving ? 'Saving Changes...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EditClient;
