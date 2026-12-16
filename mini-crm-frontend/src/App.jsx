import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import { LoadingBlock } from './components/ui';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import NewCustomer from './pages/NewCustomer';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import NewOrder from './pages/NewOrder';
import Segments from './pages/Segments';
import CreateSegment from './pages/CreateSegment';
import LaunchCampaign from './pages/LaunchCampaign';
import CampaignHistory from './pages/CampaignHistory';
import CampaignLogs from './pages/CampaignLogs';
import NotFound from './pages/NotFound';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="grid min-h-screen place-items-center"><LoadingBlock label="Signing you in…" /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center"><LoadingBlock label="Signing you in…" /></div>;
  return user ? <Layout /> : <Landing />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Landing />} />
            <Route path="/logout" element={<Navigate to="/" replace />} />

            <Route path="/" element={<Home />}>
              <Route index element={<Dashboard />} />
            </Route>

            <Route element={<RequireAuth><Layout /></RequireAuth>}>
              <Route path="/customers" element={<Customers />} />
              <Route path="/customers/new" element={<NewCustomer />} />
              <Route path="/customers/:id" element={<CustomerDetail />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/new" element={<NewOrder />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
              <Route path="/segments" element={<Segments />} />
              <Route path="/segments/create" element={<CreateSegment />} />
              <Route path="/campaigns/launch" element={<LaunchCampaign />} />
              <Route path="/campaigns/history" element={<CampaignHistory />} />
              <Route path="/campaigns/:campaignId/logs" element={<CampaignLogs />} />
              {/* Old URLs */}
              <Route path="/add-customer" element={<Navigate to="/customers/new" replace />} />
              <Route path="/add-order" element={<Navigate to="/orders/new" replace />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
