import { useEffect, useState } from 'react';
import api, { apiError } from '../api.js';

const EMPTY = { name: '', age: '', gender: 'Male', phone: '', address: '', bloodGroup: 'Unknown' };
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function load(query = '') {
    try {
      const { data } = await api.get('/patients', { params: query ? { search: query } : {} });
      setPatients(data);
    } catch (err) {
      setError(apiError(err, 'Could not load patients.'));
    }
  }

  useEffect(() => { load(); }, []);

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/patients', { ...form, age: Number(form.age) });
      setSuccess(`Patient registered. UHID: ${data.uhid}`);
      setForm(EMPTY);
      load(search);
    } catch (err) {
      setError(apiError(err, 'Registration failed.'));
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Patients</h1>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        {/* Register form */}
        <form onSubmit={handleRegister} className="card space-y-3">
          <h2 className="font-semibold">Register new patient</h2>
          <p className="text-xs text-slate-500">UHID is generated automatically.</p>
          <div>
            <label className="label">Full name *</label>
            <input className="input" required value={form.name} onChange={set('name')} placeholder="e.g. Ramesh Gupta" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Age *</label>
              <input className="input" required type="number" min="0" max="130" value={form.age} onChange={set('age')} />
            </div>
            <div>
              <label className="label">Gender *</label>
              <select className="input" value={form.gender} onChange={set('gender')}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Phone *</label>
            <input className="input" required value={form.phone} onChange={set('phone')} placeholder="10-digit mobile" />
          </div>
          <div>
            <label className="label">Blood group</label>
            <select className="input" value={form.bloodGroup} onChange={set('bloodGroup')}>
              {BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Address</label>
            <input className="input" value={form.address} onChange={set('address')} placeholder="City / area" />
          </div>
          {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
          {success && <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2">{success}</p>}
          <button type="submit" className="btn-primary w-full">Register patient</button>
        </form>

        {/* List */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-semibold">Registered patients ({patients.length})</h2>
            <input
              className="input !w-64"
              placeholder="Search name, phone or UHID…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); load(e.target.value); }}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-2 pr-3">UHID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Age / Gender</th>
                  <th className="py-2 pr-3">Phone</th>
                  <th className="py-2">Blood</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p._id} className="border-b last:border-0 hover:bg-slate-50">
                    <td className="py-2 pr-3 font-mono text-xs">{p.uhid}</td>
                    <td className="py-2 pr-3 font-medium">{p.name}</td>
                    <td className="py-2 pr-3">{p.age} / {p.gender}</td>
                    <td className="py-2 pr-3">{p.phone}</td>
                    <td className="py-2">{p.bloodGroup}</td>
                  </tr>
                ))}
                {patients.length === 0 && (
                  <tr><td colSpan="5" className="py-6 text-center text-slate-400">No patients found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
