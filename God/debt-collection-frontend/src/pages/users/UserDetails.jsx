import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getUserById, resetUserPassword, deleteUser } from '../../services/userService';

const UserDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  useEffect(() => {
    fetchUser();
  }, [id]);

  const fetchUser = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await getUserById(id);

      setUser(response.data);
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

  const formatRole = (role) => {
    if (!role) return '—';

    return role
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  const formatDate = (date) => {
    if (!date) return '—';

    return new Date(date).toLocaleString();
  };

  const getInitial = () => {
    return user?.email?.charAt(0).toUpperCase() || 'U';
  };

  const handleResetPassword = async (event) => {
  event.preventDefault();

  setResetError('');
  setResetSuccess('');

  if (!newPassword || !confirmPassword) {
    setResetError('Both password fields are required.');
    return;
  }

  if (newPassword.length < 8) {
    setResetError('Password must be at least 8 characters long.');
    return;
  }

  if (newPassword !== confirmPassword) {
    setResetError('Passwords do not match.');
    return;
  }

  try {
    setResetLoading(true);

    await resetUserPassword(id, newPassword);

    setNewPassword('');
    setConfirmPassword('');
    setResetSuccess('Password reset successfully.');
  } catch (err) {
    console.error('Failed to reset password:', err);

    setResetError(
      err.response?.data?.message ||
      'Failed to reset password.'
    );
  } finally {
    setResetLoading(false);
  }
};
const handleDeleteUser = async () => {
  const confirmed = window.confirm(
    `Are you sure you want to delete ${user.email}? This action cannot be undone.`
  );

  if (!confirmed) {
    return;
  }

  try {
    setError('');

    await deleteUser(id);

    navigate('/system-users');
  } catch (err) {
    console.error('Failed to delete user:', err);

    setError(
      err.response?.data?.message ||
      'Failed to delete user.'
    );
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

  if (error) {
    return (
      <div className="w-full">

        <div className="mb-6">
          <Link
            to="/system-users"
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            ← Back to System Users
          </Link>
        </div>

        <div className="p-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>

          <button
            onClick={fetchUser}
            className="mt-2 text-sm font-medium text-red-700 dark:text-red-400 hover:underline"
          >
            Try again
          </button>
        </div>

      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full">

        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm p-10 text-center">
          <p className="text-gray-600 dark:text-slate-300 font-medium">
            User not found
          </p>

          <Link
            to="/system-users"
            className="inline-block mt-3 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Back to System Users
          </Link>
        </div>

      </div>
    );
  }

  return (
    <div className="w-full">

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">

        <div>
          <Link
            to="/system-users"
            className="inline-block mb-3 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            ← Back to System Users
          </Link>

          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            User Details
          </h1>

          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            View and manage this system user.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            onClick={() => navigate(`/system-users/${user.user_id}/edit`)}
            className="inline-flex items-center justify-center px-4 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition"
          >
            Edit User
          </button>

         <button type="button" onClick={() => {setShowResetPassword(true);
         setResetError('');
         setResetSuccess('');}}
         className="inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition">
            Reset Password
            </button>

        </div>

      </div>

      {/* User profile */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden mb-6">

        <div className="p-6">

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">

            <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 flex items-center justify-center text-2xl font-bold">
              {getInitial()}
            </div>

            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {user.email}
              </h2>

              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                User ID: {user.user_id}
              </p>
            </div>

            <div className="sm:ml-auto">

              <span
                className={`inline-flex px-3 py-1.5 rounded-full text-xs font-semibold ${
                  user.status === 'ACTIVE'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {user.status}
              </span>

            </div>

          </div>

        </div>

      </div>

      {showResetPassword && (
  <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm mb-6">

    <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between">
      <div>
        <h2 className="font-semibold text-gray-800 dark:text-white">
          Reset Password
        </h2>

        <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
          Set a new password for this user.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setShowResetPassword(false);
          setNewPassword('');
          setConfirmPassword('');
          setResetError('');
          setResetSuccess('');
        }}
        className="text-sm text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-white"
      >
        Cancel
      </button>
    </div>

    <form
      onSubmit={handleResetPassword}
      className="p-6 space-y-5"
    >

      {resetError && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">
            {resetError}
          </p>
        </div>
      )}

      {resetSuccess && (
        <div className="p-3 rounded-lg border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
          <p className="text-sm text-green-700 dark:text-green-400">
            {resetSuccess}
          </p>
        </div>
      )}

      {/* New Password */}
      <div>
        <label
          htmlFor="newPassword"
          className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
        >
          New Password
        </label>

        <input
          id="newPassword"
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          placeholder="Enter new password"
          autoComplete="new-password"
          className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      {/* Confirm Password */}
      <div>
        <label
          htmlFor="confirmPassword"
          className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2"
        >
          Confirm Password
        </label>

        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="Confirm new password"
          autoComplete="new-password"
          className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      <div className="flex justify-end">

        <button
          type="submit"
          disabled={resetLoading}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition"
        >
          {resetLoading ? 'Resetting...' : 'Reset Password'}
        </button>

      </div>

    </form>

  </div>
)}

      {/* Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Account information */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm">

          <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              Account Information
            </h2>
          </div>

          <div className="p-6 space-y-5">

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                Email
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1 break-all">
                {user.email}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                Role
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1">
                {formatRole(user.role)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                Status
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1">
                {user.status || '—'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                User ID
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1">
                {user.user_id}
              </p>
            </div>

          </div>

        </div>

        {/* Tenant information */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm">

          <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              Tenant Information
            </h2>
          </div>

          <div className="p-6 space-y-5">

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                Tenant
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1">
                {user.tenant_id ?? 'Platform'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                Tenant ID
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1">
                {user.tenant_id ?? '—'}
              </p>
            </div>

          </div>

        </div>

        {/* Dates */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm">

          <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              Account Dates
            </h2>
          </div>

          <div className="p-6 space-y-5">

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                Created
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1">
                {formatDate(user.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                Last Updated
              </p>

              <p className="text-sm text-gray-900 dark:text-white mt-1">
                {formatDate(user.updatedAt)}
              </p>
            </div>

          </div>

        </div>

        {/* User actions */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm">

          <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
            <h2 className="font-semibold text-gray-800 dark:text-white">
              Account Actions
            </h2>
          </div>

          <div className="p-6 space-y-3">

            <button
              type="button"
              onClick={() => alert('Activate/deactivate will be implemented next.')}
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition"
            >
              {user.status === 'ACTIVE'
                ? 'Deactivate User'
                : 'Activate User'}
            </button>

            <button type="button"onClick={handleDeleteUser}className="w-full px-4 py-2.5 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-medium rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition"
            > Delete User</button>

          </div>

        </div>

      </div>

    </div>
  );
};

export default UserDetails;