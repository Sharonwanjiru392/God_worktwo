
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Building2,
    FolderOpen,
    Users,
    Wallet,
    TrendingUp,
    Upload,
    RefreshCw,
    AlertCircle,
    CalendarDays,
    FileSpreadsheet,
    CheckCircle2,
    XCircle,
    FileWarning,
    Download,
    Save,
    UsersRound,
} from 'lucide-react';

import { getPortfolioById } from '../../../services/portfolioService';
import api from '../../../services/api';

const formatMoney = (value) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        maximumFractionDigits: 2,
    }).format(Number(value) || 0);

const formatDate = (value) => {
    if (!value) return 'Not available';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Not available';

    return date.toLocaleDateString('en-KE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
};

const statusStyles = {
    DRAFT: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    UPLOADED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    ONGOING: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    COMPLETED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    CLOSED: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};

function SummaryCard({ title, value, description, icon: Icon }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {title}
                    </p>
                    <p className="mt-3 break-words text-2xl font-bold text-slate-900 dark:text-white">
                        {value}
                    </p>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {description}
                    </p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
                    <Icon size={21} className="text-indigo-600 dark:text-indigo-400" />
                </div>
            </div>
        </div>
    );
}

function ResultList({ title, rows, type }) {
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const styles = {
        success: 'border-emerald-200 dark:border-emerald-900',
        failed: 'border-rose-200 dark:border-rose-900',
        duplicate: 'border-amber-200 dark:border-amber-900',
    };

    return (
        <div className={`overflow-hidden rounded-xl border ${styles[type]}`}>
            <div className="border-b border-inherit bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                <h3 className="text-sm font-semibold">
                    {title} ({rows.length})
                </h3>
            </div>

            <div className="max-h-64 overflow-auto">
                <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 bg-white dark:bg-slate-900">
                        <tr>
                            <th className="px-4 py-2 font-semibold">Row</th>
                            <th className="px-4 py-2 font-semibold">Account</th>
                            <th className="px-4 py-2 font-semibold">Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, index) => (
                            <tr
                                key={`${row.row_number ?? row.row ?? index}-${index}`}
                                className="border-t border-slate-100 dark:border-slate-800"
                            >
                                <td className="px-4 py-2">
                                    {row.row_number ?? row.row ?? index + 1}
                                </td>
                                <td className="px-4 py-2">
                                    {row.account_number || row.accountNumber || '—'}
                                </td>
                                <td className="px-4 py-2 text-slate-600 dark:text-slate-300">
                                    {row.message ||
                                        row.error ||
                                        row.reason ||
                                        row.customer_name ||
                                        'Processed'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function PortfolioDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [portfolio, setPortfolio] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [importResult, setImportResult] = useState(null);

    // Team assignment state
    const [availableTeams, setAvailableTeams] = useState([]);
    const [selectedTeamIds, setSelectedTeamIds] = useState([]);
    const [loadingTeams, setLoadingTeams] = useState(false);
    const [savingTeams, setSavingTeams] = useState(false);
    const [teamAssignmentMessage, setTeamAssignmentMessage] = useState('');
    const [teamAssignmentError, setTeamAssignmentError] = useState('');

    // Load portfolio details, including its assigned teams.
    const loadPortfolio = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getPortfolioById(id);

            if (response?.success === false) {
                throw new Error(
                    response.message || 'Could not load portfolio.'
                );
            }

            const data = response?.data ?? response;

            if (!data || typeof data !== 'object') {
                throw new Error(
                    'Portfolio information was not returned.'
                );
            }

            setPortfolio(data);

            // Restore the saved team selections whenever the portfolio loads.
            const assignedTeams = Array.isArray(data.teams)
                ? data.teams
                : [];

            setSelectedTeamIds(
                assignedTeams.map((team) => Number(team.team_id))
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

    // Load active teams belonging to the logged-in user's tenant.
    const loadTeams = async () => {
        setLoadingTeams(true);
        setTeamAssignmentError('');

        try {
            const response = await api.get('/teams');
            const result = response?.data?.data ?? [];

            const activeTeams = result.filter(
                (team) => team.status === 'ACTIVE'
            );

            setAvailableTeams(activeTeams);
        } catch (err) {
            console.error('Load teams error:', err);

            setTeamAssignmentError(
                err.response?.data?.message ||
                    'Could not load teams. Please try again.'
            );
        } finally {
            setLoadingTeams(false);
        }
    };

    // Select or deselect a team.
    const toggleTeamSelection = (teamId) => {
        const numericTeamId = Number(teamId);

        setSelectedTeamIds((current) =>
            current.includes(numericTeamId)
                ? current.filter((id) => id !== numericTeamId)
                : [...current, numericTeamId]
        );

        setTeamAssignmentMessage('');
        setTeamAssignmentError('');
    };

    // Save the selected teams to this portfolio.
    const saveTeamAssignments = async () => {
        setSavingTeams(true);
        setTeamAssignmentMessage('');
        setTeamAssignmentError('');

        try {
            const response = await api.put(
                `/portfolios/${id}/teams`,
                {
                    team_ids: selectedTeamIds,
                }
            );

            setTeamAssignmentMessage(
                response?.data?.message ||
                    'Team assignments saved successfully.'
            );

            // Refresh the portfolio so saved assignments remain visible.
            await loadPortfolio();
        } catch (err) {
            console.error('Save team assignments error:', err);

            setTeamAssignmentError(
                err.response?.data?.message ||
                    'Could not save team assignments. Please try again.'
            );
        } finally {
            setSavingTeams(false);
        }
    };

    useEffect(() => {
        loadPortfolio();
        loadTeams();
    }, [id]);

    const handleFileChange = (event) => {
        const file = event.target.files?.[0];

        setUploadError('');
        setImportResult(null);

        if (!file) {
            setSelectedFile(null);
            return;
        }

        const allowedExtensions = /\.(csv|xlsx|xls)$/i;

        if (!allowedExtensions.test(file.name)) {
            setUploadError('Choose a CSV, XLSX, or XLS file.');
            setSelectedFile(null);
            event.target.value = '';
            return;
        }

        const maxSize = 100 * 1024 * 1024;

        if (file.size > maxSize) {
            setUploadError(
                'The selected file exceeds the 100 MB upload limit.'
            );
            setSelectedFile(null);
            event.target.value = '';
            return;
        }

        setSelectedFile(file);
    };

    const handleImport = async (event) => {
        event.preventDefault();

        setUploadError('');
        setImportResult(null);

        if (!selectedFile) {
            setUploadError('Please select a file before importing.');
            return;
        }

        if (!id) {
            setUploadError('Portfolio ID is missing.');
            return;
        }

        try {
            setUploading(true);

            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('portfolio_id', id);

            const response = await api.post(
                '/accounts/bulk-upload',
                formData
            );

            const responseData =
                response.data?.data ?? response.data;

            const result = {
                ...responseData,
                ...(responseData.summary || {}),
                summary: responseData.summary || {},
            };

            setImportResult(result);
            setSelectedFile(null);

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

            await loadPortfolio();
        } catch (err) {
            console.error('Account upload failed:', err);
            console.error('Server response:', err.response?.data);

            setUploadError(
                err.response?.data?.message ||
                    err.response?.data?.error ||
                    err.message ||
                    'Account upload failed.'
            );
        } finally {
            setUploading(false);
        }
    };

    const downloadTemplate = () => {
        const headers = [
            'Accounts Account Number',
            'Accounts Customer Name',
            'Accounts Customer Phone Number',
            'Accounts Customer Secondary Phone Number',
            'Accounts Customer Identification Number',
            'Accounts Angaza ID',
            'Accounts Randomised ID',
            'Accounts Region',
            'Accounts Area',
            'Accounts Registration Date Date',
            'Accounts Product Name',
            'Accounts Percent Paid Off',
            'Accounts Days Disabled',
            'Accounts Balance to Collect',
            'Accounts Total Paid',
            'Alternate Best Payment Contacts First Best Alternate Contact',
            'Alternate Best Payment Contacts Second Best Alternate Contact',
            'Alternate Best Payment Contacts Third Best Alternate Contact',
            'Alternate Best Payment Contacts Fourth Best Alternate Contact',
            'Alternate Best Payment Contacts Fifth Best Alternate Contact',
        ];

        const csv = headers.join(',') + '\r\n';
        const blob = new Blob([csv], {
            type: 'text/csv;charset=utf-8;',
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = 'collectpro-account-import-template.csv';

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    };

    const exportRows = (headers, rows, filename, fields) => {
        const escapeCsv = (value) =>
            `"${String(value ?? '').replace(/"/g, '""')}"`;

        const csv = [headers, ...rows.map((item) =>
            fields.map((field) => item[field] ?? '')
        )]
            .map((row) => row.map(escapeCsv).join(','))
            .join('\r\n');

        const blob = new Blob(['\uFEFF' + csv], {
            type: 'text/csv;charset=utf-8;',
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = filename;
        link.click();

        URL.revokeObjectURL(url);
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 dark:bg-slate-950">
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                    <RefreshCw size={20} className="animate-spin" />
                    Loading portfolio details...
                </div>
            </div>
        );
    }

    if (error || !portfolio) {
        return (
            <div className="min-h-screen bg-slate-50 p-5 dark:bg-slate-950 sm:p-8">
                <Link
                    to="/portfolios"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                    <ArrowLeft size={17} />
                    Back to portfolios
                </Link>

                <div className="rounded-2xl border border-rose-200 bg-white p-6 dark:border-rose-900 dark:bg-slate-900">
                    <AlertCircle className="mb-3 text-rose-500" size={28} />

                    <h2 className="font-bold text-slate-900 dark:text-white">
                        Unable to load portfolio
                    </h2>

                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        {error || 'Portfolio not found.'}
                    </p>

                    <button
                        type="button"
                        onClick={loadPortfolio}
                        className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    const client = portfolio.client;
    const status = String(portfolio.status || 'DRAFT').toUpperCase();

    const totalAccounts = Number(
        portfolio.performance?.totalAccounts ?? 0
    );

    const outstandingBalance = Number(
        portfolio.performance?.outstandingBalance ?? 0
    );

    const recoveredAmount = Number(
        portfolio.performance?.recoveredAmount ?? 0
    );

    const summary = importResult?.summary ?? importResult ?? {};

    const totalRows = Number(summary.total_rows ?? 0);
    const successful = Number(summary.successful ?? 0);

    const failedRows = importResult?.failed_rows ?? [];
    const duplicateRows = importResult?.skipped_duplicates ?? [];

    const failedCount = Number(
        summary.failed ?? failedRows.length
    );

    const duplicateCount = Number(
        summary.skipped_duplicates ?? duplicateRows.length
    );

    const assignedTeams = Array.isArray(portfolio.teams)
        ? portfolio.teams
        : [];

    return (
        <div className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">
            {/* Page heading */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link
                        to="/portfolios"
                        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                    >
                        <ArrowLeft size={17} />
                        Back to portfolios
                    </Link>

                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-indigo-100 p-3 dark:bg-indigo-500/15">
                            <FolderOpen
                                size={26}
                                className="text-indigo-600 dark:text-indigo-400"
                            />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                {portfolio.portfolio_name || 'Portfolio details'}
                            </h1>

                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Portfolio ID:{' '}
                                {portfolio.portfolio_id ?? portfolio.id ?? id}
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        loadPortfolio();
                        loadTeams();
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {/* Portfolio information */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Portfolio status
                        </p>

                        <span
                            className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                                statusStyles[status] || statusStyles.DRAFT
                            }`}
                        >
                            {status.replaceAll('_', ' ')}
                        </span>
                    </div>

                    <div className="sm:text-right">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Created on
                        </p>

                        <p className="mt-1 flex items-center gap-2 font-semibold sm:justify-end">
                            <CalendarDays size={16} className="text-indigo-500" />
                            {formatDate(portfolio.createdAt)}
                        </p>
                    </div>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                    <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-500/10">
                            <Building2
                                size={21}
                                className="text-blue-600 dark:text-blue-400"
                            />
                        </div>

                        <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Linked client
                            </p>

                            <p className="mt-1 text-lg font-bold">
                                {client?.client_name ||
                                    'Client information unavailable'}
                            </p>

                            {client?.client_id != null && (
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Client ID: {client.client_id}
                                </p>
                            )}

                            {client?.status && (
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    Client status: {client.status}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Portfolio performance */}
            <div>
                <h2 className="mb-4 text-lg font-bold">
                    Portfolio performance
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <button
                        type="button"
                        onClick={() =>
                            navigate(`/portfolios/${id}/accounts`)
                        }
                        className="w-full rounded-xl text-left transition hover:ring-2 hover:ring-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        title="View all accounts in this portfolio"
                    >
                        <SummaryCard
                            title="Total accounts"
                            value={totalAccounts.toLocaleString('en-KE')}
                            description="Click to view portfolio accounts"
                            icon={Users}
                        />
                    </button>

                    <SummaryCard
                        title="Outstanding balance"
                        value={formatMoney(outstandingBalance)}
                        description="Current outstanding debt"
                        icon={Wallet}
                    />

                    <SummaryCard
                        title="Recovered amount"
                        value={formatMoney(recoveredAmount)}
                        description="Recorded payments for this portfolio"
                        icon={TrendingUp}
                    />

                    <SummaryCard
                        title="Account imports"
                        value={
                            importResult
                                ? successful.toLocaleString('en-KE')
                                : 'Ready'
                        }
                        description={
                            importResult
                                ? 'Accounts imported in the latest request'
                                : 'Upload and track portfolio accounts'
                        }
                        icon={FileSpreadsheet}
                    />
                </div>
            </div>

            {/* Team assignments */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
                            <UsersRound
                                size={22}
                                className="text-indigo-600 dark:text-indigo-400"
                            />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold">
                                Team assignments
                            </h2>

                            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                                Select the teams authorized to work on this
                                portfolio. You can assign multiple teams to
                                the same portfolio.
                            </p>
                        </div>
                    </div>

                    <span className="inline-flex w-fit items-center rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                        {selectedTeamIds.length}{' '}
                        {selectedTeamIds.length === 1 ? 'team' : 'teams'} selected
                    </span>
                </div>

                {teamAssignmentMessage && (
                    <div
                        role="status"
                        className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                    >
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                        <span>{teamAssignmentMessage}</span>
                    </div>
                )}

                {teamAssignmentError && (
                    <div
                        role="alert"
                        className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                    >
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        <span>{teamAssignmentError}</span>
                    </div>
                )}

                <div className="mt-6">
                    <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="font-semibold">
                            Available teams
                        </h3>

                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            Only active teams are available for assignment.
                        </span>
                    </div>

                    {loadingTeams ? (
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <RefreshCw size={18} className="animate-spin" />
                            Loading available teams...
                        </div>
                    ) : availableTeams.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                            <UsersRound
                                size={28}
                                className="mx-auto mb-3 text-slate-400"
                            />

                            <p className="font-semibold">
                                No active teams available
                            </p>

                            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                Create or activate a team in the Teams section
                                before assigning it to this portfolio.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {availableTeams.map((team) => {
                                const teamId = Number(team.team_id);
                                const isSelected =
                                    selectedTeamIds.includes(teamId);

                                const alreadyAssigned = assignedTeams.some(
                                    (assignedTeam) =>
                                        Number(assignedTeam.team_id) === teamId
                                );

                                return (
                                    <label
                                        key={team.team_id}
                                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                                            isSelected
                                                ? 'border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-200 dark:border-indigo-500 dark:bg-indigo-500/10 dark:ring-indigo-500/30'
                                                : 'border-slate-200 hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-600'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() =>
                                                toggleTeamSelection(teamId)
                                            }
                                            className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                        />

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="font-semibold">
                                                    {team.team_name}
                                                </p>

                                                {alreadyAssigned && (
                                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                                        Assigned
                                                    </span>
                                                )}
                                            </div>

                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                Team ID: {team.team_id}
                                            </p>

                                            {team.description && (
                                                <p className="mt-2 text-sm leading-5 text-slate-500 dark:text-slate-400">
                                                    {team.description}
                                                </p>
                                            )}

                                            {team.teamLeader?.email && (
                                                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                                    Team leader:{' '}
                                                    {team.teamLeader.email}
                                                </p>
                                            )}
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Saving replaces this portfolio's team assignments
                        with your current selections.
                    </p>

                    <button
                        type="button"
                        onClick={saveTeamAssignments}
                        disabled={loadingTeams || savingTeams}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {savingTeams ? (
                            <>
                                <RefreshCw size={17} className="animate-spin" />
                                Saving assignments...
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                Save team assignments
                            </>
                        )}
                    </button>
                </div>

                <div className="mt-6 rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                    <h3 className="text-sm font-semibold">
                        Currently assigned teams
                    </h3>

                    {assignedTeams.length === 0 ? (
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                            No teams have been saved to this portfolio yet.
                        </p>
                    ) : (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {assignedTeams.map((team) => (
                                <span
                                    key={team.team_id}
                                    className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-medium text-indigo-700 dark:border-indigo-900 dark:bg-slate-900 dark:text-indigo-300"
                                >
                                    <UsersRound size={15} />
                                    {team.team_name}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* Account imports */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
                            <Upload
                                size={22}
                                className="text-indigo-600 dark:text-indigo-400"
                            />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold">
                                Import portfolio accounts
                            </h2>

                            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                                Upload a CSV or Excel spreadsheet to add debtor
                                accounts to this portfolio. Existing account
                                numbers in this portfolio will be skipped as
                                duplicates.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={downloadTemplate}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                        <Download size={16} />
                        Download template
                    </button>
                </div>

                <form onSubmit={handleImport} className="mt-6 space-y-4">
                    <label
                        htmlFor="account-import-file"
                        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-9 text-center transition hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-950 dark:hover:border-indigo-500 dark:hover:bg-indigo-500/5"
                    >
                        <FileSpreadsheet
                            size={36}
                            className="mb-3 text-indigo-500"
                        />

                        <span className="font-semibold">
                            {selectedFile
                                ? selectedFile.name
                                : 'Choose an account spreadsheet'}
                        </span>

                        <span className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                            CSV, XLSX or XLS · Maximum 100 MB
                        </span>

                        {selectedFile && (
                            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                            </span>
                        )}
                    </label>

                    <input
                        ref={fileInputRef}
                        id="account-import-file"
                        type="file"
                        accept=".csv,.xlsx,.xls"
                        onChange={handleFileChange}
                        className="sr-only"
                    />

                    {uploadError && (
                        <div
                            role="alert"
                            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                        >
                            <AlertCircle
                                size={18}
                                className="mt-0.5 shrink-0"
                            />
                            <span>{uploadError}</span>
                        </div>
                    )}

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                            Use the template to match the column names expected
                            by the importer. Test with a small file before
                            uploading a large bank file.
                        </p>

                        <button
                            type="submit"
                            disabled={!selectedFile || uploading}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {uploading ? (
                                <>
                                    <RefreshCw
                                        size={17}
                                        className="animate-spin"
                                    />
                                    Importing accounts...
                                </>
                            ) : (
                                <>
                                    <Upload size={17} />
                                    Import accounts
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            {/* Import results */}
            {importResult && (
                <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                    <div className="flex items-start gap-3">
                        <CheckCircle2
                            size={24}
                            className="mt-0.5 text-emerald-500"
                        />

                        <div>
                            <h2 className="text-lg font-bold">
                                Import results
                            </h2>

                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Review the outcome of the latest import request.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <SummaryCard
                            title="Rows processed"
                            value={totalRows.toLocaleString('en-KE')}
                            description="Rows read from the file"
                            icon={FileSpreadsheet}
                        />

                        <SummaryCard
                            title="Imported"
                            value={successful.toLocaleString('en-KE')}
                            description="New accounts created"
                            icon={CheckCircle2}
                        />

                        <SummaryCard
                            title="Failed"
                            value={failedCount.toLocaleString('en-KE')}
                            description="Rows requiring correction"
                            icon={XCircle}
                        />

                        <SummaryCard
                            title="Duplicates skipped"
                            value={duplicateCount.toLocaleString('en-KE')}
                            description="Accounts not imported twice"
                            icon={FileWarning}
                        />
                    </div>

                    {/* Failed rows */}
                    <div className="mt-6 rounded-xl border border-red-500/20 bg-slate-900 p-5">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-semibold text-white">
                                    Failed rows ({failedRows.length})
                                </h3>

                                <p className="text-sm text-slate-400">
                                    These accounts were not imported. Correct
                                    the errors and upload them again.
                                </p>
                            </div>

                            {failedRows.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        exportRows(
                                            [
                                                'Excel Row',
                                                'Account Number',
                                                'Customer Name',
                                                'Error',
                                            ],
                                            failedRows,
                                            'collectpro-failed-accounts.csv',
                                            [
                                                'row',
                                                'account_number',
                                                'customer_name',
                                                'error',
                                            ]
                                        )
                                    }
                                    className="rounded-lg border border-red-400/30 px-3 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10"
                                >
                                    <Download className="mr-2 inline h-4 w-4" />
                                    Export failed CSV
                                </button>
                            )}
                        </div>

                        {failedRows.length === 0 ? (
                            <p className="rounded-lg bg-slate-800/60 p-4 text-sm text-slate-400">
                                No failed rows in this import.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[650px] text-left text-sm">
                                    <thead className="bg-slate-800 text-slate-300">
                                        <tr>
                                            <th className="p-3">Excel row</th>
                                            <th className="p-3">Account number</th>
                                            <th className="p-3">Customer name</th>
                                            <th className="p-3">Reason</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-slate-800">
                                        {failedRows.map((item, index) => (
                                            <tr key={`${item.row}-${index}`}>
                                                <td className="p-3 text-slate-300">
                                                    {item.row ?? '—'}
                                                </td>

                                                <td className="p-3 text-white">
                                                    {item.account_number || '—'}
                                                </td>

                                                <td className="p-3 text-slate-300">
                                                    {item.customer_name || '—'}
                                                </td>

                                                <td className="p-3 text-red-300">
                                                    {item.error ||
                                                        item.reason ||
                                                        'Unknown error'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Duplicate rows */}
                    <div className="mt-5 rounded-xl border border-amber-500/20 bg-slate-900 p-5">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-semibold text-white">
                                    Duplicates skipped ({duplicateRows.length})
                                </h3>

                                <p className="text-sm text-slate-400">
                                    These account numbers already exist in this
                                    portfolio.
                                </p>
                            </div>

                            {duplicateRows.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        exportRows(
                                            [
                                                'Excel Row',
                                                'Account Number',
                                                'Customer Name',
                                                'Reason',
                                            ],
                                            duplicateRows,
                                            'collectpro-duplicate-accounts.csv',
                                            [
                                                'row',
                                                'account_number',
                                                'customer_name',
                                                'reason',
                                            ]
                                        )
                                    }
                                    className="rounded-lg border border-amber-400/30 px-3 py-2 text-sm font-medium text-amber-300 hover:bg-amber-500/10"
                                >
                                    <Download className="mr-2 inline h-4 w-4" />
                                    Export duplicates CSV
                                </button>
                            )}
                        </div>

                        {duplicateRows.length === 0 ? (
                            <p className="rounded-lg bg-slate-800/60 p-4 text-sm text-slate-400">
                                No duplicate rows in this import.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[650px] text-left text-sm">
                                    <thead className="bg-slate-800 text-slate-300">
                                        <tr>
                                            <th className="p-3">Excel row</th>
                                            <th className="p-3">Account number</th>
                                            <th className="p-3">Customer name</th>
                                            <th className="p-3">Reason</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-slate-800">
                                        {duplicateRows.map((item, index) => (
                                            <tr key={`${item.row}-${index}`}>
                                                <td className="p-3 text-slate-300">
                                                    {item.row ?? '—'}
                                                </td>

                                                <td className="p-3 text-white">
                                                    {item.account_number || '—'}
                                                </td>

                                                <td className="p-3 text-slate-300">
                                                    {item.customer_name || '—'}
                                                </td>

                                                <td className="p-3 text-amber-300">
                                                    {item.reason ||
                                                        'Account already exists'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {importResult.message && (
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            {importResult.message}
                        </p>
                    )}

                    <ResultList
                        title="Successfully imported"
                        rows={importResult.successful_rows}
                        type="success"
                    />

                    <ResultList
                        title="Failed rows"
                        rows={failedRows}
                        type="failed"
                    />

                    <ResultList
                        title="Duplicate rows skipped"
                        rows={duplicateRows}
                        type="duplicate"
                    />

                    {totalRows === 0 && (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            The server did not return a row count. Check the
                            response format if this seems unexpected.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
