import { useEffect, useState } from 'react';
import api from './api.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Patients from './pages/Patients.jsx';
import Appointments from './pages/Appointments.jsx';
import Admissions from './pages/Admissions.jsx';
import Billing from './pages/Billing.jsx';

// Simple state-based navigation: one `view` string decides the page.
// (No router needed for a single-screen staff tool like this.)
const NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'patients', label: 'Patients', icon: '🧑‍🤝‍🧑' },
  { key: 'appointments', label: 'Appointments', icon: '📅' },
  { key: 'admissions', label: 'Admissions & Beds', icon: '🛏️' },
  { key: 'billing', label: 'Billing', icon: '🧾' },
];

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hims_user'));
    } catch {
      return null;
    }
  });
  const [view, setView] = useState('dashboard');

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('hims-logout', onLogout);
    return () => window.removeEventListener('hims-logout', onLogout);
  }, []);

  if (!user) return <Login onLogin={setUser} />;

  async function logout() {
    try { await api.post('/auth/logout'); } catch { /* cookie may be gone */ }
    localStorage.removeItem('hims_token');
    localStorage.removeItem('hims_user');
    setUser(null);
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-brand-900 text-white flex flex-col">
        <div className="p-5 border-b border-white/10">
          <div className="text-xl font-bold">🏥 HIMS</div>
          <div className="text-xs text-brand-100">Hospital Management System</div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV.map((item) => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${
                view === item.key ? 'bg-white text-brand-900' : 'hover:bg-white/10'
              }`}
            >
              <span className="mr-2">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10 text-sm">
          <div className="font-semibold">{user.name}</div>
          <div className="text-xs text-brand-100 capitalize mb-2">{user.role}</div>
          <button onClick={logout} className="btn-ghost !py-1.5 w-full">
            Logout
          </button>
        </div>
      </aside>

      {/* Page */}
      <main className="flex-1 p-6 overflow-y-auto">
        {view === 'dashboard' && <Dashboard goTo={setView} />}
        {view === 'patients' && <Patients />}
        {view === 'appointments' && <Appointments />}
        {view === 'admissions' && <Admissions />}
        {view === 'billing' && <Billing />}
      </main>
    </div>
  );
}
