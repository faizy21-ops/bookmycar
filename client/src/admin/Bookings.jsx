import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle, Banknote, Car, CalendarClock, CircleCheck, CreditCard, History, IndianRupee, KeyRound,
  MessageSquare, Phone, RotateCcw, Ruler, Search, Save, UserCheck, UserRound, X, XCircle,
} from 'lucide-react';
import api, { errMsg } from '../api.js';
import Loader from '../components/Loader.jsx';
import RouteMap from '../components/RouteMap.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { dateTime, rupees, shortAddr, STATUS_LABEL } from '../utils/format.js';
import Pager from './Pager.jsx';

const STATUSES = ['pending', 'confirmed', 'assigned', 'ongoing', 'completed', 'cancelled'];

function BookingDrawer({ id, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [driver, setDriver] = useState({ name: '', phone: '', vehicleNumber: '' });

  const apply = (d) => {
    setData(d);
    setStatus(d.booking.status);
    setDriver({ name: '', phone: '', vehicleNumber: '', ...d.booking.driver });
  };

  useEffect(() => {
    api.get(`/admin/bookings/${id}`).then((r) => apply(r.data)).catch((e) => setError(errMsg(e)));
  }, [id]);

  const update = async (body) => {
    setBusy(true);
    setError('');
    try {
      const { data: d } = await api.patch(`/admin/bookings/${id}`, body);
      apply(d);
      setNote('');
      onChanged();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const setPayment = async (pid, st) => {
    if (!window.confirm(st === 'refunded' ? 'Mark this payment as refunded?' : 'Mark this cash payment as received?')) return;
    setBusy(true);
    try {
      await api.patch(`/admin/payments/${pid}`, { status: st });
      const r = await api.get(`/admin/bookings/${id}`);
      apply(r.data);
      onChanged();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const b = data?.booking;
  const closed = b && ['completed', 'cancelled'].includes(b.status);

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn drawer-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        {!data && !error && <Loader />}
        {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
        {b && (
          <>
            <h2><span className="mono">#{b.bookingCode}</span> <StatusBadge status={b.status} /></h2>
            <p className="muted small">Created {dateTime(b.createdAt)}</p>

            <RouteMap pickup={b.pickup} drop={b.drop} height={230} />
            <div className="route-full">
              <div><span className="dot dot-pickup" /><p>{b.pickup.address}</p></div>
              <div><span className="dot dot-drop" /><p>{b.drop.address}</p></div>
            </div>

            <dl className="kv">
              <dt><UserRound size={14} /> Customer</dt><dd>{b.user?.name} · {b.user?.email} · {b.user?.phone}</dd>
              <dt><Phone size={14} /> Passenger</dt><dd>{b.passengerName} · {b.passengerPhone} ({b.passengers} pax)</dd>
              <dt><Car size={14} /> Vehicle</dt><dd>{b.vehicleSnapshot.icon} {b.vehicleSnapshot.name}</dd>
              <dt><CalendarClock size={14} /> Ride time</dt><dd>{b.rideType === 'scheduled' ? `Scheduled: ${dateTime(b.scheduledAt)}` : 'Ride now'}</dd>
              <dt><Ruler size={14} /> Distance</dt><dd>{b.distanceKm} km · ~{b.durationMin} min</dd>
              <dt><IndianRupee size={14} /> Fare</dt><dd>{rupees(b.fare.base)} + {rupees(b.fare.distance)} = <b>{rupees(b.fare.total)}</b></dd>
              <dt><KeyRound size={14} /> Ride OTP</dt><dd className="mono">{b.rideOtp}</dd>
              {b.notes && (<><dt><MessageSquare size={14} /> Note</dt><dd>{b.notes}</dd></>)}
              {b.cancelReason && (<><dt><XCircle size={14} /> Cancelled</dt><dd>by {b.cancelledBy}: {b.cancelReason}</dd></>)}
            </dl>

            <h3 className="card-title"><UserCheck size={18} /> Driver</h3>
            <form
              className="inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                update({ driver });
              }}
            >
              <input placeholder="Driver name" required value={driver.name} disabled={closed} onChange={(e) => setDriver({ ...driver, name: e.target.value })} />
              <input placeholder="Phone" value={driver.phone} disabled={closed} onChange={(e) => setDriver({ ...driver, phone: e.target.value })} />
              <input placeholder="Vehicle no." value={driver.vehicleNumber} disabled={closed} onChange={(e) => setDriver({ ...driver, vehicleNumber: e.target.value })} />
              <button className="btn btn-primary btn-sm" disabled={busy || closed}><UserCheck size={15} /> {b.driver?.name ? 'Update' : 'Assign'}</button>
            </form>

            <h3 className="card-title"><RotateCcw size={18} /> Update status</h3>
            <div className="inline-form">
              <select value={status} disabled={closed} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
              <input placeholder="Note (optional)" value={note} disabled={closed} onChange={(e) => setNote(e.target.value)} />
              <button className="btn btn-primary btn-sm" disabled={busy || closed || status === b.status} onClick={() => update({ status, note })}><Save size={15} /> Save</button>
            </div>
            {closed && <p className="muted small">This booking is {b.status} and can no longer change.</p>}

            <h3 className="card-title">
              {b.paymentMethod === 'cash' ? <Banknote size={18} /> : <CreditCard size={18} />} Payments <StatusBadge status={b.paymentStatus} />
            </h3>
            <div className="table-wrap">
              <table className="table small">
                <thead><tr><th>Type</th><th>Reference</th><th>Amount</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {data.payments.map((p) => (
                    <tr key={p._id}>
                      <td>{p.method === 'cash' ? 'Cash' : `Online${p.channel ? ` · ${p.channel}` : ''}`}</td>
                      <td className="mono">{p.transactionId || p.orderId || '—'}</td>
                      <td><b>{rupees(p.amount)}</b></td>
                      <td><StatusBadge status={p.status} /></td>
                      <td>
                        {p.status === 'pending' && <button className="btn btn-success btn-sm" disabled={busy} onClick={() => setPayment(p._id, 'success')}><CircleCheck size={14} /> Received</button>}
                        {p.status === 'success' && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setPayment(p._id, 'refunded')}><RotateCcw size={14} /> Refund</button>}
                      </td>
                    </tr>
                  ))}
                  {data.payments.length === 0 && <tr><td colSpan={5} className="muted center">No payment attempts yet</td></tr>}
                </tbody>
              </table>
            </div>

            <h3 className="card-title"><History size={18} /> History</h3>
            <ul className="history">
              {[...b.statusHistory].reverse().map((h, i) => (
                <li key={i}><StatusBadge status={h.status} /><span>{h.note}</span><small className="faint">{dateTime(h.at)}</small></li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}

export default function AdminBookings() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ q: '', status: params.get('status') || '', paymentStatus: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const openId = params.get('open');

  const load = () => {
    const query = Object.fromEntries(Object.entries({ ...filters, page }).filter(([, v]) => v));
    api.get('/admin/bookings', { params: query }).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  };

  useEffect(() => {
    const t = setTimeout(load, filters.q ? 350 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

  const setF = (k) => (e) => {
    setPage(1);
    setFilters({ ...filters, [k]: e.target.value });
  };
  const openDrawer = (id) => setParams((p) => { p.set('open', id); return p; });
  const closeDrawer = () => setParams((p) => { p.delete('open'); return p; });

  return (
    <>
      <h1 className="page-title">Bookings</h1>
      <p className="page-sub">Click any booking to assign a driver, change status or manage payment.</p>
      <div className="card filters">
        <div className="input-icon">
          <Search size={16} />
          <input placeholder="Search code, name, phone, address…" value={filters.q} onChange={setF('q')} />
        </div>
        <select value={filters.status} onChange={setF('status')}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select value={filters.paymentStatus} onChange={setF('paymentStatus')}>
          <option value="">All payments</option>
          {['unpaid', 'paid', 'failed', 'refunded'].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <label className="date-f">From <input type="date" value={filters.from} onChange={setF('from')} /></label>
        <label className="date-f">To <input type="date" value={filters.to} onChange={setF('to')} /></label>
      </div>
      {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
      {!data ? (
        <Loader />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table hover">
              <thead>
                <tr><th>Booking</th><th>Customer</th><th>Route</th><th>Ride time</th><th>Fare</th><th>Status</th><th>Payment</th><th>Driver</th></tr>
              </thead>
              <tbody>
                {data.bookings.map((b) => (
                  <tr key={b._id} onClick={() => openDrawer(b._id)}>
                    <td><b className="mono">#{b.bookingCode}</b><div className="muted small">{b.vehicleSnapshot?.icon} {b.vehicleSnapshot?.name}</div></td>
                    <td>{b.user?.name}<div className="muted small">{b.passengerPhone}</div></td>
                    <td className="small">{shortAddr(b.pickup.address, 1)}<br /><span className="muted">→</span> {shortAddr(b.drop.address, 1)}<div className="faint">{b.distanceKm} km</div></td>
                    <td className="small">{dateTime(b.scheduledAt)}{b.rideType === 'scheduled' && <div><span className="tag-ev" style={{ color: 'var(--accent)', borderColor: 'rgba(139,92,246,.4)', background: 'rgba(139,92,246,.1)' }}>SCHEDULED</span></div>}</td>
                    <td><b>{rupees(b.fare.total)}</b></td>
                    <td><StatusBadge status={b.status} /></td>
                    <td><StatusBadge status={b.paymentStatus} /><div className="muted small">{b.paymentMethod}</div></td>
                    <td className="small">{b.driver?.name || <span className="faint">—</span>}</td>
                  </tr>
                ))}
                {data.bookings.length === 0 && <tr><td colSpan={8} className="center muted">No bookings match these filters</td></tr>}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </div>
      )}
      {openId && <BookingDrawer id={openId} onClose={closeDrawer} onChanged={load} />}
    </>
  );
}
