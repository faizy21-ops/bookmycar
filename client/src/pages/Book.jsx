import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle, ArrowRight, ArrowUpDown, Banknote, CalendarClock, Check, Clock, CreditCard,
  MapPinned, MessageSquare, Phone, Ruler, Timer, UserRound, Users, Zap,
} from 'lucide-react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import LocationSearch, { reverseGeocode } from '../components/LocationSearch.jsx';
import RouteMap from '../components/RouteMap.jsx';
import { rupees } from '../utils/format.js';

const DRAFT_KEY = 'bmc_draft';

const localInputValue = (d) => {
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
};

export default function Book() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initial = useMemo(() => {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}');
    const s = location.state || {};
    return { ...draft, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [pickup, setPickup] = useState(initial.pickup || null);
  const [drop, setDrop] = useState(initial.drop || null);
  const [active, setActive] = useState(initial.pickup ? 'drop' : 'pickup');
  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [vehicleId, setVehicleId] = useState(initial.vehicleId || '');
  const [rideType, setRideType] = useState(initial.rideType || 'now');
  const [scheduledAt, setScheduledAt] = useState(initial.scheduledAt || localInputValue(new Date(Date.now() + 60 * 60000)));
  const [details, setDetails] = useState({
    passengerName: initial.passengerName || '',
    passengerPhone: initial.passengerPhone || '',
    passengers: initial.passengers || 1,
    notes: initial.notes || '',
  });
  const [paymentMethod, setPaymentMethod] = useState(initial.paymentMethod || 'online');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setDetails((d) => ({ ...d, passengerName: d.passengerName || user.name, passengerPhone: d.passengerPhone || user.phone }));
    }
  }, [user]);

  // Re-quote whenever both points are set.
  useEffect(() => {
    if (!pickup || !drop) {
      setQuote(null);
      return;
    }
    setQuoting(true);
    setError('');
    api
      .post('/bookings/quote', { pickup, drop })
      .then((r) => {
        setQuote(r.data);
        if (!r.data.options.some((o) => o.vehicle._id === vehicleId)) setVehicleId(r.data.options[0]?.vehicle._id || '');
      })
      .catch((e) => setError(errMsg(e)))
      .finally(() => setQuoting(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.lat, pickup?.lng, drop?.lat, drop?.lng]);

  const selected = quote?.options.find((o) => o.vehicle._id === vehicleId);

  const onMapPick = async (lat, lng) => {
    const place = { address: 'Locating…', lat, lng };
    const setter = active === 'pickup' ? setPickup : setDrop;
    setter(place);
    const address = await reverseGeocode(lat, lng);
    setter({ address, lat, lng });
    if (active === 'pickup' && !drop) setActive('drop');
  };

  const swap = () => {
    setPickup(drop);
    setDrop(pickup);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!pickup || !drop) return setError('Please set both pickup and drop locations');
    if (!selected) return setError('Please choose a vehicle');

    const draft = { pickup, drop, vehicleId, rideType, scheduledAt, ...details, paymentMethod };
    if (!user) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      navigate('/login', { state: { from: '/book' } });
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post('/bookings', {
        ...draft,
        vehicleTypeId: vehicleId,
        scheduledAt: rideType === 'scheduled' ? new Date(scheduledAt).toISOString() : undefined,
      });
      sessionStorage.removeItem(DRAFT_KEY);
      navigate(paymentMethod === 'online' ? `/pay/${data.booking._id}` : `/bookings/${data.booking._id}?new=1`);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">Book a ride</h1>
      <p className="page-sub">Set your route, pick a vehicle and confirm — that’s it.</p>
      <form className="book-grid" onSubmit={submit}>
        <div>
          <div className="card">
            <h3 className="card-title"><span className="num">1</span> Pickup & drop</h3>
            <LocationSearch
              dot="pickup"
              label="Pickup"
              placeholder="Search pickup location"
              value={pickup}
              onChange={(p) => {
                setPickup(p);
                if (p && !drop) setActive('drop');
              }}
              onFocus={() => setActive('pickup')}
              allowCurrent
            />
            <LocationSearch dot="drop" label="Drop" placeholder="Search drop location" value={drop} onChange={setDrop} onFocus={() => setActive('drop')} />
            <div className="map-hint">
              <MapPinned size={15} /> Tap the map to set the
              <b className={active === 'pickup' ? 'txt-pickup' : 'txt-drop'}>{active}</b> point
              <button type="button" className="link" onClick={() => setActive(active === 'pickup' ? 'drop' : 'pickup')}>
                · set {active === 'pickup' ? 'drop' : 'pickup'} instead
              </button>
              {pickup && drop && (
                <button type="button" className="link" onClick={swap} style={{ marginLeft: 'auto' }}>
                  <ArrowUpDown size={14} /> Swap
                </button>
              )}
            </div>
            <RouteMap pickup={pickup} drop={drop} onPick={onMapPick} />
            {quote && (
              <div className="trip-meta">
                <span className="chip"><Ruler size={14} /> {quote.distanceKm} km</span>
                <span className="chip"><Timer size={14} /> ~{quote.durationMin} min</span>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="card-title"><span className="num">2</span> Choose vehicle</h3>
            {!quote && !quoting && <p className="muted">Set pickup and drop to see fares.</p>}
            {quoting && <p className="muted row"><span className="spinner sm" /> Calculating fares…</p>}
            <div className="vehicle-options">
              {quote?.options.map(({ vehicle: v, fare }) => (
                <label key={v._id} className={`option ${vehicleId === v._id ? 'selected' : ''}`}>
                  <input type="radio" name="vehicle" checked={vehicleId === v._id} onChange={() => setVehicleId(v._id)} />
                  <span className="v-emoji sm">{v.icon}</span>
                  <span className="option-body">
                    <b>
                      {v.name} {v.isElectric && <span className="tag-ev"><Zap size={10} /> EV</span>}
                    </b>
                    <small><Users size={12} /> {v.seats} · {v.description}</small>
                  </span>
                  <span className="option-price">{rupees(fare.total)}</span>
                  <span className="option-check">{vehicleId === v._id && <Check size={12} strokeWidth={3} />}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="card">
            <h3 className="card-title"><span className="num">3</span> When</h3>
            <div className="seg">
              <button type="button" className={rideType === 'now' ? 'on' : ''} onClick={() => setRideType('now')}><Clock size={15} /> Ride now</button>
              <button type="button" className={rideType === 'scheduled' ? 'on' : ''} onClick={() => setRideType('scheduled')}><CalendarClock size={15} /> Schedule</button>
            </div>
            {rideType === 'scheduled' && (
              <input
                type="datetime-local"
                required
                min={localInputValue(new Date(Date.now() + 16 * 60000))}
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
            )}
          </div>

          <div className="card">
            <h3 className="card-title"><span className="num">4</span> Passenger details</h3>
            <label>Name</label>
            <div className="input-icon"><UserRound size={16} /><input required value={details.passengerName} onChange={(e) => setDetails({ ...details, passengerName: e.target.value })} /></div>
            <div className="form-2">
              <div>
                <label>Mobile</label>
                <div className="input-icon"><Phone size={16} /><input required type="tel" value={details.passengerPhone} onChange={(e) => setDetails({ ...details, passengerPhone: e.target.value })} /></div>
              </div>
              <div>
                <label>Passengers</label>
                <div className="input-icon">
                  <Users size={16} />
                  <input type="number" min={1} max={selected?.vehicle.seats || 8} value={details.passengers} onChange={(e) => setDetails({ ...details, passengers: e.target.value })} />
                </div>
              </div>
            </div>
            <label>Note for driver (optional)</label>
            <div className="input-icon"><MessageSquare size={16} /><input value={details.notes} onChange={(e) => setDetails({ ...details, notes: e.target.value })} placeholder="Landmark, luggage, etc." /></div>
          </div>

          <div className="card">
            <h3 className="card-title"><span className="num">5</span> Payment</h3>
            <div className="vehicle-options">
              <label className={`option ${paymentMethod === 'online' ? 'selected' : ''}`}>
                <input type="radio" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} />
                <span className="pay-ico"><CreditCard size={19} /></span>
                <span className="option-body"><b>Pay online</b><small>UPI, cards, net banking, wallets</small></span>
                <span className="option-check">{paymentMethod === 'online' && <Check size={12} strokeWidth={3} />}</span>
              </label>
              <label className={`option ${paymentMethod === 'cash' ? 'selected' : ''}`}>
                <input type="radio" checked={paymentMethod === 'cash'} onChange={() => setPaymentMethod('cash')} />
                <span className="pay-ico"><Banknote size={19} /></span>
                <span className="option-body"><b>Cash</b><small>Pay the driver after your ride</small></span>
                <span className="option-check">{paymentMethod === 'cash' && <Check size={12} strokeWidth={3} />}</span>
              </label>
            </div>
          </div>

          <div className="card summary">
            <h3 className="card-title">Fare summary</h3>
            {selected ? (
              <>
                <div className="sum-row"><span>Base fare</span><span>{rupees(selected.fare.base)}</span></div>
                <div className="sum-row"><span>Distance · {quote.distanceKm} km × {rupees(selected.vehicle.perKm)}</span><span>{rupees(selected.fare.distance)}</span></div>
                {selected.fare.total > selected.fare.base + selected.fare.distance && (
                  <div className="sum-row"><span>Minimum fare applied</span><span>{rupees(selected.vehicle.minFare)}</span></div>
                )}
                <div className="sum-row total"><span>Total</span><span>{rupees(selected.fare.total)}</span></div>
              </>
            ) : (
              <p className="muted">Your fare will appear here.</p>
            )}
            {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
            <button className="btn btn-primary btn-block btn-lg" disabled={busy || !selected}>
              {busy ? (
                <><span className="spinner sm" /> Booking…</>
              ) : !user ? (
                <>Login to book <ArrowRight size={18} /></>
              ) : paymentMethod === 'online' ? (
                <>Continue to pay {selected ? rupees(selected.fare.total) : ''} <ArrowRight size={18} /></>
              ) : (
                <>Confirm booking <Check size={18} /></>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
