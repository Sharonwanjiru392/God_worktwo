import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getUserById, updateUser } from '../../services/userService';

const EditUser = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [formData, setFormData] = useState({
    email: '',
    role: 'AGENT',
    status: 'ACTIVE',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadUser = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getUserById(id);
        const user = response?.data;

        if (!user) {
          setError('User not found.');
          return;
        }

        setFormData({
          email: user.email || '',
          role: user.role || 'AGENT',
          status: user.status || 'ACTIVE',
        });
      } catch (err) {
        console.error('Load user error:', err);

        setError(
          err.response?.data?.message ||
            'Failed to load user.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!formData.email.trim()) {
      setError('Email address is required.');
      return;
    }

    try {
      setSaving(true);

      await updateUser(id, {
        email: formData.email.trim(),
        role: formData.role,
        status: formData.status,
      });

      setSuccess('User updated successfully.');

      setTimeout(() => {
        navigate('/users');
      }, 800);
    } catch (err) {
      console.error('Update user error:', err);

      setError(
        err.response?.data?.message ||
          'Failed to update user.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">

      {/* Header */}
      <div className="mb-8">
        <button
          type="button"
          onClick={() => navigate('/users')}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline mb-4"
        >
          ← Back to Users
        </button>

        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Edit User
        </h1>

        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Update this user's account access, role and status.
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="mb-6 p-4 rounded-lg border border-gray-200 bg-gray-50 dark:bg-slate-800 dark:border-slate-700">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Loading user...
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 p-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="mb-6 p-4 rounded-lg border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
          <p className="text-sm text-green-700 dark:text-green-400">
            {success}
          </p>
        </div>
      )}

      {!loading && !error && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm"
        >
          <div className="p-6 md:p-8">

            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                User Information
              </h2>

              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                Modify the user's account information and access.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Email */}
              <div className="md:col-span-2">
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={saving}
                  required
                  className="w-full h-11 px-3.5 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                />
              </div>

              {/* Role */}
              <div>
                <label
                  htmlFor="role"
                  className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
                >
                  Role
                </label>

                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  disabled={saving}
                  className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                >
                  <option value="AGENT">
                    Agent
                  </option>

                  <option value="MANAGER">
                    Manager
                  </option>

                  <option value="FINANCE_OFFICER">
                    Finance Officer
                  </option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label
                  htmlFor="status"
                  className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
                >
                  Status
                </label>

                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  disabled={saving}
                  className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                >
                  <option value="ACTIVE">
                    Active
                  </option>

                  <option value="INACTIVE">
                    Inactive
                  </option>
                </select>
              </div>

            </div>

            {/* Notice */}
            <div className="mt-6 p-4 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800">
              <p className="text-sm text-blue-700 dark:text-blue-400">
                Changing the status to Inactive will prevent this
                user from being treated as an active organization user.
              </p>
            </div>

          </div>

          {/* Footer */}
          <div className="px-6 md:px-8 py-5 bg-gray-50 dark:bg-slate-900/50 border-t border-gray-200 dark:border-slate-700 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">

            <button
              type="button"
              onClick={() => navigate('/users')}
              disabled={saving}
              className="px-5 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-white dark:hover:bg-slate-800 transition disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

          </div>
        </form>
      )}

    </div>
  );
};

export default EditUser;