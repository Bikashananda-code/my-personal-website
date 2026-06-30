import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store';

export const ProtectedRoute = ({ children }) => {
  const token = useAuthStore((state) => state.token);
  const authReady = useAuthStore((state) => state.authReady);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="glass-panel flex items-center gap-3 rounded-3xl px-6 py-4 text-sm">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-cyan-300" />
          <span>Checking your session...</span>
        </div>
      </div>
    );
  }

  return token ? children : <Navigate to="/login" replace />;
};
