import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertCircle, ArrowRight, BarChart3, Banknote, CarFront, IndianRupee, ListChecks, ReceiptText, Users } from 'lucide-react';
import api, { errMsg } from '../api.js';
import Loader from '../components/Loader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { dateTime, rupees, shortAddr } from '../utils/format.js';

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/stats').then((r) => setS(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="alert error"><AlertCircle size={18} /> {error}</div>;
  if (!s) return <Loader />;

  const maxDay = Math.max(1, ...s.daily.map((d) => d.bookings));
  const active = s.byStatus.confirmed + s.byStatus.assigned + s.byStatus.ongoing;
  const maxVehicle = Math.max(1, ...s.byVehicle.map((v) => v.count));

  return (
    <>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-sub">Overview of bookings, revenue and customers.</p>
      <div className="stat-grid">
        <div className="card stat">
          <small>Total revenue</small><span className="stat-ico green"><IndianRupee size={20} /></span>
          <b>{rupees(s.revenue)}</b><span>Today {rupees(s.todayRevenue)}</span>
        </div>
        <div className="card stat">
          <small>Total bookings</small><span className="stat-ico"><ReceiptText size={20} /></span>
          <b>{s.totalBookings}</b><span>Today {s.todayBookings}</span>
        </div>
        <div className="card stat">
          <small>Active rides</small><span className="stat-ico cyan"><Activity size={20} /></span>
          <b>{active}</b><span>{s.byStatus.pending} awaiting payment</span>
        </div>
        <div className="card stat">
          <small>Customers</small><span className="stat-ico blue"><Users size={20} /></span>
          <b>{s.users}</b><span>registered users</span>
        </div>
        <div className="card stat">
          <small>Cash to collect</small><span className="stat-ico amber"><Banknote size={20} /></span>
          <b>{rupees(s.pendingCash.amount)}</b><span>{s.pendingCash.count} rides</span>
        </div>
      </div>

      <div className="dash-grid">
        <div className="card">
          <h3 className="card-title"><BarChart3 size={18} /> Bookings – last 7 days</h3>
          <div className="bars">
            {s.daily.map((d, i) => (
              <div key={d.date} className="bar-col" style={{ "--i": i }} title={`${d.bookings} bookings · ${rupees(d.value)}`}>
                <span className="bar-val">{d.bookings}</span>
                <div className="bar" style={{ height: `${(d.bookings / maxDay) * 100}%` }} />
                <span className="bar-label">{new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title"><ListChecks size={18} /> By status</h3>
          <ul className="status-list">
            {Object.entries(s.byStatus).map(([k, v]) => (
              <li key={k}>
                <Link to={`/admin/bookings?status=${k}`}><StatusBadge status={k} /></Link>
                <b>{v}</b>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3 className="card-title"><CarFront size={18} /> Popular vehicles</h3>
          {s.byVehicle.length === 0 && <p className="muted">No bookings yet.</p>}
          <ul className="status-list">
            {s.byVehicle.map((v) => (
              <li key={v._id} style={{ display: 'block' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span>{v.icon} {v._id}</span>
                  <span><b>{v.count}</b> <small className="muted">· {rupees(v.value)}</small></span>
                </div>
                <div className="progress"><span style={{ width: `${(v.count / maxVehicle) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card">
        <div className="page-head" style={{ marginBottom: 8 }}>
          <h3 className="card-title" style={{ margin: 0 }}><ReceiptText size={18} /> Recent bookings</h3>
          <Link to="/admin/bookings" className="link small">View all <ArrowRight size={14} /></Link>
        </div>
        <div className="table-wrap">
          <table className="table hover">
            <thead>
              <tr><th>Booking</th><th>Customer</th><th>Route</th><th>Fare</th><th>Status</th><th>Payment</th><th>Created</th></tr>
            </thead>
            <tbody>
              {s.recent.map((b) => (
                <tr key={b._id}>
                  <td><Link to={`/admin/bookings?open=${b._id}`} className="mono">#{b.bookingCode}</Link><div className="muted small">{b.vehicleSnapshot?.icon} {b.vehicleSnapshot?.name}</div></td>
                  <td>{b.user?.name}<div className="muted small">{b.user?.email}</div></td>
                  <td className="small">{shortAddr(b.pickup.address, 1)} → {shortAddr(b.drop.address, 1)}</td>
                  <td><b>{rupees(b.fare.total)}</b></td>
                  <td><StatusBadge status={b.status} /></td>
                  <td><StatusBadge status={b.paymentStatus} /> <span className="muted small">{b.paymentMethod}</span></td>
                  <td className="small muted">{dateTime(b.createdAt)}</td>
                </tr>
              ))}
              {s.recent.length === 0 && <tr><td colSpan={7} className="center muted">No bookings yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
