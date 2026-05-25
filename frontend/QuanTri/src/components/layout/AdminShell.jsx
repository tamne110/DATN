import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

export function AdminShell({ children }) {
  return (
    <div className="mx-auto min-h-screen max-w-[1600px] px-4 py-6 lg:px-6">
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Sidebar />
        <main className="min-w-0">
          <Topbar />
          {children}
        </main>
      </div>
    </div>
  );
}
