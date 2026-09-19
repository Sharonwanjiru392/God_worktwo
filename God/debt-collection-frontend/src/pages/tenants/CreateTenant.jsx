import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createTenant } from '../../services/tenantService';

const CreateTenant = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const [form, setForm] = useState({
    tenant_name: '',
    admin_email: '',
    monthly_collection_target: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessData(null);
    setLoading(true);

    try {
      const payload = {
        tenant_name: form.tenant_name.trim(),
        admin_email: form.admin_email.trim(),
        monthly_collection_target: Number(form.monthly_collection_target) || 0,
      };

      const response = await createTenant(payload);
      
      // Your backend returns the temporary password
      setSuccessData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to create tenant'
      );
    } finally {
      setLoading(false);
    }
  };

  // Success screen after creation
  if (successData) {
    return (
      <div className="max-w-xl">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
            ✓
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Tenant Created Successfully
          </h2>
          <p className="text-gray-600 mb-6">
            {successData.tenant.tenant_name} has been created.
          </p>

          <div className="bg-gray-50 rounded-lg p-4 text-left mb-6 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Tenant ID</span>
              <span className="font-medium">{successData.tenant.tenant_id}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Admin Email</span>
              <span className="font-medium">{successData.admin.email}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Temporary Password</span>
              <span className="font-mono font-bold text-blue-600">
                {successData.temporaryPassword}
              </span>
            </div>
          </div>

          <p className="text-sm text-amber-600 mb-6">
            Please copy the temporary password and send it to the tenant admin.
          </p>

          <button
            onClick={() => navigate('/tenants')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition"
          >
            Back to Tenants
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl">
      {/* Header */}
      <div className="mb-6">
        <Link to="/tenants" className="text-sm text-blue-600 hover:underline">
          ← Back to Tenants
        </Link>
        <h1 className="text-2xl font-bold text-gray-800 mt-2">Create New Tenant</h1>
        <p className="text-gray-500 mt-1">Add a new company to the platform</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Tenant / Company Name *
          </label>
          <input
            type="text"
            name="tenant_name"
            value={form.tenant_name}
            onChange={handleChange}
            required
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g. Acme Collections"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Admin Email *
          </label>
          <input
            type="email"
            name="admin_email"
            value={form.admin_email}
            onChange={handleChange}
            required
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="admin@company.com"
          />
          <p className="text-xs text-gray-500 mt-1">
            A temporary password will be generated automatically.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Monthly Collection Target (KES)
          </label>
          <input
            type="number"
            name="monthly_collection_target"
            value={form.monthly_collection_target}
            onChange={handleChange}
            min="0"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g. 10000000"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60"
          >
            {loading ? 'Creating...' : 'Create Tenant'}
          </button>

          <Link
            to="/tenants"
            className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
};

export default CreateTenant;