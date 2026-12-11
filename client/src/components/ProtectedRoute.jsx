import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// wraps every page that needs a login
export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  // still checking the saved token, so don't redirect yet
  if (loading) {
    return <div className="center-screen">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}