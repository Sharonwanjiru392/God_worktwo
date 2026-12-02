import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
const ProtectedRoute = ({ children, allowedRoles, requiredModule }) => {
  const { user, isAuthenticated, isSuperAdmin, loading, tenantModules, tenantModulesLoading } = useAuth();
  if (loading || (requiredModule && tenantModulesLoading)) return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles?.length && !allowedRoles.includes(user?.role)) return <Navigate to="/" replace />;
  if (requiredModule && !isSuperAdmin && !tenantModules[requiredModule]) return <Navigate to="/" replace />;
  return children;
};
export default ProtectedRoute;
