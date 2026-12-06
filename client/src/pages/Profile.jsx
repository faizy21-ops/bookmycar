import { useState } from 'react';
import { AlertCircle, CalendarDays, CircleCheck, KeyRound, Lock, Mail, Phone, Save, UserRound } from 'lucide-react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { dateOnly } from '../utils/format.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState(null);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/me', form);
      setUser(data.user);
      setMsg({ type: 'success', text: 'Profile updated' });
    } catch (err) {
      setMsg({ type: 'error', text: errMsg(err) });
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      setMsg({ type: 'success', text: 'Password changed' });
    } catch (err) {
      setMsg({ type: 'error', text: errMsg(err) });
    }
  };

  return (
    <div className="container narrow">
      <div className="card" style={{ marginTop: 30, display: 'flex', alignItems: 'center', gap: 16 }}>
        <span className="avatar" style={{ width: 60, height: 60, fontSize: '1.4rem' }}>{user.name[0]}</span>
        <div>
          <h2 style={{ margin: 0 }}>{user.name}</h2>
          <div className="muted small row"><CalendarDays size={14} /> Member since {dateOnly(user.createdAt)}</div>
        </div>
      </div>
      {msg && (
        <div className={`alert ${msg.type}`}>
          {msg.type === 'success' ? <CircleCheck size={18} /> : <AlertCircle size={18} />} {msg.text}
        </div>
      )}
      <form className="card" onSubmit={saveProfile}>
        <h3 className="card-title"><UserRound size={18} /> Personal details</h3>
        <label>Email</label>
        <div className="input-icon"><Mail size={16} /><input value={user.email} disabled /></div>
        <label>Name</label>
        <div className="input-icon"><UserRound size={16} /><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <label>Mobile</label>
        <div className="input-icon"><Phone size={16} /><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <button className="btn btn-primary" style={{ marginTop: 18 }}><Save size={16} /> Save changes</button>
      </form>
      <form className="card" onSubmit={changePw}>
        <h3 className="card-title"><KeyRound size={18} /> Change password</h3>
        <label>Current password</label>
        <div className="input-icon"><Lock size={16} /><input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
        <label>New password</label>
        <div className="input-icon"><Lock size={16} /><input type="password" required minLength={6} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
        <button className="btn btn-ghost" style={{ marginTop: 18 }}><KeyRound size={16} /> Update password</button>
      </form>
    </div>
  );
}
