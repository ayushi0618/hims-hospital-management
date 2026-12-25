import { useState } from 'react';
import api, { apiError } from '../api.js';

// Login page. Demo credentials are shown on purpose so reviewers
// can sign in as either role without asking.
export default function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@hims.demo');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.removeItem('hims_token'); // JWT is in the httpOnly cookie now
      localStorage.setItem('hims_user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(apiError(err, 'Login failed. Is the backend running?'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🏥</div>
          <h1 className="text-2xl font-bold text-slate-900">HIMS</h1>
          <p className="text-sm text-slate-500">Hospital Management System</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email" type="email" className="input" required
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password" type="password" className="input" required
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600">
          <p className="font-semibold mb-1">Demo credentials for reviewers</p>
          <p>Admin — admin@hims.demo / admin123</p>
          <p>Reception — reception@hims.demo / reception123</p>
          <div className="flex gap-2 mt-2">
            <button
              className="btn-ghost !px-2 !py-1 !text-xs"
              onClick={() => { setEmail('admin@hims.demo'); setPassword('admin123'); }}
            >
              Fill Admin
            </button>
            <button
              className="btn-ghost !px-2 !py-1 !text-xs"
              onClick={() => { setEmail('reception@hims.demo'); setPassword('reception123'); }}
            >
              Fill Reception
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
