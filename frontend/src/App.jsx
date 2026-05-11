import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import TripPlannerPage from './pages/TripPlannerPage';
import BudgetDashboardPage from './pages/BudgetDashboardPage';
import AdminPage from './pages/AdminPage';
import SharedTripPage from './pages/SharedTripPage';
import AuthCallbackPage from './pages/AuthCallbackPage';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
};

const AppRoutes = () => (
  <div className="min-h-screen">
    <Routes>
      {/* Public */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/trips/shared/:token" element={<SharedTripPage />} />

      {/* Protected */}
      <Route path="/dashboard" element={<PrivateRoute><Navbar /><DashboardPage /></PrivateRoute>} />
      <Route path="/trips/:id" element={<PrivateRoute><Navbar /><TripPlannerPage /></PrivateRoute>} />
      <Route path="/trips/:id/budget" element={<PrivateRoute><Navbar /><BudgetDashboardPage /></PrivateRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<AdminRoute><Navbar /><AdminPage /></AdminRoute>} />

      {/* 404 */}
      <Route path="*" element={
        <div className="min-h-screen flex flex-col items-center justify-center gap-4">
          <h1 className="text-6xl font-display font-bold text-gradient">404</h1>
          <p className="text-slate-400">Page not found</p>
          <a href="/dashboard" className="btn-primary">Go Home</a>
        </div>
      } />
    </Routes>
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
