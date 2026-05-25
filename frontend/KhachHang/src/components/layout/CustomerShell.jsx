import { Header } from './Header.jsx';
import { Footer } from './Footer.jsx';
import { Outlet } from 'react-router-dom';

export function CustomerShell({ onOpenAuth }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header onOpenAuth={onOpenAuth} />
      <main className="flex-grow mx-auto w-full max-w-7xl px-4 py-6 lg:px-6">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
