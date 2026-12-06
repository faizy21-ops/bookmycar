import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail, Phone, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api.js';
import { AuthSide } from './Login.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
      navigate(location.state?.from || '/book', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page" style={{ paddingTop: 64 }}>
      <AuthSide title="One account. Every ride." text="Sign up once to book cars, autos and e-rickshaws with upfront fares." />
      <div className="auth-form">
        <form className="auth-card" onSubmit={submit}>
          <p className="eyebrow-tag" data-hero style={{ '--i': 0 }}>Sign up</p>
          <h2 data-hero style={{ '--i': 1 }}>Create your account</h2>
          <p className="muted" data-hero style={{ '--i': 2 }}>It takes less than a minute.</p>
          {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
          <div data-hero style={{ '--i': 3 }}>
            <label>Full name</label>
            <div className="input-icon"><UserRound size={17} strokeWidth={1.5} /><input required placeholder="Your name" value={form.name} onChange={set('name')} /></div>
            <label>Email</label>
            <div className="input-icon"><Mail size={17} strokeWidth={1.5} /><input type="email" required placeholder="you@example.com" value={form.email} onChange={set('email')} /></div>
            <label>Mobile number</label>
            <div className="input-icon"><Phone size={17} strokeWidth={1.5} /><input type="tel" required placeholder="10-digit mobile" value={form.phone} onChange={set('phone')} /></div>
            <label>Password</label>
            <div className="input-icon"><Lock size={17} strokeWidth={1.5} /><input type="password" required minLength={6} placeholder="At least 6 characters" value={form.password} onChange={set('password')} /></div>
            <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
              {busy ? <><span className="spinner sm" /> Creating…</> : <>Create account <ArrowRight size={18} strokeWidth={1.5} /></>}
            </button>
            <p className="small muted" style={{ marginTop: 20 }}>
              Already have an account? <Link to="/login" state={location.state}>Login</Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
