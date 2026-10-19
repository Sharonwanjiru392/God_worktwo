import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Users,
  UserCheck,
  PhoneCall,
  WifiOff,
  Pencil,
  Eye,
  RefreshCw,
  X,
  Mail,
  ShieldCheck,
  CalendarDays,
  Phone,
  Trash2,
  AlertTriangle,
  Download,
  Upload,
  FileSpreadsheet,
} from 'lucide-react';
import api from '../../../services/api';
import { createUser } from '../../../services/userService';

const AVAILABILITY = {
  AVAILABLE: {
    label: 'Available',
    badge: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  },
  BUSY: {
    label: 'Busy',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  },
  LUNCH: {
    label: 'Lunch',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  },
  BREAK: {
    label: 'On Break',
    badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  },
  OFFLINE: {
    label: 'Offline',
    badge: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300',
  },
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const formatDate = (date) => {
  if (!date) return '—';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return '—';

  return parsedDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getFullName = (agent) =>
  `${agent?.first_name || ''} ${agent?.last_name || ''}`.trim() ||
  'Unnamed Agent';

const getProfilePhotoUrl = (photo) => {
  if (!photo || typeof photo !== 'string') return null;

  const trimmedPhoto = photo.trim();

  if (!trimmedPhoto) return null;

  if (/^https?:\/\//i.test(trimmedPhoto)) {
    return trimmedPhoto;
  }

  const baseURL = (api.defaults.baseURL || '').replace(/\/api\/?$/, '');
  const path = trimmedPhoto.replace(/^\/+/, '');

  return baseURL ? `${baseURL}/${path}` : `/${path}`;
};

const getAvailability = (status) =>
  AVAILABILITY[status] || {
    label: status || 'Unknown',
    badge: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300',
  };

// Parse CSV while respecting quoted values and commas inside fields.
const parseCSV = (text) => {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const input = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];

    if (char === '"') {
      if (inQuotes && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(field.trim());
      field = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && input[i + 1] === '\n') i += 1;

      row.push(field.trim());

      if (row.some((value) => value !== '')) {
        rows.push(row);
      }

      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  row.push(field.trim());

  if (row.some((value) => value !== '')) {
    rows.push(row);
  }

  if (inQuotes) {
    throw new Error('The CSV file contains an unfinished quoted field.');
  }

  return rows;
};

const escapeCSV = (value) => {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadCSV = (filename, rows) => {
  const content = rows
    .map((row) => row.map(escapeCSV).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF', content], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
};

const AgentAvatar = ({
  agent,
  size = 'h-10 w-10',
  textSize = 'text-sm',
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  const photo = agent?.user?.profile_photo;
  const photoUrl = getProfilePhotoUrl(photo);

  const initials = getFullName(agent)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  useEffect(() => {
    setImageFailed(false);
  }, [photo]);

  return (
    <div
      className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 ${textSize}`}
    >
      {photoUrl && !imageFailed ? (
        <img
          src={photoUrl}
          alt={`${getFullName(agent)} profile`}
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        initials || '?'
      )}
    </div>
  );
};

const Agents = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [agents, setAgents] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [agentToDelete, setAgentToDelete] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [importing, setImporting] = useState(false);

  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [importMessage, setImportMessage] = useState('');
  const [importError, setImportError] = useState('');

  const loadAgents = async (isRefresh = false) => {
    try {
      setError('');

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await api.get('/agents');
      const data = response?.data?.data || [];

      setAgents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Load agents error:', err);

      setError(
        err?.response?.data?.message ||
          'Unable to load agents. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAgents();
  }, []);

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return agents.filter((agent) => {
      const fullName = getFullName(agent);
      const email = agent.user?.email || '';
      const role = agent.user?.role || '';
      const extension = String(agent.extension_number || '');
      const agentId = String(agent.agent_id ?? '');

      const matchesSearch =
        !query ||
        fullName.toLowerCase().includes(query) ||
        email.toLowerCase().includes(query) ||
        role.toLowerCase().includes(query) ||
        extension.toLowerCase().includes(query) ||
        agentId.includes(query);

      const matchesStatus =
        statusFilter === 'ALL' || agent.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [agents, search, statusFilter]);

  const totalAgents = agents.length;

  const availableAgents = agents.filter(
    (agent) => agent.status === 'AVAILABLE'
  ).length;

  const busyAgents = agents.filter(
    (agent) => agent.status === 'BUSY'
  ).length;

  const offlineAgents = agents.filter(
    (agent) => agent.status === 'OFFLINE'
  ).length;

  const openProfile = (agent) => setSelectedAgent(agent);

  // DELETE AGENT
  const handleDeleteAgent = async () => {
    if (!agentToDelete || deleting) return;

    try {
      setDeleting(true);
      setDeleteError('');
      setError('');
      setSuccessMessage('');

      await api.delete(`/agents/${agentToDelete.agent_id}`);

      setAgents((current) =>
        current.filter(
          (agent) => agent.agent_id !== agentToDelete.agent_id
        )
      );

      if (selectedAgent?.agent_id === agentToDelete.agent_id) {
        setSelectedAgent(null);
      }

      setSuccessMessage(
        `${getFullName(agentToDelete)} was deleted successfully.`
      );

      setAgentToDelete(null);
    } catch (err) {
      console.error('Delete agent error:', err);

      setDeleteError(
        err?.response?.data?.message ||
          'Unable to delete this agent. Please try again.'
      );
    } finally {
      setDeleting(false);
    }
  };

  // EXPORT ALL AGENTS CURRENTLY LOADED
  const handleExport = () => {
    setImportError('');
    setImportMessage('');

    if (!agents.length) {
      setError('There are no agents to export.');
      return;
    }

    const rows = [
      [
        'agent_id',
        'first_name',
        'last_name',
        'email',
        'extension_number',
        'availability',
        'account_status',
        'tenant_id',
        'created_at',
      ],
      ...agents.map((agent) => [
        agent.agent_id,
        agent.first_name,
        agent.last_name,
        agent.user?.email || '',
        agent.extension_number || '',
        agent.status || '',
        agent.user?.status || '',
        agent.tenant_id ?? '',
        agent.createdAt || '',
      ]),
    ];

    downloadCSV(
      `collectpro-agents-${new Date().toISOString().slice(0, 10)}.csv`,
      rows
    );

    setSuccessMessage('Agents exported successfully.');
    setError('');
  };

  // DOWNLOAD A TEMPLATE FOR NEW AGENTS
  const handleDownloadTemplate = () => {
    const rows = [
      ['email', 'first_name', 'last_name', 'extension_number'],
      ['agent@example.com', 'Jane', 'Wanjiku', '101'],
    ];

    downloadCSV('collectpro-agents-import-template.csv', rows);
  };

  // IMPORT AGENTS USING THE EXISTING CREATE USER ENDPOINT
  const handleImport = async (event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same file again after an import.
    event.target.value = '';

    if (!file) return;

    setImportError('');
    setImportMessage('');
    setError('');
    setSuccessMessage('');

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setImportError('Please select a CSV file.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setImportError('The CSV file must not exceed 5 MB.');
      return;
    }

    setImporting(true);

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length < 2) {
        throw new Error(
          'The CSV file has no agent records. Include a header row and at least one agent.'
        );
      }

      const headers = rows[0].map((header) =>
        header.trim().toLowerCase().replace(/^\uFEFF/, '')
      );

      const requiredHeaders = [
        'email',
        'first_name',
        'last_name',
      ];

      const missingHeaders = requiredHeaders.filter(
        (header) => !headers.includes(header)
      );

      if (missingHeaders.length) {
        throw new Error(
          `Missing required CSV columns: ${missingHeaders.join(', ')}. Download the template for the correct format.`
        );
      }

      const columnIndex = (name) => headers.indexOf(name);

      const importedEmails = new Set();
      const failures = [];
      let successCount = 0;

      const dataRows = rows.slice(1);

      for (let i = 0; i < dataRows.length; i += 1) {
        const row = dataRows[i];
        const lineNumber = i + 2;

        const email = (row[columnIndex('email')] || '').trim();
        const firstName = (row[columnIndex('first_name')] || '').trim();
        const lastName = (row[columnIndex('last_name')] || '').trim();
        const extensionIndex = columnIndex('extension_number');
        const extension =
          extensionIndex >= 0
            ? (row[extensionIndex] || '').trim()
            : '';

        if (!email || !firstName || !lastName) {
          failures.push(
            `Row ${lineNumber}: email, first name and last name are required.`
          );
          continue;
        }

        const emailKey = email.toLowerCase();

        if (importedEmails.has(emailKey)) {
          failures.push(
            `Row ${lineNumber}: duplicate email ${email}.`
          );
          continue;
        }

        importedEmails.add(emailKey);

        try {
          await createUser({
            email,
            role: 'AGENT',
            first_name: firstName,
            last_name: lastName,
            extension_number: extension || null,
          });

          successCount += 1;
        } catch (err) {
          failures.push(
            `Row ${lineNumber} (${email}): ${
              err?.response?.data?.message ||
              'Unable to create this agent.'
            }`
          );
        }
      }

      await loadAgents(true);

      if (successCount > 0) {
        setImportMessage(
          `Import finished: ${successCount} agent(s) created successfully.`
        );
      }

      if (failures.length > 0) {
        setImportError(
          `${failures.length} row(s) could not be imported:\n${failures.join('\n')}`
        );
      } else if (successCount === 0) {
        setImportError('No agents were imported.');
      }
    } catch (err) {
      console.error('Import agents error:', err);
      setImportError(
        err?.message || 'Unable to read the CSV file.'
      );
    } finally {
      setImporting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Agents
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Manage collection agents and their availability.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-blue-600"
          />
          <p className="mt-4 text-sm text-gray-500 dark:text-slate-400">
            Loading agents...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Agents
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Manage collection agents, linked accounts and availability.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => loadAgents(true)}
            disabled={refreshing || importing || deleting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw
              size={17}
              className={refreshing ? 'animate-spin' : ''}
            />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={importing || deleting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download size={17} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing || deleting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {importing ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Upload size={17} />
            )}
            {importing ? 'Importing...' : 'Import CSV'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleImport}
          />

          <button
            type="button"
            onClick={() => navigate('/agents/create')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Add Agent
          </button>
        </div>
      </div>

      {/* IMPORT TEMPLATE */}
      <div className="flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/40 dark:bg-blue-900/10">
        <div className="flex items-start gap-3">
          <FileSpreadsheet
            size={22}
            className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
          />
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Import agents from a spreadsheet
            </p>
            <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-slate-300">
              CSV files only, maximum 5 MB. Required columns: email,
              first_name and last_name. Extension is optional.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 sm:self-center dark:border-slate-600 dark:bg-slate-800 dark:text-blue-300"
        >
          <Download size={16} />
          Download Template
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => loadAgents()}
              className="font-medium underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* SUCCESS */}
      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss success message"
            className="rounded p-1 hover:bg-green-100 dark:hover:bg-green-900/40"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* IMPORT RESULT */}
      {importMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
          {importMessage}
        </div>
      )}

      {importError && (
        <div className="whitespace-pre-wrap break-words rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          {importError}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Agents"
          count={totalAgents}
          icon={Users}
          iconStyle="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
        />
        <SummaryCard
          title="Available"
          count={availableAgents}
          icon={UserCheck}
          iconStyle="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
        />
        <SummaryCard
          title="Busy"
          count={busyAgents}
          icon={PhoneCall}
          iconStyle="bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400"
        />
        <SummaryCard
          title="Offline"
          count={offlineAgents}
          icon={WifiOff}
          iconStyle="bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300"
        />
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 md:p-5">
          <div>
            <label
              htmlFor="agentSearch"
              className="mb-2 block text-xs font-medium text-gray-500 dark:text-slate-400"
            >
              Search Agents
            </label>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                id="agentSearch"
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, email, role, ID or extension..."
                className="h-11 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="agentStatusFilter"
              className="mb-2 block text-xs font-medium text-gray-500 dark:text-slate-400"
            >
              Agent Availability
            </label>

            <select
              id="agentStatusFilter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            >
              <option value="ALL">All Availability</option>
              {Object.entries(AVAILABILITY).map(([value, option]) => (
                <option key={value} value={value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* AGENT LIST */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-slate-700">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Collection Agents
          </h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            {filteredAgents.length} agent
            {filteredAgents.length === 1 ? '' : 's'} shown
          </p>
        </div>

        {filteredAgents.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-slate-700">
              <Users size={22} className="text-gray-400" />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
              No agents found
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              Try another search or change the availability filter.
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
              }}
              className="mt-4 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-slate-900/50">
                  <tr>
                    {[
                      'Agent Profile',
                      'Role',
                      'Status',
                      'Agent ID',
                      'Created',
                      'Actions',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="whitespace-nowrap px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                  {filteredAgents.map((agent) => {
                    const availability = getAvailability(agent.status);

                    return (
                      <tr
                        key={agent.agent_id}
                        className="transition hover:bg-gray-50 dark:hover:bg-slate-700/30"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <AgentAvatar agent={agent} />

                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {getFullName(agent)}
                              </p>
                              <p className="mt-1 max-w-56 truncate text-xs text-gray-500 dark:text-slate-400">
                                {agent.user?.email || 'No linked email'}
                              </p>
                              {agent.extension_number && (
                                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                  Ext. {agent.extension_number}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-700 dark:text-slate-300">
                          {agent.user?.role || '—'}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${availability.badge}`}
                          >
                            {availability.label}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-700 dark:text-slate-300">
                          #{agent.agent_id}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
                          {formatDate(agent.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => openProfile(agent)}
                              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                            >
                              <Eye size={15} />
                              View
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/agents/${agent.agent_id}/edit`)
                              }
                              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                            >
                              <Pencil size={15} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setAgentToDelete(agent);
                              }}
                              className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 hover:underline dark:text-red-400"
                            >
                              <Trash2 size={15} />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE AND TABLET CARDS */}
            <div className="divide-y divide-gray-200 dark:divide-slate-700 lg:hidden">
              {filteredAgents.map((agent) => {
                const availability = getAvailability(agent.status);

                return (
                  <div key={agent.agent_id} className="p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <AgentAvatar agent={agent} size="h-11 w-11" />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {getFullName(agent)}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${availability.badge}`}
                          >
                            {availability.label}
                          </span>
                        </div>

                        <p className="mt-1 break-words text-xs text-gray-500 dark:text-slate-400">
                          {agent.user?.email || 'No linked email'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <InfoItem
                        label="Role"
                        value={agent.user?.role || '—'}
                      />
                      <InfoItem
                        label="Agent ID"
                        value={`#${agent.agent_id}`}
                      />
                      <InfoItem
                        label="Extension"
                        value={agent.extension_number || 'Not assigned'}
                      />
                      <InfoItem
                        label="Created"
                        value={formatDate(agent.createdAt)}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-4 border-t border-gray-100 pt-4 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => openProfile(agent)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 dark:text-slate-300"
                      >
                        <Eye size={15} />
                        View Profile
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/agents/${agent.agent_id}/edit`)
                        }
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('');
                          setAgentToDelete(agent);
                        }}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {agentToDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setAgentToDelete(null);
              setDeleteError('');
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="deleteAgentTitle"
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                <AlertTriangle size={24} />
              </div>

              <div className="min-w-0 flex-1">
                <h2
                  id="deleteAgentTitle"
                  className="text-lg font-semibold text-gray-900 dark:text-white"
                >
                  Delete Agent?
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-slate-300">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {getFullName(agentToDelete)}
                  </span>
                  ?
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-slate-300">
                  Your current backend may also delete the linked login
                  account. Agents with assigned accounts or recorded
                  interactions may not be deletable.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!deleting) {
                    setAgentToDelete(null);
                    setDeleteError('');
                  }
                }}
                disabled={deleting}
                aria-label="Close delete confirmation"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            {deleteError && (
              <div className="mt-4 whitespace-pre-wrap rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setAgentToDelete(null);
                  setDeleteError('');
                }}
                disabled={deleting}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteAgent}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Delete Agent
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW PROFILE MODAL */}
      {selectedAgent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedAgent(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="agentProfileTitle"
            className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex items-start justify-between border-b border-gray-200 p-5 dark:border-slate-700">
              <div>
                <h2
                  id="agentProfileTitle"
                  className="text-lg font-semibold text-gray-900 dark:text-white"
                >
                  Agent Profile
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                  Agent #{selectedAgent.agent_id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAgent(null)}
                aria-label="Close profile"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5">
              <div className="flex items-center gap-4">
                <AgentAvatar
                  agent={selectedAgent}
                  size="h-14 w-14"
                  textSize="text-lg"
                />

                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    {getFullName(selectedAgent)}
                  </h3>
                  <p className="mt-1 break-words text-sm text-gray-500 dark:text-slate-400">
                    {selectedAgent.user?.email || 'No linked email'}
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getAvailability(selectedAgent.status).badge}`}
                  >
                    {getAvailability(selectedAgent.status).label}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <ProfileRow
                  icon={ShieldCheck}
                  label="User Role"
                  value={selectedAgent.user?.role || '—'}
                />
                <ProfileRow
                  icon={ShieldCheck}
                  label="Account Status"
                  value={selectedAgent.user?.status || 'Unknown'}
                />
                <ProfileRow
                  icon={Phone}
                  label="Extension"
                  value={selectedAgent.extension_number || 'Not assigned'}
                />
                <ProfileRow
                  icon={CalendarDays}
                  label="Date Created"
                  value={formatDate(selectedAgent.createdAt)}
                />
                <ProfileRow
                  icon={Users}
                  label="Linked User ID"
                  value={selectedAgent.user_id ?? 'Not linked'}
                />
                <ProfileRow
                  icon={Mail}
                  label="Tenant ID"
                  value={selectedAgent.tenant_id ?? '—'}
                />
              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedAgent(null)}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const agentId = selectedAgent.agent_id;
                    setSelectedAgent(null);
                    navigate(`/agents/${agentId}/edit`);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <Pencil size={16} />
                  Edit Agent
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SummaryCard = ({ title, count, icon: Icon, iconStyle }) => (
  <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm text-gray-500 dark:text-slate-400">{title}</p>
        <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
          {count}
        </p>
      </div>
      <div className={`rounded-lg p-3 ${iconStyle}`}>
        <Icon size={20} />
      </div>
    </div>
  </div>
);

const InfoItem = ({ label, value }) => (
  <div className="min-w-0">
    <p className="text-xs text-gray-500 dark:text-slate-400">{label}</p>
    <p className="mt-1 break-words text-sm text-gray-800 dark:text-slate-200">
      {value}
    </p>
  </div>
);

const ProfileRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3">
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-slate-700">
      <Icon size={17} className="text-gray-600 dark:text-slate-300" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-xs text-gray-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  </div>
);

export default Agents;
