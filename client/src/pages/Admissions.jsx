import { useEffect, useState } from 'react';
import api, { apiError } from '../api.js';

export default function Admissions() {
  const [admissions, setAdmissions] = useState([]);
  const [beds, setBeds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({ patient: '', doctor: '', bed: '', reason: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [billingFor, setBillingFor] = useState(null); // admission being billed
  const [extraItems, setExtraItems] = useState([{ description: 'Medicines', amount: '' }]);

  async function load() {
    try {
      const [a, b, p, d] = await Promise.all([
        api.get('/admissions'),
        api.get('/beds'),
        api.get('/patients'),
        api.get('/doctors'),
      ]);
      setAdmissions(a.data);
      setBeds(b.data);
      setPatients(p.data);
      setDoctors(d.data);
    } catch (err) {
      setError(apiError(err, 'Could not load admissions.'));
    }
  }

  useEffect(() => { load(); }, []);

  const availableBeds = beds.filter((b) => b.status === 'Available');
  const active = admissions.filter((a) => a.status === 'Admitted');
  const discharged = admissions.filter((a) => a.status === 'Discharged');

  async function handleAdmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/admissions', form);
      setSuccess(`${data.patient.name} admitted to bed ${data.bed.bedNumber}.`);
      setForm({ patient: '', doctor: '', bed: '', reason: '' });
      load();
    } catch (err) {
      setError(apiError(err, 'Admission failed.'));
    }
  }

  async function handleGenerateBill(e) {
    e.preventDefault();
    setError('');
    try {
      const items = extraItems
        .filter((i) => i.description && Number(i.amount) > 0)
        .map((i) => ({ description: i.description, amount: Number(i.amount) }));
      const { data } = await api.post('/billing/generate', {
        admissionId: billingFor._id,
        extraItems: items,
      });
      setSuccess(`Bill generated for ${billingFor.patient.name}: total ₹${data.total}. Settle it in Billing, then discharge.`);
      setBillingFor(null);
      setExtraItems([{ description: 'Medicines', amount: '' }]);
      load();
    } catch (err) {
      setError(apiError(err, 'Could not generate bill.'));
    }
  }

  async function handleDischarge(admission) {
    setError('');
    setSuccess('');
    try {
      await api.post(`/admissions/${admission._id}/discharge`);
      setSuccess(`${admission.patient.name} discharged. Bed ${admission.bed.bedNumber} is Available again.`);
      load();
    } catch (err) {
      // Server blocks discharge while dues are pending — show its message.
      setError(apiError(err, 'Discharge failed.'));
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Admissions &amp; Beds</h1>
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">{error}</p>}
      {success && <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2 mb-4">{success}</p>}

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        {/* Admit form */}
        <form onSubmit={handleAdmit} className="card space-y-3">
          <h2 className="font-semibold">Admit patient</h2>
          <div>
            <label className="label">Patient *</label>
            <select className="input" required value={form.patient} onChange={set('patient')}>
              <option value="">Select patient…</option>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>{p.name} ({p.uhid})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Attending doctor *</label>
            <select className="input" required value={form.doctor} onChange={set('doctor')}>
              <option value="">Select doctor…</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>{d.name} — {d.specialization}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Available bed *</label>
            <select className="input" required value={form.bed} onChange={set('bed')}>
              <option value="">Select bed…</option>
              {availableBeds.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.bedNumber} · {b.ward} · ₹{b.dailyRate}/day
                </option>
              ))}
            </select>
            {availableBeds.length === 0 && (
              <p className="text-xs text-red-600 mt-1">No beds available right now.</p>
            )}
          </div>
          <div>
            <label className="label">Reason for admission</label>
            <input className="input" value={form.reason} onChange={set('reason')} placeholder="e.g. Observation after surgery" />
          </div>
          <button type="submit" className="btn-primary w-full">Admit &amp; allocate bed</button>
        </form>

        <div className="lg:col-span-2 space-y-6">
          {/* Bed board */}
          <div className="card">
            <h2 className="font-semibold mb-3">
              Bed board — {availableBeds.length} available / {beds.length} total
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
              {beds.map((b) => (
                <div
                  key={b._id}
                  className={`rounded-lg border p-2.5 text-sm ${
                    b.status === 'Available'
                      ? 'border-green-300 bg-green-50'
                      : 'border-red-300 bg-red-50'
                  }`}
                >
                  <div className="font-bold">{b.bedNumber}</div>
                  <div className="text-xs text-slate-500">{b.ward}</div>
                  <div className="text-xs">₹{b.dailyRate}/day</div>
                  <span className={`badge mt-1 ${b.status === 'Available' ? 'bg-green-200 text-green-900' : 'bg-red-200 text-red-900'}`}>
                    {b.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Currently admitted */}
          <div className="card">
            <h2 className="font-semibold mb-4">Currently admitted ({active.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b">
                    <th className="py-2 pr-3">Patient</th>
                    <th className="py-2 pr-3">Bed</th>
                    <th className="py-2 pr-3">Doctor</th>
                    <th className="py-2 pr-3">Since</th>
                    <th className="py-2 pr-3">Bill</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {active.map((a) => (
                    <tr key={a._id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="py-2 pr-3">
                        <div className="font-medium">{a.patient?.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{a.patient?.uhid}</div>
                      </td>
                      <td className="py-2 pr-3">{a.bed?.bedNumber}<div className="text-xs text-slate-400">{a.bed?.ward}</div></td>
                      <td className="py-2 pr-3">{a.doctor?.name}</td>
                      <td className="py-2 pr-3">{new Date(a.admissionDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-2 pr-3">
                        {a.bill ? (
                          <span className={`badge ${a.bill.balance > 0 ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>
                            {a.bill.balance > 0 ? `₹${a.bill.balance} due` : 'Settled'}
                          </span>
                        ) : (
                          <span className="badge bg-slate-200 text-slate-600">Not generated</span>
                        )}
                      </td>
                      <td className="py-2 whitespace-nowrap">
                        {!a.bill && (
                          <button className="btn-ghost !px-2.5 !py-1 !text-xs mr-2" onClick={() => setBillingFor(a)}>
                            Generate bill
                          </button>
                        )}
                        <button className="btn-primary !px-2.5 !py-1 !text-xs" onClick={() => handleDischarge(a)}>
                          Discharge
                        </button>
                      </td>
                    </tr>
                  ))}
                  {active.length === 0 && (
                    <tr><td colSpan="6" className="py-6 text-center text-slate-400">Nobody is admitted right now.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {discharged.length > 0 && (
              <p className="text-xs text-slate-400 mt-3">
                {discharged.length} past discharge(s) on record.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Generate-bill modal: room charge is added by the server */}
      {billingFor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-10">
          <form onSubmit={handleGenerateBill} className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <h2 className="font-bold text-lg">Generate bill</h2>
            <p className="text-sm text-slate-500">
              {billingFor.patient.name} · Bed {billingFor.bed.bedNumber} (₹{billingFor.bed.dailyRate}/day).
              Room charge is calculated automatically. Add other charges below.
            </p>
            {extraItems.map((item, i) => (
              <div key={i} className="grid grid-cols-3 gap-2">
                <input
                  className="input col-span-2" placeholder="Charge (e.g. Medicines)"
                  value={item.description}
                  onChange={(e) => {
                    const copy = [...extraItems];
                    copy[i].description = e.target.value;
                    setExtraItems(copy);
                  }}
                />
                <input
                  className="input" type="number" min="0" placeholder="₹ amount"
                  value={item.amount}
                  onChange={(e) => {
                    const copy = [...extraItems];
                    copy[i].amount = e.target.value;
                    setExtraItems(copy);
                  }}
                />
              </div>
            ))}
            <button
              type="button" className="btn-ghost !text-xs"
              onClick={() => setExtraItems([...extraItems, { description: '', amount: '' }])}
            >
              + Add another charge
            </button>
            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn-primary flex-1">Generate itemised bill</button>
              <button type="button" className="btn-ghost" onClick={() => setBillingFor(null)}>Close</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
