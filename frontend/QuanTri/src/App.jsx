import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminShell } from './components/layout/AdminShell.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { AccountsPage } from './pages/AccountsPage.jsx';
import { CinemasPage } from './pages/CinemasPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MoviesPage } from './pages/MoviesPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { RoomsPage } from './pages/RoomsPage.jsx';
import { SchedulesPage } from './pages/SchedulesPage.jsx';
import { CombosPage } from './pages/CombosPage.jsx';
import { BookingsPage } from './pages/BookingsPage.jsx';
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
    <AdminShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
        <Route path="/cinemas" element={<CinemasPage />} />
        <Route path="/rooms" element={<RoomsPage />} />
        <Route path="/movies" element={<MoviesPage />} />
        <Route path="/schedules" element={<SchedulesPage />} />
        <Route path="/combos" element={<CombosPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AdminShell>
  );
}
