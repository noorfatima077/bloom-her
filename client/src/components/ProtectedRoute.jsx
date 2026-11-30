import { Navigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Spinner from './spinner';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass px-12">
          <Spinner />
        </div>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}