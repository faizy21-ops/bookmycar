import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle, ArrowLeft, Banknote, CalendarClock, Car, CarFront, CircleCheck, Clock, CreditCard,
  Flag, History, KeyRound, MessageSquare, Navigation, Phone, ReceiptText, Ruler, UserCheck, UserRound,
  Users, XCircle,
} from 'lucide-react';
import api, { errMsg } from '../api.js';
import Loader from '../components/Loader.jsx';
import RouteMap from '../components/RouteMap.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { dateTime, rupees, STATUS_LABEL } from '../utils/format.js';

const FLOW = [
  ['pending', Clock],
  ['confirmed', CircleCheck],
  ['assigned', UserCheck],
  ['ongoing', Navigation],
  ['completed', Flag],
];

export default function BookingDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .get(`/bookings/${id}`)
      .then((r) => setData(r.data))
      .catch((e) => setError(errMsg(e)));

  useEffect(() => {
    load();
    const t = setInterval(load, 20000); // pick up admin status changes
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const cancel = async () => {
    const reason = window.prompt('Reason for cancelling (optional):', '');
    if (reason === null) return;
    setBusy(true);
    try {
      await api.post(`/bookings/${id}/cancel`, { reason: reason || undefined });
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (error && !data) return <div className="container"><div className="alert error"><AlertCircle size={18} /> {error}</div></div>;
  if (!data) return <Loader />;
  const { booking: b, payments } = data;
  const stepIndex = FLOW.findIndex(([s]) => s === b.status);
  const canCancel = ['pending', 'confirmed', 'assigned'].includes(b.status);
  const needsPay = b.paymentMethod === 'online' && b.paymentStatus !== 'paid' && b.status !== 'cancelled';

  return (
    <div className="container">
      {params.get('paid') && <div className="alert success"><CircleCheck size={18} /> Payment successful! Your ride is confirmed.</div>}
      {params.get('new') && <div className="alert success"><CircleCheck size={18} /> Booking confirmed! Pay {rupees(b.fare.total)} in cash to the driver.</div>}

      <Link to="/bookings" className="back-link"><ArrowLeft size={15} /> My bookings</Link>
      <div className="page-head">
        <div>
          <h1 className="page-title">Booking <span className="mono" style={{ fontSize: '0.8em' }}>#{b.bookingCode}</span></h1>
          <p className="page-sub">Booked on {dateTime(b.createdAt)}</p>
        </div>
        <StatusBadge status={b.status} />
      </div>

      {b.status !== 'cancelled' ? (
        <div className="card timeline">
          {FLOW.map(([s, Icon], i) => (
            <div key={s} className={`tl-step ${i <= stepIndex ? 'done' : ''} ${i === stepIndex ? 'current' : ''}`}>
              <span className="tl-dot"><Icon size={17} /></span>
              <span className="tl-label">{STATUS_LABEL[s]}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="alert error">
          <XCircle size={18} />
          <span>
            Cancelled by {b.cancelledBy}{b.cancelReason ? ` — ${b.cancelReason}` : ''}.
            {b.paymentStatus === 'paid' && ' Your refund will be processed by our team.'}
            {b.paymentStatus === 'refunded' && ' Your payment has been refunded.'}
          </span>
        </div>
      )}

      <div className="detail-grid">
        <div>
          <div className="card">
            <RouteMap pickup={b.pickup} drop={b.drop} height={320} />
            <div className="route-full">
              <div><span className="dot dot-pickup" /><div><small>PICKUP</small><p>{b.pickup.address}</p></div></div>
              <div><span className="dot dot-drop" /><div><small>DROP</small><p>{b.drop.address}</p></div></div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title"><History size={18} /> Status history</h3>
            <ul className="history">
              {[...b.statusHistory].reverse().map((h, i) => (
                <li key={i}>
                  <StatusBadge status={h.status} />
                  <span>{h.note}</span>
                  <small className="faint">{dateTime(h.at)}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          {['confirmed', 'assigned', 'ongoing'].includes(b.status) && (
            <div className="card otp-card">
              <small><KeyRound size={14} /> Share this OTP with your driver to start the ride</small>
              <div className="otp">{b.rideOtp}</div>
            </div>
          )}

          {b.driver?.name && (
            <div className="card">
              <h3 className="card-title"><UserCheck size={18} /> Your driver</h3>
              <div className="driver">
                <span className="avatar">{b.driver.name[0]}</span>
                <div>
                  <b style={{ color: '#fff' }}>{b.driver.name}</b>
                  <div className="muted small row"><Car size={13} /> {b.driver.vehicleNumber || '—'}</div>
                </div>
                {b.driver.phone && <a className="btn btn-glass btn-sm" href={`tel:${b.driver.phone}`}><Phone size={14} /> Call</a>}
              </div>
            </div>
          )}

          <div className="card">
            <h3 className="card-title"><CarFront size={18} /> Ride details</h3>
            <dl className="kv">
              <dt><Car size={14} /> Vehicle</dt><dd>{b.vehicleSnapshot.icon} {b.vehicleSnapshot.name}</dd>
              <dt><CalendarClock size={14} /> When</dt><dd>{b.rideType === 'scheduled' ? dateTime(b.scheduledAt) : `Now (${dateTime(b.createdAt)})`}</dd>
              <dt><Ruler size={14} /> Distance</dt><dd>{b.distanceKm} km · ~{b.durationMin} min</dd>
              <dt><UserRound size={14} /> Passenger</dt><dd>{b.passengerName} · {b.passengerPhone}</dd>
              <dt><Users size={14} /> Seats</dt><dd>{b.passengers}</dd>
              {b.notes && (<><dt><MessageSquare size={14} /> Note</dt><dd>{b.notes}</dd></>)}
            </dl>
          </div>

          <div className="card">
            <h3 className="card-title"><ReceiptText size={18} /> Payment</h3>
            <div className="sum-row"><span>Base fare</span><span>{rupees(b.fare.base)}</span></div>
            <div className="sum-row"><span>Distance charge</span><span>{rupees(b.fare.distance)}</span></div>
            <div className="sum-row total"><span>Total</span><span>{rupees(b.fare.total)}</span></div>
            <div className="sum-row">
              <span>Method</span>
              <span className="row">{b.paymentMethod === 'cash' ? <><Banknote size={15} /> Cash</> : <><CreditCard size={15} /> Online</>}</span>
            </div>
            <div className="sum-row"><span>Status</span><StatusBadge status={b.paymentStatus} /></div>
            {payments.length > 0 && (
              <details className="small">
                <summary>Transactions ({payments.length})</summary>
                {payments.map((p) => (
                  <div key={p._id} className="sum-row">
                    <span className="mono">{p.transactionId || p.orderId || p.gateway}{p.channel ? ` · ${p.channel}` : ''}</span>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </details>
            )}
            {needsPay && (
              <Link to={`/pay/${b._id}`} className="btn btn-primary btn-block"><CreditCard size={17} /> Pay {rupees(b.fare.total)} now</Link>
            )}
          </div>

          {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
          {canCancel && (
            <button className="btn btn-danger btn-block" onClick={cancel} disabled={busy}><XCircle size={17} /> Cancel booking</button>
          )}
        </div>
      </div>
    </div>
  );
}
