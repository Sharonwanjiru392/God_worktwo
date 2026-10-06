import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  XCircle,
  CreditCard,
  Clock3,
  Wallet,
  ArrowRight,
} from 'lucide-react';

import { getTenants } from '../services/tenantService';
import { getSubscriptions } from '../services/subscriptionService';

const SuperAdminDashboard = () => {
  const [tenants, setTenants] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [tenantResponse, subscriptionResponse] =
          await Promise.all([
            getTenants(),
            getSubscriptions(),
          ]);

        setTenants(tenantResponse.data || []);
        setSubscriptions(subscriptionResponse.data || []);
      } catch (error) {
        console.error(
          'Failed to load Super Admin dashboard data:',
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // ========================================
  // TENANT STATISTICS
  // ========================================

  const totalTenants = tenants.length;

  const activeTenants = tenants.filter(
    (tenant) => tenant.status === 'ACTIVE'
  ).length;

  const inactiveTenants = tenants.filter(
    (tenant) => tenant.status !== 'ACTIVE'
  ).length;

  // ========================================
  // SUBSCRIPTION STATISTICS
  // ========================================

  const activeSubscriptions = subscriptions.filter(
    (subscription) => subscription.status === 'ACTIVE'
  ).length;

  const trialSubscriptions = subscriptions.filter(
    (subscription) => subscription.status === 'TRIAL'
  ).length;

  const expiredSubscriptions = subscriptions.filter(
    (subscription) => subscription.status === 'EXPIRED'
  ).length;

  const activeSubscriptionValue = subscriptions
    .filter((subscription) => subscription.status === 'ACTIVE')
    .reduce(
      (total, subscription) =>
        total + Number(subscription.amount || 0),
      0
    );

  const monthlySubscriptions = subscriptions.filter(
    (subscription) =>
      subscription.plan === 'MONTHLY' &&
      subscription.status !== 'EXPIRED'
  ).length;

  const yearlySubscriptions = subscriptions.filter(
    (subscription) =>
      subscription.plan === 'YEARLY' &&
      subscription.status !== 'EXPIRED'
  ).length;

  // ========================================
  // EXPIRING SUBSCRIPTIONS
  // ========================================

  const today = new Date();

  const sevenDaysFromNow = new Date();
  sevenDaysFromNow.setDate(
    sevenDaysFromNow.getDate() + 7
  );

  const expiringSubscriptions = subscriptions.filter(
    (subscription) => {
      if (
        subscription.status !== 'ACTIVE' &&
        subscription.status !== 'TRIAL'
      ) {
        return false;
      }

      const endDate = new Date(subscription.end_date);

      return (
        endDate >= today &&
        endDate <= sevenDaysFromNow
      );
    }
  );

  // ========================================
  // RECENT DATA
  // ========================================

  const recentTenants = tenants.slice(0, 5);

  const recentSubscriptions = subscriptions.slice(0, 5);

  // ========================================
  // HELPERS
  // ========================================

  const formatCurrency = (amount, currency = 'KES') => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  };

  const formatDate = (date) => {
    if (!date) return '—';

    return new Date(date).toLocaleDateString(
      'en-KE',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    );
  };

  const getStatusClasses = (status) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';

      case 'TRIAL':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';

      case 'EXPIRED':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';

      case 'SUSPENDED':
        return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';

      case 'CANCELLED':
        return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300';

      default:
        return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  // ========================================
  // DASHBOARD
  // ========================================

  return (
    <div className="w-full">

      {/* ========================================
          PAGE HEADER
      ======================================== */}

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Super Admin Dashboard
        </h1>

        <p className="text-gray-500 dark:text-slate-400 mt-1">
          Platform-wide overview of tenants and subscriptions
        </p>
      </div>


      {/* ========================================
          KPI CARDS
      ======================================== */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">

        {/* Total Tenants */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Total Tenants
              </p>

              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {loading ? '—' : totalTenants}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Building2
                size={22}
                className="text-blue-600 dark:text-blue-400"
              />
            </div>

          </div>

        </div>


        {/* Active Tenants */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Active Tenants
              </p>

              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">
                {loading ? '—' : activeTenants}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/30">
              <CheckCircle2
                size={22}
                className="text-green-600 dark:text-green-400"
              />
            </div>

          </div>

        </div>


        {/* Inactive Tenants */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Inactive Tenants
              </p>

              <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-2">
                {loading ? '—' : inactiveTenants}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-orange-100 dark:bg-orange-900/30">
              <XCircle
                size={22}
                className="text-orange-600 dark:text-orange-400"
              />
            </div>

          </div>

        </div>


        {/* Active Subscriptions */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Active Subscriptions
              </p>

              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                {loading ? '—' : activeSubscriptions}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <CreditCard
                size={22}
                className="text-blue-600 dark:text-blue-400"
              />
            </div>

          </div>

        </div>


        {/* Trial / Expired */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Trial / Expired
              </p>

              <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mt-2">
                {loading
                  ? '—'
                  : trialSubscriptions + expiredSubscriptions}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Clock3
                size={22}
                className="text-purple-600 dark:text-purple-400"
              />
            </div>

          </div>

        </div>


        {/* Active Subscription Value */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Active Subscription Value
              </p>

              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
                {loading
                  ? '—'
                  : formatCurrency(activeSubscriptionValue)}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
              <Wallet
                size={22}
                className="text-emerald-600 dark:text-emerald-400"
              />
            </div>

          </div>

        </div>

      </div>


      {/* ========================================
          OVERVIEW CHARTS
      ======================================== */}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">


        {/* Tenant Status */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">

          <div className="flex items-center justify-between mb-6">

            <div>
              <h2 className="font-semibold text-gray-800 dark:text-white">
                Tenant Status
              </h2>

              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                Current platform tenant distribution
              </p>
            </div>

          </div>


          <div className="space-y-5">

            {/* Active */}

            <div>

              <div className="flex justify-between text-sm mb-2">

                <span className="text-gray-600 dark:text-slate-300">
                  Active
                </span>

                <span className="font-semibold text-gray-800 dark:text-white">
                  {activeTenants}
                </span>

              </div>

              <div className="h-3 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">

                <div
                  className="h-full bg-green-500 rounded-full"
                  style={{
                    width:
                      totalTenants > 0
                        ? `${(activeTenants / totalTenants) * 100}%`
                        : '0%',
                  }}
                />

              </div>

            </div>


            {/* Inactive */}

            <div>

              <div className="flex justify-between text-sm mb-2">

                <span className="text-gray-600 dark:text-slate-300">
                  Inactive
                </span>

                <span className="font-semibold text-gray-800 dark:text-white">
                  {inactiveTenants}
                </span>

              </div>

              <div className="h-3 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">

                <div
                  className="h-full bg-orange-500 rounded-full"
                  style={{
                    width:
                      totalTenants > 0
                        ? `${(inactiveTenants / totalTenants) * 100}%`
                        : '0%',
                  }}
                />

              </div>

            </div>

          </div>

        </div>


        {/* Subscription Plans */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">

          <div className="mb-6">

            <h2 className="font-semibold text-gray-800 dark:text-white">
              Subscription Plans
            </h2>

            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Current monthly and yearly subscriptions
            </p>

          </div>


          <div className="space-y-5">

            {/* Monthly */}

            <div>

              <div className="flex justify-between text-sm mb-2">

                <span className="text-gray-600 dark:text-slate-300">
                  Monthly
                </span>

                <span className="font-semibold text-gray-800 dark:text-white">
                  {monthlySubscriptions}
                </span>

              </div>

              <div className="h-3 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">

                <div
                  className="h-full bg-blue-500 rounded-full"
                  style={{
                    width:
                      subscriptions.length > 0
                        ? `${(monthlySubscriptions / subscriptions.length) * 100}%`
                        : '0%',
                  }}
                />

              </div>

            </div>


            {/* Yearly */}

            <div>

              <div className="flex justify-between text-sm mb-2">

                <span className="text-gray-600 dark:text-slate-300">
                  Yearly
                </span>

                <span className="font-semibold text-gray-800 dark:text-white">
                  {yearlySubscriptions}
                </span>

              </div>

              <div className="h-3 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">

                <div
                  className="h-full bg-purple-500 rounded-full"
                  style={{
                    width:
                      subscriptions.length > 0
                        ? `${(yearlySubscriptions / subscriptions.length) * 100}%`
                        : '0%',
                  }}
                />

              </div>

            </div>

          </div>

        </div>

      </div>


      {/* ========================================
          EXPIRING SUBSCRIPTIONS
      ======================================== */}

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm mb-8">

        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">

          <div>

            <h2 className="font-semibold text-gray-800 dark:text-white">
              Expiring Soon
            </h2>

            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Subscriptions expiring within the next 7 days
            </p>

          </div>

          <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
            {loading ? '—' : expiringSubscriptions.length}
          </span>

        </div>


        {expiringSubscriptions.length === 0 ? (

          <div className="p-8 text-center">

            <CheckCircle2
              size={32}
              className="mx-auto text-green-500 mb-3"
            />

            <p className="text-gray-600 dark:text-slate-300 font-medium">
              No subscriptions expiring soon
            </p>

            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Everything is currently within its subscription period.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[700px]">

              <thead className="bg-gray-50 dark:bg-slate-900/60">

                <tr>

                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Tenant
                  </th>

                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Plan
                  </th>

                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    End Date
                  </th>

                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Amount
                  </th>

                </tr>

              </thead>


              <tbody className="divide-y divide-gray-100 dark:divide-slate-700">

                {expiringSubscriptions.map(
                  (subscription) => (

                    <tr
                      key={subscription.subscription_id}
                      className="hover:bg-gray-50 dark:hover:bg-slate-700/40"
                    >

                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                        {subscription.tenant?.tenant_name ||
                          'Unknown Tenant'}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-300">
                        {subscription.plan}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-300">
                        {formatDate(subscription.end_date)}
                      </td>

                      <td className="px-6 py-4 text-right text-sm font-medium text-gray-900 dark:text-white">
                        {formatCurrency(
                          subscription.amount,
                          subscription.currency
                        )}
                      </td>

                    </tr>

                  )
                )}

              </tbody>

            </table>

          </div>

        )}

      </div>


      {/* ========================================
          RECENT TENANTS + RECENT SUBSCRIPTIONS
      ======================================== */}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">


        {/* Recent Tenants */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm overflow-hidden">

          <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">

            <div>

              <h2 className="font-semibold text-gray-800 dark:text-white">
                Recent Tenants
              </h2>

              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                Recently created platform tenants
              </p>

            </div>

            <Link
              to="/tenants"
              className="flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              View all
              <ArrowRight size={15} />
            </Link>

          </div>


          {loading ? (

            <div className="p-8 text-center text-gray-500 dark:text-slate-400">
              Loading...
            </div>

          ) : recentTenants.length === 0 ? (

            <div className="p-8 text-center text-gray-500 dark:text-slate-400">
              No tenants yet
            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[550px]">

                <thead className="bg-gray-50 dark:bg-slate-900/60">

                  <tr>

                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                      Tenant
                    </th>

                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                      Status
                    </th>

                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                      Created
                    </th>

                  </tr>

                </thead>


                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">

                  {recentTenants.map((tenant) => (

                    <tr
                      key={tenant.tenant_id}
                      className="hover:bg-gray-50 dark:hover:bg-slate-700/40"
                    >

                      <td className="px-6 py-4">

                        <Link
                          to={`/tenants/${tenant.tenant_id}`}
                          className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          {tenant.tenant_name}
                        </Link>

                      </td>


                      <td className="px-6 py-4">

                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusClasses(
                            tenant.status
                          )}`}
                        >
                          {tenant.status}
                        </span>

                      </td>


                      <td className="px-6 py-4 text-right text-sm text-gray-500 dark:text-slate-400">
                        {formatDate(tenant.createdAt)}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>


        {/* Recent Subscriptions */}

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm overflow-hidden">

          <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700">

            <div>

              <h2 className="font-semibold text-gray-800 dark:text-white">
                Recent Subscriptions
              </h2>

              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                Latest subscription activity
              </p>

            </div>

          </div>


          {loading ? (

            <div className="p-8 text-center text-gray-500 dark:text-slate-400">
              Loading...
            </div>

          ) : recentSubscriptions.length === 0 ? (

            <div className="p-8 text-center text-gray-500 dark:text-slate-400">
              No subscriptions yet
            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[600px]">

                <thead className="bg-gray-50 dark:bg-slate-900/60">

                  <tr>

                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                      Tenant
                    </th>

                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                      Plan
                    </th>

                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                      Status
                    </th>

                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                      Amount
                    </th>

                  </tr>

                </thead>


                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">

                  {recentSubscriptions.map(
                    (subscription) => (

                      <tr
                        key={subscription.subscription_id}
                        className="hover:bg-gray-50 dark:hover:bg-slate-700/40"
                      >

                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                          {subscription.tenant?.tenant_name ||
                            'Unknown Tenant'}
                        </td>


                        <td className="px-6 py-4">

                          <span className="text-sm text-gray-600 dark:text-slate-300">
                            {subscription.plan}
                          </span>

                        </td>


                        <td className="px-6 py-4">

                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusClasses(
                              subscription.status
                            )}`}
                          >
                            {subscription.status}
                          </span>

                        </td>


                        <td className="px-6 py-4 text-right text-sm font-medium text-gray-900 dark:text-white">
                          {formatCurrency(
                            subscription.amount,
                            subscription.currency
                          )}
                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          )}

        </div>

      </div>

    </div>
  );
};

export default SuperAdminDashboard;