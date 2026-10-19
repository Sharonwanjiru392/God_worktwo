
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  UserRound,
  Pencil,
  RefreshCw,
  Mail,
  ShieldCheck,
  CalendarDays,
  Hash,
  CheckCircle2,
  Clock3,
  XCircle,
  Camera,
  LoaderCircle,
} from 'lucide-react';
import {
  getUserById,
  uploadProfilePhoto,
} from '../../../services/userService';

const API_BASE_URL = 'http://localhost:4000';

const UserDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoMessage, setPhotoMessage] = useState('');
  const [photoError, setPhotoError] = useState('');

  useEffect(() => {
    const loadUser = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getUserById(id);
        const userData = response?.data;

        if (!userData) {
          setError('User details could not be found.');
          return;
        }

        setUser(userData);
      } catch (err) {
        console.error('Load user details error:', err);

        setError(
          err?.response?.data?.message ||
            'Unable to load user details. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadUser();
    } else {
      setError('User ID is missing.');
      setLoading(false);
    }
  }, [id]);

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same file again.
    event.target.value = '';

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      setPhotoError('Please choose a JPG, PNG or WEBP image.');
      setPhotoMessage('');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('The photo must be 5 MB or smaller.');
      setPhotoMessage('');
      return;
    }

    try {
      setUploadingPhoto(true);
      setPhotoError('');
      setPhotoMessage('');

      const response = await uploadProfilePhoto(id, file);

      if (response?.success && response?.data?.profile_photo) {
        setUser((currentUser) => ({
          ...currentUser,
          profile_photo: response.data.profile_photo,
        }));

        setPhotoMessage('Profile photo updated successfully.');
      } else {
        setPhotoError(
          response?.message || 'Unable to upload profile photo.'
        );
      }
    } catch (err) {
      console.error('Profile photo upload error:', err);

      setPhotoError(
        err?.response?.data?.message ||
          'Unable to upload profile photo. Please try again.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const getStatusStyle = (status) => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';

      case 'PENDING':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';

      case 'INACTIVE':
        return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300';

      default:
        return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
        return <CheckCircle2 size={16} />;

      case 'PENDING':
        return <Clock3 size={16} />;

      case 'INACTIVE':
        return <XCircle size={16} />;

      default:
        return <Clock3 size={16} />;
    }
  };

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
        <div className="text-center">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-blue-600"
          />
          <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
            Loading user details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <button
          type="button"
          onClick={() => navigate('/users')}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          <ArrowLeft size={17} />
          Back to Users
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-900/20">
          <p className="text-sm text-red-700 dark:text-red-300">
            {error || 'User details could not be found.'}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 text-sm font-medium text-red-700 underline dark:text-red-300"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const roleLabels = {
    SUPER_ADMIN: 'Super Admin',
    TENANT_ADMIN: 'Tenant Admin',
    MANAGER: 'Manager',
    AGENT: 'Agent',
    FINANCE_OFFICER: 'Finance Officer',
    QA_OFFICER: 'QA Officer',
  };

  const roleLabel = roleLabels[user.role] || user.role || 'Not assigned';

  const profilePhotoUrl = user.profile_photo
    ? `${API_BASE_URL}${user.profile_photo}`
    : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => navigate('/users')}
            className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-600 transition hover:bg-gray-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Back to users"
          >
            <ArrowLeft size={18} />
          </button>

          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              User Profile
            </h1>

            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              View this user's account information, role and status.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/users/${id}/edit`)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Pencil size={16} />
          Edit User
        </button>
      </div>

      {/* Profile summary */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center dark:border-slate-700">
          {/* Profile photo */}
          <div className="relative h-14 w-14 shrink-0">
            {profilePhotoUrl ? (
              
<img
  key={profilePhotoUrl}
  src={profilePhotoUrl}
  alt="User profile"
  onLoad={() => console.log('Profile photo loaded successfully')}
  onError={(event) => {
    console.error('Profile photo failed:', event.currentTarget.src);
    console.error('Check the Network tab for the image request.');
  }}
  className="h-14 w-14 rounded-xl border border-gray-200 object-cover dark:border-slate-600"
/>

            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30">
                <UserRound
                  size={28}
                  className="text-blue-600 dark:text-blue-400"
                />
              </div>
            )}

            <label
              title="Change profile photo"
              className={`absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 dark:border-slate-900 ${
                uploadingPhoto
                  ? 'cursor-not-allowed opacity-60'
                  : 'cursor-pointer'
              }`}
            >
              {uploadingPhoto ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Camera size={14} />
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploadingPhoto}
                onChange={handlePhotoUpload}
              />
            </label>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-semibold text-gray-900 dark:text-white">
              {user.email || 'No email available'}
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              User ID: {user.user_id ?? id}
            </p>

            {photoMessage && (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                {photoMessage}
              </p>
            )}

            {photoError && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                {photoError}
              </p>
            )}
          </div>

          <span
            className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(user.status)}`}
          >
            {getStatusIcon(user.status)}
            {user.status || 'Unknown'}
          </span>
        </div>

        {/* User information */}
        <div className="p-5 md:p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Account Information
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              Details associated with this CollectPro user account.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Email */}
            <div className="rounded-lg border border-gray-200 p-4 dark:border-slate-700">
              <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400">
                <Mail size={17} />
                <span className="text-sm">Email Address</span>
              </div>

              <p className="mt-2 break-all text-sm font-medium text-gray-900 dark:text-white">
                {user.email || 'Not available'}
              </p>
            </div>

            {/* Role */}
            <div className="rounded-lg border border-gray-200 p-4 dark:border-slate-700">
              <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400">
                <ShieldCheck size={17} />
                <span className="text-sm">Assigned Role</span>
              </div>

              <p className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                {roleLabel}
              </p>
            </div>

            {/* Status */}
            <div className="rounded-lg border border-gray-200 p-4 dark:border-slate-700">
              <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400">
                {getStatusIcon(user.status)}
                <span className="text-sm">Account Status</span>
              </div>

              <p className="mt-2">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(user.status)}`}
                >
                  {user.status || 'Unknown'}
                </span>
              </p>
            </div>

            {/* User ID */}
            <div className="rounded-lg border border-gray-200 p-4 dark:border-slate-700">
              <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400">
                <Hash size={17} />
                <span className="text-sm">User ID</span>
              </div>

              <p className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                {user.user_id ?? id}
              </p>
            </div>

            {/* Created date */}
            <div className="rounded-lg border border-gray-200 p-4 dark:border-slate-700 md:col-span-2">
              <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400">
                <CalendarDays size={17} />
                <span className="text-sm">Date Created</span>
              </div>

              <p className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                {formatDate(user.createdAt || user.created_at)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Invitation status */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
            <Mail
              size={20}
              className="text-blue-600 dark:text-blue-400"
            />
          </div>

          <div className="min-w-0">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Invitation & Activation
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              {user.status === 'PENDING'
                ? 'This user has not completed account activation.'
                : user.status === 'ACTIVE'
                  ? 'This user account is active.'
                  : 'This account is not currently active.'}
            </p>

            {user.status === 'PENDING' && user.invitation_expires_at && (
              <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                Invitation expiry: {formatDate(user.invitation_expires_at)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetails;
