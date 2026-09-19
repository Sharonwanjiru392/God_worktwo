const TenantAdminDashboard = () => {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Tenant Dashboard</h1>
      <p className="text-gray-600 mb-8">Your company’s collection overview</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500">Total Debt</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">—</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500">Recovered</p>
          <p className="text-3xl font-bold text-green-600 mt-1">—</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500">Outstanding</p>
          <p className="text-3xl font-bold text-orange-600 mt-1">—</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500">Active Agents</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">—</p>
        </div>
      </div>
    </div>
  );
};

export default TenantAdminDashboard;