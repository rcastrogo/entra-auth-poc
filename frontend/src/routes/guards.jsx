import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingPage } from '../pages/LoadingPage';

export function GuestGuard() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingPage />;
  if (user) return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}

export function AuthGuard() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const { pathname } = location;

  if (loading) return <LoadingPage />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  const onChangePage = pathname === '/change-password';
  if (user.mustChangePassword && !onChangePage) return <Navigate to={'/change-password'} replace />;
  if (!user.mustChangePassword && onChangePage) return <Navigate to="/dashboard" replace />;
  
  return <Outlet />;
}

export function AdminGuard() {
  const { user } = useAuth();

  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

