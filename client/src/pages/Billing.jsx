import { useEffect, useState } from 'react';
import api, { apiError } from '../api.js';

const STATUS_STYLE = {
  Pending: 'bg-red-100 text-red-800',
  'Partially Paid': 'bg-amber-100 text-amber-800',
  Settled: 'bg-green-100 text-green-800',
};

export default function Billing() {
  const [bills, setBills] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [payAmounts, setPayAmounts] = useState({});

  async function load() {
    try {
      const { data } = await api.get('/billing');
      setBills(data);
    } catch (err) {
      setError(apiError(err, 'Could not load bills.'));
    }
  }

  useEffect(() => { load(); }, []);

  async function handlePay(bill, settleFull) {
    setError('');
    setSuccess('');
    const amount = settleFull ? bill.balance : Number(payAmounts[bill._id]);
    if (!amount || amount <= 0) {
      setError('Enter a payment amount, or use Settle full balance.');
      return;
    }
    try {
      const { data } = await api.patch(`/billing/${bill._id}/pay`, { amount });
      setSuccess(
        data.balance === 0
          ? `Bill settled for ${bill.patient?.name}. Patient can now be discharged.`
          : `Payment recorded. ₹${data.balance} still due.`
      );
      load();
    } catch (err) {
      setError(apiError(err, 'Payment failed.'));
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Billing</h1>
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">{error}</p>}
      {success && <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2 mb-4">{success}</p>}

      {bills.length === 0 && (
        <div className="card text-center text-slate-400 py-10">
          No bills yet. Generate one from Admissions &amp; Beds.
        </div>
      )}

      <div className="grid xl:grid-cols-2 gap-6 items-start">
        {bills.map((bill) => (
          <div key={bill._id} className="card">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="font-semibold">{bill.patient?.name}</div>
                <div className="text-xs text-slate-400 font-mono">{bill.patient?.uhid}</div>
              </div>
              <span className={`badge ${STATUS_STYLE[bill.status]}`}>{bill.status}</span>
            </div>

            <table className="w-full text-sm mb-3">
              <tbody>
                {bill.items.map((item, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-1.5 pr-3">{item.description}</td>
                    <td className="py-1.5 text-right font-medium">₹{item.amount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="text-sm space-y-1 border-t pt-3">
              <div className="flex justify-between"><span className="text-slate-500">Total</span><span className="font-bold">₹{bill.total.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Paid</span><span>₹{bill.paidAmount.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between">
                <span className="text-slate-500">Balance due</span>
                <span className={`font-bold ${bill.balance > 0 ? 'text-red-600' : 'text-green-700'}`}>
                  ₹{bill.balance.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {bill.balance > 0 && (
              <div className="flex gap-2 mt-4">
                <input
                  className="input" type="number" min="0" placeholder="Payment ₹"
                  value={payAmounts[bill._id] || ''}
                  onChange={(e) => setPayAmounts({ ...payAmounts, [bill._id]: e.target.value })}
                />
                <button className="btn-ghost whitespace-nowrap" onClick={() => handlePay(bill, false)}>
                  Record payment
                </button>
                <button className="btn-primary whitespace-nowrap" onClick={() => handlePay(bill, true)}>
                  Settle full balance
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
