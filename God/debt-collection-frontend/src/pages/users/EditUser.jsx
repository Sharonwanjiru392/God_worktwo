import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getUserById, updateUser } from '../../services/userService';

const EditUser = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    role: '',
    status: ''
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchUser();
  }, [id]);

  const fetchUser = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await getUserById(id);
      const user = response.data;

      setFormData({
        email: user.email || '',
        role: user.role || '',
        status: user.status || 'ACTIVE'
      });
    } catch (err) {
      console.error('Failed to load user:', err);

      setError(
        err.response?.data?.message ||
        'Failed to load user.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      await updateUser(id, {
        email: formData.email,
        role: formData.role,
        status: formData.status
      });

      setSuccess('User updated successfully.');

      setTimeout(() => {
        navigate(`/system-users/${id}`);
      }, 800);
    } catch (err) {
      console.error('Failed to update user:', err);

      setError(
        err.response?.data?.message ||
        'Failed to update user.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full">
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm p-10 text-center">
          <p className="text-gray-500 dark:text-slate-400">
            Loading user...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">

      {/* Header */}
      <div className="mb-8">

        <Link
          to={`/system-users/${id}`}
          className="inline-block mb-3 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← Back to User Details
        </Link>

        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Edit User
        </h1>

        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Update the user's account information and access.
        </p>

      </div>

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

      {/* Form */}
      <div className="max-w-2xl">

        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm"
        >

          <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              Account Information
            </h2>
          </div>

          <div className="p-6 space-y-6">

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
              >
                Email Address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                required
                className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="SUPER_ADMIN">
                  Super Admin
                </option>

                <option value="TENANT_ADMIN">
                  Tenant Admin
                </option>

                <option value="MANAGER">
                  Manager
                </option>

                <option value="AGENT">
                  Agent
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
                required
                className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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

          {/* Actions */}
          <div className="px-6 py-4 border-t border-gray-200 dark:border-slate-700 flex flex-col sm:flex-row sm:justify-end gap-3">

            <Link
              to={`/system-users/${id}`}
              className="inline-flex items-center justify-center px-4 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
};

export default EditUser;