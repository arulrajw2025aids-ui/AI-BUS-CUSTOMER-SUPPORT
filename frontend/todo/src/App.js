import React, { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import CustomerDashboard from './pages/CustomerDashboard';
import ChatPage from './pages/ChatPage';
import TicketsPage from './pages/TicketsPage';
import TicketDetailPage from './pages/TicketDetailPage';
import StaffDashboard from './pages/StaffDashboard';
import UserManagementPage from './pages/UserManagementPage';
import FAQManagementPage from './pages/FAQManagementPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

const PublicLayout = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-slate-50">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

const AppLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <Navbar onToggleSidebar={() => setSidebarOpen((open) => !open)} />
      <div className="flex flex-1 min-h-0">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 min-w-0 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
};

const ProtectedLayout = ({ children }) => (
  <ProtectedRoute>
    <AppLayout>{children}</AppLayout>
  </ProtectedRoute>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<PublicLayout><LandingPage /></PublicLayout>} />
          <Route path="/login" element={<PublicLayout><AuthPage mode="login" /></PublicLayout>} />
          <Route path="/register" element={<PublicLayout><AuthPage mode="register" /></PublicLayout>} />

          <Route path="/dashboard" element={<ProtectedLayout><CustomerDashboard /></ProtectedLayout>} />
          <Route path="/ai-chat" element={<ProtectedLayout><ChatPage /></ProtectedLayout>} />
          <Route path="/tickets" element={<ProtectedLayout><TicketsPage /></ProtectedLayout>} />
          <Route path="/tickets/new" element={<ProtectedLayout><TicketsPage createMode /></ProtectedLayout>} />
          <Route path="/tickets/:id" element={<ProtectedLayout><TicketDetailPage /></ProtectedLayout>} />
          <Route path="/bookings" element={<ProtectedLayout><TicketsPage bookingsMode /></ProtectedLayout>} />
          <Route path="/profile" element={<ProtectedLayout><ProfilePage /></ProtectedLayout>} />

          <Route
            path="/agent"
            element={
              <RoleRoute allowedRoles={['agent', 'admin']}>
                <ProtectedLayout><StaffDashboard /></ProtectedLayout>
              </RoleRoute>
            }
          />
          <Route
            path="/agent/assigned"
            element={
              <RoleRoute allowedRoles={['agent', 'admin']}>
                <ProtectedLayout><StaffDashboard queueMode /></ProtectedLayout>
              </RoleRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <ProtectedLayout><StaffDashboard adminMode /></ProtectedLayout>
              </RoleRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <ProtectedLayout><UserManagementPage /></ProtectedLayout>
              </RoleRoute>
            }
          />
          <Route
            path="/admin/faqs"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <ProtectedLayout><FAQManagementPage /></ProtectedLayout>
              </RoleRoute>
            }
          />

          <Route path="*" element={<PublicLayout><NotFoundPage /></PublicLayout>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
