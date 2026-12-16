import { useEffect, useState } from 'react';
import api, { apiError } from '../api.js';

const SLOTS = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM'];

const STATUS_STYLE = {
  Booked: 'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
  Cancelled: 'bg-slate-200 text-slate-600',
};

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({
    patient: '', doctor: '', date: new Date().toISOString().slice(0, 10),
    timeSlot: SLOTS[2], reason: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [completing, setCompleting] = useState(null); // appointment being completed
  const [visit, setVisit] = useState({ diagnosis: '', prescription: '', notes: '', visitFee: '' });

  async function load() {
    try {
      const [a, p, d] = await Promise.all([
        api.get('/appointments'),
        api.get('/patients'),
        api.get('/doctors'),
      ]);
      setAppointments(a.data);
      setPatients(p.data);
      setDoctors(d.data);
    } catch (err) {
      setError(apiError(err, 'Could not load appointments.'));
    }
  }

  useEffect(() => { load(); }, []);

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/appointments', form);
      setSuccess(`Appointment booked. Token number: ${data.tokenNumber}`);
      setForm({ ...form, reason: '' });
      load();
    } catch (err) {
      setError(apiError(err, 'Booking failed.'));
    }
  }

  async function handleCancel(id) {
    try {
      await api.patch(`/appointments/${id}/cancel`);
      load();
    } catch (err) {
      setError(apiError(err, 'Could not cancel appointment.'));
    }
  }

  async function handleComplete(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/consultations', {
        appointmentId: completing._id,
        diagnosis: visit.diagnosis,
        prescription: visit.prescription,
        notes: visit.notes,
        visitFee: Number(visit.visitFee) || 0,
      });
      setCompleting(null);
      setVisit({ diagnosis: '', prescription: '', notes: '', visitFee: '' });
      setSuccess('Visit completed and consultation saved.');
      load();
    } catch (err) {
      setError(apiError(err, 'Could not complete the visit.'));
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setVisitField = (key) => (e) => setVisit({ ...visit, [key]: e.target.value });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Appointments</h1>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        {/* Booking form */}
        <form onSubmit={handleBook} className="card space-y-3">
          <h2 className="font-semibold">Book appointment</h2>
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
            <label className="label">Doctor *</label>
            <select className="input" required value={form.doctor} onChange={set('doctor')}>
              <option value="">Select doctor…</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} — {d.specialization} (₹{d.consultationFee})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Date *</label>
              <input className="input" type="date" required value={form.date} onChange={set('date')} />
            </div>
            <div>
              <label className="label">Time slot *</label>
              <select className="input" value={form.timeSlot} onChange={set('timeSlot')}>
                {SLOTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Reason for visit</label>
            <input className="input" value={form.reason} onChange={set('reason')} placeholder="e.g. Fever since 2 days" />
          </div>
          {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
          {success && <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2">{success}</p>}
          <button type="submit" className="btn-primary w-full">Book appointment</button>
        </form>

        {/* List */}
        <div className="card lg:col-span-2">
          <h2 className="font-semibold mb-4">All appointments ({appointments.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-2 pr-3">Token</th>
                  <th className="py-2 pr-3">Patient</th>
                  <th className="py-2 pr-3">Doctor</th>
                  <th className="py-2 pr-3">When</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a._id} className="border-b last:border-0 hover:bg-slate-50">
                    <td className="py-2 pr-3 font-bold">#{a.tokenNumber}</td>
                    <td className="py-2 pr-3">
                      <div className="font-medium">{a.patient?.name}</div>
                      <div className="text-xs text-slate-400 font-mono">{a.patient?.uhid}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <div>{a.doctor?.name}</div>
                      <div className="text-xs text-slate-400">{a.doctor?.specialization}</div>
                    </td>
                    <td className="py-2 pr-3">
                      {new Date(a.date).toLocaleDateString('en-IN')} · {a.timeSlot}
                    </td>
                    <td className="py-2 pr-3">
                      <span className={`badge ${STATUS_STYLE[a.status]}`}>{a.status}</span>
                    </td>
                    <td className="py-2 whitespace-nowrap">
                      {a.status === 'Booked' && (
                        <>
                          <button
                            className="btn-primary !px-2.5 !py-1 !text-xs mr-2"
                            onClick={() => setCompleting(a)}
                          >
                            Complete visit
                          </button>
                          <button
                            className="btn-ghost !px-2.5 !py-1 !text-xs"
                            onClick={() => handleCancel(a._id)}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {appointments.length === 0 && (
                  <tr><td colSpan="6" className="py-6 text-center text-slate-400">No appointments yet. Book the first one.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Complete-visit modal */}
      {completing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-10">
          <form onSubmit={handleComplete} className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <h2 className="font-bold text-lg">Complete visit</h2>
            <p className="text-sm text-slate-500">
              {completing.patient?.name} with {completing.doctor?.name}
            </p>
            <div>
              <label className="label">Diagnosis *</label>
              <input className="input" required value={visit.diagnosis} onChange={setVisitField('diagnosis')} placeholder="e.g. Viral fever" />
            </div>
            <div>
              <label className="label">Prescription</label>
              <textarea className="input" rows="2" value={visit.prescription} onChange={setVisitField('prescription')} placeholder="Medicines and dosage" />
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows="2" value={visit.notes} onChange={setVisitField('notes')} placeholder="Advice / follow-up" />
            </div>
            <div>
              <label className="label">Visit fee (₹)</label>
              <input className="input" type="number" min="0" value={visit.visitFee} onChange={setVisitField('visitFee')} placeholder="600" />
            </div>
            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn-primary flex-1">Save consultation</button>
              <button type="button" className="btn-ghost" onClick={() => setCompleting(null)}>Close</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
