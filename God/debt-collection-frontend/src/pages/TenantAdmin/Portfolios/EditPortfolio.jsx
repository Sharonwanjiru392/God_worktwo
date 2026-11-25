
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    FolderOpen,
    Building2,
    Save,
    AlertCircle,
    CheckCircle2,
    LoaderCircle,
} from 'lucide-react';

import { getClients } from '../../../services/clientService';
import {
    getPortfolioById,
    updatePortfolio,
} from '../../../services/portfolioService';

const EditPortfolio = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [portfolioName, setPortfolioName] = useState('');
    const [clientId, setClientId] = useState('');
    const [clients, setClients] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setError('');

                const [portfolioResponse, clientsResponse] =
                    await Promise.all([
                        getPortfolioById(id),
                        getClients(),
                    ]);

                const portfolio =
                    portfolioResponse?.data ?? portfolioResponse;

                const clientList =
                    clientsResponse?.data ?? clientsResponse;

                if (!portfolio) {
                    throw new Error('Portfolio details could not be loaded.');
                }

                setPortfolioName(portfolio.portfolio_name || '');
                setClientId(
                    portfolio.client_id !== null &&
                    portfolio.client_id !== undefined
                        ? String(portfolio.client_id)
                        : ''
                );

                setClients(
                    Array.isArray(clientList)
                        ? clientList
                        : Array.isArray(clientList?.clients)
                            ? clientList.clients
                            : []
                );
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    'Failed to load portfolio details.'
                );
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            loadData();
        } else {
            setError('Portfolio ID is missing.');
            setLoading(false);
        }
    }, [id]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError('');
        setSuccess('');

        if (!portfolioName.trim()) {
            setError('Please enter a portfolio name.');
            return;
        }

        if (!clientId) {
            setError('Please select a client.');
            return;
        }

        try {
            setSaving(true);

            await updatePortfolio(id, {
                portfolio_name: portfolioName.trim(),
                client_id: Number(clientId),
            });

            setSuccess('Portfolio updated successfully.');

            setTimeout(() => {
                navigate(`/portfolios/${id}`);
            }, 800);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Failed to update portfolio. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        'w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

    if (loading) {
        return (
            <div className="flex min-h-[300px] items-center justify-center text-slate-400">
                <LoaderCircle className="mr-3 h-5 w-5 animate-spin" />
                Loading portfolio details...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
                <Link
                    to={`/portfolios/${id}`}
                    className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={17} />
                    Back to Portfolio
                </Link>

                <div className="mb-8 flex items-start gap-4">
                    <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-3 text-blue-400">
                        <FolderOpen size={26} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-white">
                            Edit Portfolio
                        </h1>
                        <p className="mt-2 text-sm text-slate-400">
                            Update the portfolio name or the client it belongs to.
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                        <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {success && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                        <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                        <span>{success}</span>
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl shadow-black/10"
                >
                    <div className="space-y-6 p-6 sm:p-8">
                        <div>
                            <label
                                htmlFor="portfolioName"
                                className="mb-2 block text-sm font-medium text-slate-200"
                            >
                                Portfolio Name
                            </label>

                            <input
                                id="portfolioName"
                                type="text"
                                value={portfolioName}
                                onChange={(event) =>
                                    setPortfolioName(event.target.value)
                                }
                                placeholder="e.g. Equity Loan Portfolio"
                                className={inputClass}
                                required
                            />

                            <p className="mt-2 text-xs text-slate-500">
                                Choose a clear name that identifies this collection portfolio.
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="clientId"
                                className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-200"
                            >
                                <Building2 size={16} className="text-slate-400" />
                                Client
                            </label>

                            <select
                                id="clientId"
                                value={clientId}
                                onChange={(event) =>
                                    setClientId(event.target.value)
                                }
                                className={inputClass}
                                required
                            >
                                <option value="" disabled>
                                    Select a client
                                </option>

                                {clients.map((client) => (
                                    <option
                                        key={client.client_id}
                                        value={client.client_id}
                                    >
                                        {client.client_name}
                                    </option>
                                ))}
                            </select>

                            {clients.length === 0 && (
                                <p className="mt-2 text-xs text-amber-400">
                                    No clients were returned. Check that your tenant has clients available.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col-reverse gap-3 border-t border-slate-800 bg-slate-950/40 px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
                        <Link
                            to={`/portfolios/${id}`}
                            className="inline-flex items-center justify-center rounded-xl border border-slate-700 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
                        >
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            disabled={saving || !clients.length}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? (
                                <>
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                    Saving Changes...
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
        </div>
    );
};

export default EditPortfolio;
