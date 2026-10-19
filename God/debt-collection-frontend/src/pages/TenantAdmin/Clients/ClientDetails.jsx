
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Building2,
    CalendarDays,
    Pencil,
    RefreshCw,
    ShieldCheck,
    AlertCircle,
} from 'lucide-react';

import { getClientById } from '../../../services/clientService';

const ClientDetails = () => {
    const { id } = useParams();

    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadClient = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getClientById(id);
            const data = response?.data ?? response;

            setClient(data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to load client details. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadClient();
    }, [loadClient]);

    const formatDate = (date) => {
        if (!date) return 'Not available';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Not available';
        }

        return parsedDate.toLocaleString();
    };

    if (loading) {
        return (
            <div className="flex min-h-64 items-center justify-center">
                <div className="flex items-center gap-3 text-slate-600">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span>Loading client details...</span>
                </div>
            </div>
        );
    }

    if (error || !client) {
        return (
            <div className="mx-auto max-w-3xl p-6">
                <Link
                    to="/clients"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
                >
                    <ArrowLeft size={17} />
                    Back to Clients
                </Link>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 text-red-600" size={22} />
                        <div>
                            <h2 className="font-semibold text-red-900">
                                Unable to display client
                            </h2>
                            <p className="mt-1 text-sm text-red-700">
                                {error || 'Client details were not found.'}
                            </p>

                            <button
                                onClick={loadClient}
                                className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                            >
                                Try Again
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link
                        to="/clients"
                        className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700"
                    >
                        <ArrowLeft size={17} />
                        Back to Clients
                    </Link>

                    <h1 className="text-2xl font-bold text-slate-900">
                        Client Details
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        View your client's information and account status.
                    </p>
                </div>

                <Link
                    to={`/clients/${client.client_id}/edit`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
                >
                    <Pencil size={17} />
                    Edit Client
                </Link>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center gap-4 border-b border-slate-200 bg-slate-50 p-6">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
                        <Building2 size={28} />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2 className="break-words text-xl font-bold text-slate-900">
                            {client.client_name}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Client ID: {client.client_id}
                        </p>
                    </div>

                    <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                            client.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-700'
                        }`}
                    >
                        {client.status}
                    </span>
                </div>

                <div className="grid gap-5 p-6 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                            <Building2 size={17} />
                            Client Name
                        </div>
                        <p className="mt-2 break-words font-semibold text-slate-900">
                            {client.client_name}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                            <ShieldCheck size={17} />
                            Account Status
                        </div>
                        <p className="mt-2 font-semibold text-slate-900">
                            {client.status}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                            <CalendarDays size={17} />
                            Date Created
                        </div>
                        <p className="mt-2 font-semibold text-slate-900">
                            {formatDate(client.createdAt)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                            <CalendarDays size={17} />
                            Last Updated
                        </div>
                        <p className="mt-2 font-semibold text-slate-900">
                            {formatDate(client.updatedAt)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClientDetails;
