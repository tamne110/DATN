import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { CustomerShell } from './components/layout/CustomerShell.jsx';
import { AccountPage } from './pages/AccountPage.jsx';
import { BookingPage } from './pages/BookingPage.jsx';
import { CinemasPage } from './pages/CinemasPage.jsx';
import { CinemaMoviesPage } from './pages/CinemaMoviesPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { MovieDetailPage } from './pages/MovieDetailPage.jsx';
import { MoviesPage } from './pages/MoviesPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { PromotionsPage } from './pages/PromotionsPage.jsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx';
import { BookingSuccessPage } from './pages/BookingSuccessPage.jsx';
import { PaymentGatewayPage } from './pages/PaymentGatewayPage.jsx';
import { MomoReturnPage } from './pages/MomoReturnPage.jsx';
import { ZaloReturnPage } from './pages/ZaloReturnPage.jsx';

export default function App() {
  const navigate = useNavigate();

  return (
    <Routes>
      {/* Các trang độc lập (Không có Header) */}
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/payment-gateway" element={<PaymentGatewayPage />} />
      <Route path="/checkout/momo/return" element={<MomoReturnPage />} />
      <Route path="/checkout/zalopay/return" element={<ZaloReturnPage />} />

      {/* Các trang nằm trong Layout chính (Có Header) */}
      <Route element={<CustomerShell onOpenAuth={() => navigate('/auth')} />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/booking/success" element={<BookingSuccessPage />} />
        <Route path="/movies" element={<MoviesPage />} />
        <Route path="/offers" element={<PromotionsPage />} />
        <Route path="/cinemas" element={<CinemasPage />} />
        <Route path="/cinemas/:cinemaId" element={<CinemaMoviesPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/movie/:movieId" element={<MovieDetailPage />} />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
