import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getUserById, updateUser } from '../../../services/userService';
import { getTenantRoles } from '../../../services/tenantRoleService';

const EditUser = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [formData, setFormData] = useState({
    email: '',
    role: 'AGENT',
    status: 'PENDING',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [customRoles,setCustomRoles]=useState([]);

  useEffect(() => {
    const loadUser = async () => {
      try {
        setLoading(true);
        setError('');

        const [response,roleResponse] = await Promise.all([getUserById(id),getTenantRoles()]);
        setCustomRoles(roleResponse.data||[]);
        const user = response?.data;

        if (!user) {
          setError('User not found.');
          return;
        }

        setFormData({
          email: user.email || '',
          role: user.role || 'AGENT',
          status: user.status || 'PENDING',
          custom_role_id: user.custom_role_id ? String(user.custom_role_id) : '',
        });
      } catch (err) {
        console.error('Load user error:', err);
        setError(
          err.response?.data?.message || 'Failed to load user.'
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
      ...(name === 'role' ? {custom_role_id:''} : {}),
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
        custom_role_id: formData.custom_role_id ? Number(formData.custom_role_id) : null,
      });

      setSuccess('User updated successfully.');

      setTimeout(() => {
        navigate('/users');
      }, 800);
    } catch (err) {
      console.error('Update user error:', err);
      setError(
        err.response?.data?.message || 'Failed to update user.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-8">
        <button
          type="button"
          onClick={() => navigate('/users')}
          className="mb-4 text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          ← Back to Users
        </button>

        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Edit User
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Update this user's account information, role and status.
        </p>
      </div>

      {loading && (
        <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Loading user...
          </p>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
          <p className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      {success && (
        <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-900/20">
          <p className="text-sm text-green-700 dark:text-green-400">
            {success}
          </p>
        </div>
      )}

      {!loading && !error && (
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <div className="p-6 md:p-8">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                User Information
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                Manage the user's account details and organization access.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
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
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="custom_role_id" className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300">Custom permissions</label>
                <select id="custom_role_id" name="custom_role_id" value={formData.custom_role_id} onChange={handleChange} disabled={saving} className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white">
                  <option value="">Use standard {formData.role.replaceAll('_',' ')} permissions</option>
                  {customRoles.filter(role=>role.base_role===formData.role).map(role=><option key={role.tenant_role_id} value={role.tenant_role_id}>{role.name}</option>)}
                </select>
              </div>

              <div>
                <label
                  htmlFor="role"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
                >
                  Role
                </label>

                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  disabled={saving}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                >
                  <option value="AGENT">Agent</option>
                  <option value="MANAGER">Manager</option>
                  <option value="FINANCE_OFFICER">Finance Officer</option>
                  <option value="QA_OFFICER">QA Officer</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="status"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
                >
                  Status
                </label>

                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  disabled={saving}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                >
                  <option value="PENDING">Pending</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>

            {formData.status === 'PENDING' && (
              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                  Pending activation
                </p>
                <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                  This account has not completed activation. Make sure the
                  user's invitation and activation process is handled correctly.
                </p>
              </div>
            )}

            <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
              <p className="text-sm text-blue-700 dark:text-blue-400">
                Active users can access their accounts, inactive users are
                disabled, and pending users have not completed activation.
                Your backend must enforce these rules when saving changes.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-6 py-5 dark:border-slate-700 dark:bg-slate-900/50 sm:flex-row sm:justify-end md:px-8">
            <button
              type="button"
              onClick={() => navigate('/users')}
              disabled={saving}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-white disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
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
