import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle, ArrowLeft, ArrowRight, CalendarClock, CircleCheck, CircleX, CreditCard,
  Info, Landmark, Lock, RotateCcw, Ruler, ShieldCheck, Smartphone, Wallet,
} from 'lucide-react';
import api, { errMsg } from '../api.js';
import Loader from '../components/Loader.jsx';
import { dateTime, rupees, shortAddr } from '../utils/format.js';

const CHANNELS = [
  ['upi', Smartphone, 'UPI', 'GPay, PhonePe, Paytm'],
  ['card', CreditCard, 'Card', 'Credit / debit card'],
  ['netbanking', Landmark, 'Net banking', 'All major banks'],
  ['wallet', Wallet, 'Wallet', 'Paytm, Amazon Pay'],
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [channel, setChannel] = useState('upi');
  const [stage, setStage] = useState('choose'); // choose | processing | success | failed
  const [txn, setTxn] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/${id}`)
      .then((r) => setBooking(r.data.booking))
      .catch((e) => setError(errMsg(e)));
  }, [id]);

  const pay = async (outcome = 'success') => {
    setError('');
    setStage('processing');
    try {
      const { data } = await api.post('/payments/order', { bookingId: id });
      await wait(1600); // feels like a real gateway
      const r = await api.post(`/payments/${data.payment._id}/complete`, { outcome, channel });
      setTxn(r.data.payment);
      setStage(outcome === 'success' ? 'success' : 'failed');
    } catch (e) {
      setError(errMsg(e));
      setStage('choose');
    }
  };

  if (error && !booking) return <div className="container"><div className="alert error"><AlertCircle size={18} /> {error}</div></div>;
  if (!booking) return <Loader />;

  const payable = booking.paymentMethod === 'online' && booking.paymentStatus !== 'paid' && booking.status !== 'cancelled';

  return (
    <div className="container" style={{ maxWidth: 980 }}>
      <Link to={`/bookings/${id}`} className="back-link"><ArrowLeft size={15} /> Booking details</Link>
      <h1 className="page-title">Checkout</h1>
      <p className="page-sub">Complete payment to confirm your ride.</p>

      <div className="checkout">
        <div className="card">
          <div className="pay-head">
            <span className="v-emoji">{booking.vehicleSnapshot.icon}</span>
            <div>
              <b style={{ color: '#fff' }}>{booking.vehicleSnapshot.name}</b>
              <div className="muted small mono">#{booking.bookingCode}</div>
            </div>
          </div>
          <div className="route-mini">
            <div><span className="dot dot-pickup" /> <span>{shortAddr(booking.pickup.address, 3)}</span></div>
            <div><span className="dot dot-drop" /> <span>{shortAddr(booking.drop.address, 3)}</span></div>
          </div>
          <div className="trip-meta">
            <span className="chip"><Ruler size={14} /> {booking.distanceKm} km</span>
            <span className="chip"><CalendarClock size={14} /> {booking.rideType === 'scheduled' ? dateTime(booking.scheduledAt) : 'Ride now'}</span>
          </div>
          <div style={{ marginTop: 18 }}>
            <div className="sum-row"><span>Base fare</span><span>{rupees(booking.fare.base)}</span></div>
            <div className="sum-row"><span>Distance charge</span><span>{rupees(booking.fare.distance)}</span></div>
            <div className="sum-row total"><span>Amount payable</span><span>{rupees(booking.fare.total)}</span></div>
          </div>
        </div>

        <div className="card" style={{ boxShadow: 'var(--glow), var(--shadow)' }}>
          {!payable && stage === 'choose' && (
            <div className="alert info">
              <Info size={18} />
              <span>This booking doesn’t need online payment. <Link to={`/bookings/${id}`}>View booking</Link></span>
            </div>
          )}

          {payable && stage === 'choose' && (
            <>
              <h3 className="card-title"><Lock size={18} /> Choose payment method</h3>
              <div className="channels">
                {CHANNELS.map(([key, Icon, label, sub]) => (
                  <label key={key} className={`option ${channel === key ? 'selected' : ''}`}>
                    <input type="radio" checked={channel === key} onChange={() => setChannel(key)} />
                    <span className="pay-ico"><Icon size={19} /></span>
                    <span className="option-body"><b>{label}</b><small>{sub}</small></span>
                  </label>
                ))}
              </div>
              {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
              <button className="btn btn-primary btn-block btn-lg" onClick={() => pay('success')}>
                <Lock size={16} /> Pay {rupees(booking.fare.total)}
              </button>
              <div className="center" style={{ marginTop: 10 }}>
                <button className="link small" onClick={() => pay('failed')}>Simulate a failed payment</button>
              </div>
              <div className="demo-note">
                <Info size={15} />
                <span>Demo checkout — no real money is charged. Choosing “Pay” marks the booking as paid.</span>
              </div>
            </>
          )}

          {stage === 'processing' && (
            <div className="processing">
              <span className="spinner" />
              <h3 style={{ marginTop: 20 }}>Processing payment…</h3>
              <p className="muted">Please don’t close this page.</p>
            </div>
          )}

          {stage === 'success' && (
            <div className="processing fade-up">
              <div className="result-ico ok"><CircleCheck size={38} /></div>
              <h3>Payment successful</h3>
              <p className="muted">{rupees(booking.fare.total)} paid · your ride is confirmed.</p>
              <p className="mono muted">{txn?.transactionId}</p>
              <button className="btn btn-primary btn-lg" onClick={() => navigate(`/bookings/${id}?paid=1`, { replace: true })}>
                View booking <ArrowRight size={18} />
              </button>
            </div>
          )}

          {stage === 'failed' && (
            <div className="processing fade-up">
              <div className="result-ico bad"><CircleX size={38} /></div>
              <h3>Payment failed</h3>
              <p className="muted">No money was deducted. You can try again.</p>
              <button className="btn btn-primary" onClick={() => setStage('choose')}><RotateCcw size={16} /> Try again</button>
            </div>
          )}

          <p className="muted small row" style={{ justifyContent: 'center', marginTop: 18 }}>
            <ShieldCheck size={15} /> Demo checkout · no real money is charged
          </p>
        </div>
      </div>
    </div>
  );
}
