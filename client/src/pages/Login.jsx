import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api.js';

export function AuthSide({ title, text }) {
  return (
    <div className="auth-side">
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-road" />
        <div className="hero-glow" />
        <div className="hero-grain" />
      </div>
      <h2 data-hero style={{ '--i': 0 }}>{title}</h2>
      <p data-hero style={{ '--i': 1 }}>{text}</p>
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      const from = location.state?.from;
      navigate(from || (user.role === 'admin' ? '/admin' : '/bookings'), { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page" style={{ paddingTop: 64 }}>
      <AuthSide title="Welcome back. Your next ride is waiting." text="Log in to book rides, pay, and track every trip in one place." />
      <div className="auth-form">
        <form className="auth-card" onSubmit={submit}>
          <p className="eyebrow-tag" data-hero style={{ '--i': 0 }}>Login</p>
          <h2 data-hero style={{ '--i': 1 }}>Sign in to BookMyCar</h2>
          <p className="muted" data-hero style={{ '--i': 2 }}>Use the email and password you registered with.</p>
          {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
          <div data-hero style={{ '--i': 3 }}>
            <label>Email</label>
            <div className="input-icon">
              <Mail size={17} strokeWidth={1.5} />
              <input type="email" required placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <label>Password</label>
            <div className="input-icon">
              <Lock size={17} strokeWidth={1.5} />
              <input type="password" required placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
              {busy ? <><span className="spinner sm" /> Logging in…</> : <>Login <ArrowRight size={18} strokeWidth={1.5} /></>}
            </button>
            <p className="small muted" style={{ marginTop: 20 }}>
              New here? <Link to="/register" state={location.state}>Create an account</Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
