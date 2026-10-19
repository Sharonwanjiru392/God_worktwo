
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Building2,
    Save,
    AlertCircle,
   
} from 'lucide-react';

import { createClient } from '../../../services/clientService';

const CreateClient = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        client_name: '',
        status: 'ACTIVE',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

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
            setError('Please enter the client company name.');
            return;
        }

        setLoading(true);

        try {
            await createClient({
                client_name: clientName,
                status: formData.status,
            });

            navigate('/clients', {
                replace: true,
                state: {
                    message: 'Client created successfully.',
                },
            });
        } catch (err) {
            console.error('Create client error:', err);

            setError(
                err.response?.data?.message ||
                'Failed to create client. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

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
                        Add New Client
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Register a company that your organisation will serve.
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
                    <p className="mt-1 text-sm text-slate-500">
                        Enter the basic details for this client.
                    </p>
                </div>

                <div className="space-y-6 p-6">
                    <div>
                        <label
                            htmlFor="client_name"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Client Company Name
                            <span className="text-red-600"> *</span>
                        </label>

                        <input
                            id="client_name"
                            name="client_name"
                            type="text"
                            value={formData.client_name}
                            onChange={handleChange}
                            placeholder="e.g. Example Finance Limited"
                            maxLength={150}
                            required
                            autoFocus
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />

                        <p className="mt-2 text-xs text-slate-500">
                            Maximum 150 characters.
                        </p>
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

                        <p className="mt-2 text-xs text-slate-500">
                            You can change the status later.
                        </p>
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
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Save size={17} />
                        {loading ? 'Creating Client...' : 'Create Client'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateClient;
