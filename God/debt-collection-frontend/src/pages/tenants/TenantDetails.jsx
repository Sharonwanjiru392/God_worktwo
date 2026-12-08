import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  getTenantById,
  updateTenant,
  activateTenant,
  deactivateTenant,
  resetTenantAdminPassword,
  uploadTenantLogo,
} from '../../services/tenantService';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '');

const TenantDetails = () => {
  const { id } = useParams();

  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [logoSaving, setLogoSaving] = useState(false);

  const fetchTenant = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getTenantById(id);
      setTenant(response.data);
      setTarget(response.data.monthly_collection_target || '');
      setAdminEmail(response.data.admin_email || response.data.users?.[0]?.email || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tenant');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenant();
  }, [id]);

  const handleUpdateTarget = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await updateTenant(id, { monthly_collection_target: Number(target) });
      setSuccess('Monthly collection target updated successfully');
      setEditing(false);
      fetchTenant();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update target');
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async () => {
    if (!window.confirm('Activate this tenant?')) return;
    try {
      setActionLoading(true);
      await activateTenant(id);
      setSuccess('Tenant activated successfully');
      fetchTenant();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to activate');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeactivate = async () => {
    if (!window.confirm('Deactivate this tenant?')) return;
    try {
      setActionLoading(true);
      await deactivateTenant(id);
      setSuccess('Tenant deactivated successfully');
      fetchTenant();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to deactivate');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAdminPassword = async (event) => {
    event.preventDefault();
    setPasswordSaving(true); setError(''); setSuccess('');
    try {
      const result = await resetTenantAdminPassword(id, { password: newPassword, admin_email: adminEmail });
      setAdminEmail(result.data.email);
      setNewPassword('');
      setSuccess(`Password updated for ${result.data.email}. Share it with the Tenant Admin using a private channel.`);
      await fetchTenant();
    } catch (err) { setError(err.response?.data?.message || 'Failed to update Tenant Admin password.'); }
    finally { setPasswordSaving(false); }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoSaving(true); setError(''); setSuccess('');
    try {
      await uploadTenantLogo(id, file);
      setSuccess('Tenant logo uploaded successfully.');
      await fetchTenant();
    } catch (err) { setError(err.response?.data?.message || 'Failed to upload tenant logo.'); }
    finally { setLogoSaving(false); event.target.value = ''; }
  };

  const formatCurrency = (value) => {
    if (!value && value !== 0) return '—';
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(Number(value));
  };

  const getStatusBadge = (status) => {
    const styles = {
      ACTIVE: 'bg-green-100 text-green-700',
      INACTIVE: 'bg-gray-100 text-gray-700',
      TRIAL: 'bg-blue-100 text-blue-700',
      LOCKED: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-700'}`}>
        {status}
      </span>
    );
  };

  if (loading) {
    return <div className="p-12 text-center text-gray-500">Loading tenant...</div>;
  }

  if (error && !tenant) {
    return (
      <div className="p-8">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
        <Link to="/tenants" className="text-blue-600 mt-4 inline-block">← Back to Tenants</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="mb-6">
        <Link to="/tenants" className="text-sm text-blue-600 hover:underline">
          ← Back to Tenants
        </Link>
        <div className="flex items-center justify-between mt-2">
          <div>
            <div className="flex items-center gap-3">
              {tenant.logo_url ? <img src={`${API_ORIGIN}${tenant.logo_url}`} alt={`${tenant.tenant_name} logo`} className="h-12 w-12 rounded-xl border border-gray-200 object-cover"/> : <span className="grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-lg font-semibold text-blue-700">{tenant.tenant_name?.slice(0, 1)?.toUpperCase() || 'T'}</span>}
              <div><h1 className="text-2xl font-bold text-gray-800">{tenant.tenant_name}</h1>
            <p className="text-gray-500 mt-1">Tenant ID: {tenant.tenant_id}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {getStatusBadge(tenant.status)}
            
            {tenant.status === 'ACTIVE' ? (
              <button
                onClick={handleDeactivate}
                disabled={actionLoading}
                className="px-4 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
              >
                {actionLoading ? '...' : 'Deactivate'}
              </button>
            ) : (
              <button
                onClick={handleActivate}
                disabled={actionLoading}
                className="px-4 py-2 text-sm font-medium text-green-600 border border-green-200 rounded-lg hover:bg-green-50 disabled:opacity-50"
              >
                {actionLoading ? '...' : 'Activate'}
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">{error}</div>
      )}
      {success && (
        <div className="mb-4 p-4 bg-green-50 text-green-600 rounded-lg border border-green-100">{success}</div>
      )}

      {/* Info Card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-6">
        <section className="grid gap-6 border-b border-gray-100 pb-6 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-700">Tenant Admin access</h2>
            <p className="mt-1 text-xs text-gray-500">These credentials are used by the tenant’s login page.</p>
            <p className="mt-4 text-xs text-gray-500">Admin email</p>
            <p className="mt-1 font-medium text-gray-900">{adminEmail || 'Not linked yet — enter the original admin email below to restore access.'}</p>
          </div>
          <form onSubmit={handleAdminPassword} className="space-y-3">
            {!adminEmail && <label className="block text-xs font-medium text-gray-600">Original Tenant Admin email<input type="email" required value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"/></label>}
            <label className="block text-xs font-medium text-gray-600">New password<input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="At least 8 characters"/></label>
            <button type="submit" disabled={passwordSaving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">{passwordSaving ? 'Updating…' : 'Set new password'}</button>
          </form>
        </section>
        <section className="flex flex-wrap items-center gap-4 border-b border-gray-100 pb-6">
          <div><h2 className="text-sm font-semibold uppercase tracking-wider text-gray-700">Tenant logo</h2><p className="mt-1 text-xs text-gray-500">JPG, PNG, or WEBP · up to 5 MB</p></div>
          <label className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">{logoSaving ? 'Uploading…' : 'Upload logo'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={logoSaving} onChange={handleLogoUpload} className="sr-only"/></label>
        </section>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-500">Tenant Name</p>
            <p className="font-medium text-gray-900 mt-1">{tenant.tenant_name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Status</p>
            <div className="mt-1">{getStatusBadge(tenant.status)}</div>
          </div>
          <div>
            <p className="text-sm text-gray-500">Created At</p>
            <p className="font-medium text-gray-900 mt-1">
              {tenant.createdAt ? new Date(tenant.createdAt).toLocaleString() : '—'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Last Updated</p>
            <p className="font-medium text-gray-900 mt-1">
              {tenant.updatedAt ? new Date(tenant.updatedAt).toLocaleString() : '—'}
            </p>
          </div>
        </div>

        {/* Monthly Target */}
        <div className="pt-6 border-t border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
              Monthly Collection Target
            </h2>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Edit
              </button>
            )}
          </div>

          {!editing ? (
            <p className="text-2xl font-bold text-gray-900">
              {formatCurrency(tenant.monthly_collection_target)}
            </p>
          ) : (
            <form onSubmit={handleUpdateTarget} className="flex items-end gap-3">
              <div className="flex-1">
                <input
                  type="number"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  min="0"
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setTarget(tenant.monthly_collection_target || '');
                }}
                className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default TenantDetails;
