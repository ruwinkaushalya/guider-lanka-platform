import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { PageLoader } from './PageLoader';

export function AuthGuard({ allowedRoles }: { allowedRoles?: string[] }) {
  const { currentUser, loading, isAdmin, isGuide, isAgency } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (currentUser.status === 'rejected') {
    return <Navigate to="/rejected" replace />;
  }

  if (currentUser.status === 'deactivated') {
    return <Navigate to="/deactivated" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = currentUser.role;
    if (!allowedRoles.includes(role)) {
      if (isAdmin) return <Navigate to="/admin/dashboard" replace />;
      if (isGuide) return <Navigate to="/guide/dashboard" replace />;
      if (isAgency) return <Navigate to="/agency/dashboard" replace />;
      return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
}
