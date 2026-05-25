import { Navigate, Route, Routes } from 'react-router-dom';
import { StaffShell } from './components/layout/StaffShell.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { CheckInPage } from './pages/CheckInPage.jsx';
import { CounterSalesPage } from './pages/CounterSalesPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { TicketChangePage } from './pages/TicketChangePage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';

import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx';
import { Toaster } from 'react-hot-toast';

export default function App() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </>
    );
  }

  return (
    <StaffShell>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<CounterSalesPage />} />
        <Route path="/check-in" element={<CheckInPage />} />
        <Route path="/ticket-change" element={<TicketChangePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </StaffShell>
  );
}
