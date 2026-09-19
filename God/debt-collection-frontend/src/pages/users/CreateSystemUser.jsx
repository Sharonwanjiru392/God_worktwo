import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUser } from '../../services/userService';

const CreateSystemUser = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'TENANT_ADMIN',
    tenant_id: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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

    if (!formData.password) {
      setError('Password is required.');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (
      formData.role !== 'SUPER_ADMIN' &&
      !formData.tenant_id
    ) {
      setError('Tenant ID is required for this role.');
      return;
    }

    try {
      setLoading(true);

      const payload = {
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
        tenant_id:
          formData.role === 'SUPER_ADMIN'
            ? null
            : Number(formData.tenant_id),
      };

      await createUser(payload);

      setSuccess('System user created successfully.');

      setTimeout(() => {
        navigate('/system-users');
      }, 1000);
    } catch (err) {
      console.error('Create system user error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to create system user.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">

      {/* Header */}
      <div className="mb-8">
        <button
          type="button"
          onClick={() => navigate('/system-users')}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline mb-4"
        >
          ← Back to System Users
        </button>

        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Create System User
        </h1>

        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Create a new platform user and assign their role.
        </p>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-6 p-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 rounded-lg border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
          <p className="text-sm text-green-700 dark:text-green-400">
            {success}
          </p>
        </div>
      )}

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm transition-colors"
      >

        <div className="p-6 md:p-8">

          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
              User Information
            </h2>

            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Enter the login and access details for this user.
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
                placeholder="user@company.com"
                autoComplete="email"
                disabled={loading}
                required
                className="w-full h-11 px-3.5 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  disabled={loading}
                  required
                  className="w-full h-11 px-3.5 pr-16 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              <p className="text-xs text-gray-500 dark:text-slate-400 mt-2">
                Password must contain at least 8 characters.
              </p>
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
                disabled={loading}
                className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
              >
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

                <option value="SUPER_ADMIN">
                  Super Admin
                </option>
              </select>
            </div>

            {/* Tenant ID */}
            {formData.role !== 'SUPER_ADMIN' && (
              <div className="md:col-span-2">
                <label
                  htmlFor="tenant_id"
                  className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
                >
                  Tenant ID
                </label>

                <input
                  id="tenant_id"
                  name="tenant_id"
                  type="number"
                  min="1"
                  value={formData.tenant_id}
                  onChange={handleChange}
                  placeholder="Enter tenant ID"
                  disabled={loading}
                  required
                  className="w-full h-11 px-3.5 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                />

                <p className="text-xs text-gray-500 dark:text-slate-400 mt-2">
                  The user will belong to this tenant.
                </p>
              </div>
            )}

          </div>

        </div>

        {/* Footer */}
        <div className="px-6 md:px-8 py-5 bg-gray-50 dark:bg-slate-900/50 border-t border-gray-200 dark:border-slate-700 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">

          <button
            type="button"
            onClick={() => navigate('/system-users')}
            disabled={loading}
            className="px-5 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-white dark:hover:bg-slate-800 transition disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create User'}
          </button>

        </div>

      </form>

    </div>
  );
};

export default CreateSystemUser;