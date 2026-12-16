import { useEffect, useState } from 'react';
import api, { apiError } from '../api.js';

const CARDS = [
  { key: 'totalPatients', label: 'Total Patients', icon: '🧑‍🤝‍🧑', view: 'patients' },
  { key: 'appointmentsToday', label: 'Appointments Today', icon: '📅', view: 'appointments' },
  { key: 'currentlyAdmitted', label: 'Currently Admitted', icon: '🛏️', view: 'admissions' },
  { key: 'bedsAvailable', label: 'Beds Available', icon: '✅', view: 'admissions' },
  { key: 'bedsOccupied', label: 'Beds Occupied', icon: '🔴', view: 'admissions' },
  { key: 'totalDoctors', label: 'Doctors', icon: '🩺', view: 'appointments' },
  { key: 'pendingBills', label: 'Bills With Dues', icon: '🧾', view: 'billing' },
];

export default function Dashboard({ goTo }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then(({ data }) => setStats(data))
      .catch((err) => setError(apiError(err, 'Could not load dashboard stats.')));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Dashboard</h1>
      <p className="text-sm text-slate-500 mb-6">
        {new Date().toLocaleDateString('en-IN', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
        })}
      </p>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {CARDS.map((card) => (
          <button
            key={card.key}
            onClick={() => goTo(card.view)}
            className="card text-left hover:shadow-md transition"
          >
            <div className="text-2xl mb-2">{card.icon}</div>
            <div className="text-3xl font-bold text-slate-900">
              {stats ? stats[card.key] : '—'}
            </div>
            <div className="text-sm text-slate-500">{card.label}</div>
          </button>
        ))}
      </div>

      <div className="card mt-6">
        <h2 className="font-semibold mb-2">Core flow</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Register patient (auto UHID) → book appointment → complete consultation →
          admit &amp; allocate bed → generate itemised bill → settle dues → discharge
          (blocked while dues are pending) → bed returns to Available.
        </p>
      </div>
    </div>
  );
}
