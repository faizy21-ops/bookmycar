import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Banknote, CalendarClock, ChevronRight, CreditCard, Plus, ReceiptText, Ruler } from 'lucide-react';
import api, { errMsg } from '../api.js';
import Loader from '../components/Loader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { dateTime, rupees, shortAddr } from '../utils/format.js';

const ACTIVE = ['pending', 'confirmed', 'assigned', 'ongoing'];
const TABS = [
  ['all', 'All', () => true],
  ['upcoming', 'Upcoming', (b) => ACTIVE.includes(b.status)],
  ['completed', 'Completed', (b) => b.status === 'completed'],
  ['cancelled', 'Cancelled', (b) => b.status === 'cancelled'],
];

export default function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [tab, setTab] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/bookings').then((r) => setBookings(r.data.bookings)).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="container"><div className="alert error"><AlertCircle size={18} /> {error}</div></div>;
  if (!bookings) return <Loader />;

  const filter = TABS.find((t) => t[0] === tab)[2];
  const list = bookings.filter(filter);

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1 className="page-title">My bookings</h1>
          <p className="page-sub">All your rides, past and upcoming.</p>
        </div>
        <Link to="/book" className="btn btn-primary"><Plus size={17} /> New booking</Link>
      </div>
      <div className="tabs">
        {TABS.map(([k, l, fn]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {l} <span className="count">{bookings.filter(fn).length}</span>
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="card empty">
          <div className="empty-ico"><ReceiptText size={28} /></div>
          <h3>No bookings here yet</h3>
          <p className="muted">When you book a ride, it will show up here.</p>
          <Link to="/book" className="btn btn-primary">Book your first ride</Link>
        </div>
      ) : (
        <div className="booking-list">
          {list.map((b) => (
            <Link to={`/bookings/${b._id}`} key={b._id} className="card booking-item">
              <span className="v-emoji">{b.vehicleSnapshot?.icon}</span>
              <div className="bi-main">
                <div className="bi-top">
                  <b>{b.vehicleSnapshot?.name}</b>
                  <span className="faint small mono">#{b.bookingCode}</span>
                </div>
                <div className="route-mini">
                  <div><span className="dot dot-pickup" /> <span>{shortAddr(b.pickup.address)}</span></div>
                  <div><span className="dot dot-drop" /> <span>{shortAddr(b.drop.address)}</span></div>
                </div>
                <div className="bi-meta">
                  <span><CalendarClock size={13} /> {dateTime(b.scheduledAt)}</span>
                  <span><Ruler size={13} /> {b.distanceKm} km</span>
                  <span>{b.paymentMethod === 'cash' ? <Banknote size={13} /> : <CreditCard size={13} />} {b.paymentMethod === 'cash' ? 'Cash' : 'Online'}</span>
                </div>
              </div>
              <div className="bi-side">
                <b>{rupees(b.fare.total)}</b>
                <StatusBadge status={b.status} />
                <StatusBadge status={b.paymentStatus} />
              </div>
              <ChevronRight size={18} className="faint" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
