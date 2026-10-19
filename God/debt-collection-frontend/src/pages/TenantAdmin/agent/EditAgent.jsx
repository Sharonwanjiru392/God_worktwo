
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  UserRound,
  Save,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  getAgentById,
  updateAgent,
} from '../../../services/agentService';

const EditAgent = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    extension_number: '',
    status: 'ACTIVE',
    user_id: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadAgent = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getAgentById(id);
        const agent = response?.data;

        if (!agent) {
          setError('Agent details could not be found.');
          return;
        }

        setFormData({
          first_name: agent.first_name || '',
          last_name: agent.last_name || '',
          extension_number: agent.extension_number || '',
          status: agent.status || 'ACTIVE',
          user_id: agent.user_id ?? '',
        });
      } catch (err) {
        console.error('Load agent error:', err);

        setError(
          err?.response?.data?.message ||
            'Unable to load agent details. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadAgent();
    } else {
      setError('Agent ID is missing.');
      setLoading(false);
    }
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

    if (!formData.first_name.trim()) {
      setError('First name is required.');
      return;
    }

    if (!formData.last_name.trim()) {
      setError('Last name is required.');
      return;
    }

    try {
      setSaving(true);

      const payload = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        extension_number:
          formData.extension_number.trim() || null,
        status: formData.status,
        user_id: formData.user_id
          ? Number(formData.user_id)
          : null,
      };

      await updateAgent(id, payload);

      setSuccess('Agent updated successfully.');

      setTimeout(() => {
        navigate('/agents');
      }, 700);
    } catch (err) {
      console.error('Update agent error:', err);

      setError(
        err?.response?.data?.message ||
          'Unable to update agent. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-blue-600"
          />
          <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
            Loading agent details...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => navigate('/agents')}
          className="mt-1 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 text-gray-600 transition hover:bg-gray-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <ArrowLeft size={18} />
        </button>

        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Edit Agent
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Update the agent's information and account status.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4 dark:border-slate-700">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
            <UserRound
              size={20}
              className="text-blue-600 dark:text-blue-400"
            />
          </div>

          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Agent Information
            </h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
              Agent ID: {id}
            </p>
          </div>
        </div>

        <div className="space-y-6 p-5 md:p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="first_name"
                className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
              >
                First Name *
              </label>
              <input
                id="first_name"
                name="first_name"
                type="text"
                value={formData.first_name}
                onChange={handleChange}
                required
                disabled={saving}
                className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="last_name"
                className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
              >
                Last Name *
              </label>
              <input
                id="last_name"
                name="last_name"
                type="text"
                value={formData.last_name}
                onChange={handleChange}
                required
                disabled={saving}
                className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="extension_number"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Extension Number
            </label>
            <input
              id="extension_number"
              name="extension_number"
              type="text"
              value={formData.extension_number}
              onChange={handleChange}
              disabled={saving}
              placeholder="e.g. 101"
              className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="status"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Account Status
            </label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              disabled={saving}
              className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
            <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
              This represents the agent's CollectPro account status.
            </p>
          </div>

          <div>
            <label
              htmlFor="user_id"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Linked User ID
            </label>
            <input
              id="user_id"
              name="user_id"
              type="number"
              min="1"
              value={formData.user_id}
              onChange={handleChange}
              disabled={saving}
              placeholder="Optional"
              className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
            <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
              Leave empty if the agent has no linked user account.
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:justify-end md:px-6 dark:border-slate-700">
          <button
            type="button"
            onClick={() => navigate('/agents')}
            disabled={saving}
            className="inline-flex items-center justify-center rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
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

export default EditAgent;
