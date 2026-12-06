import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeIndianRupee, CalendarClock, ChevronDown,
  KeyRound, Leaf, MapPinned, Plus, ShieldCheck,
} from 'lucide-react';
import api from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import LocationSearch from '../components/LocationSearch.jsx';
import { rupees } from '../utils/format.js';

const STEPS = [
  ['Set your route', 'Search an address, use your current location, or tap the map to drop a pin for pickup and drop.', 'Pickup and drop pinned on the map'],
  ['Compare every vehicle', 'See the upfront fare for e-rickshaws, autos, bike taxis and cars side by side — base fare plus per-km, nothing hidden.', 'A clear price before you commit'],
  ['Pay your way', 'Pay online with UPI, card, net banking or a wallet — or simply choose cash and pay the driver at the end.', 'Instant confirmation'],
  ['Ride and track', 'Share your 4-digit ride OTP with the driver, follow the live status, and find every trip in My bookings.', 'Driver details, OTP and history'],
];

const FEATURES = [
  [BadgeIndianRupee, 'Upfront fares', 'Base fare plus a per-km rate. The price you see is the price you pay.'],
  [KeyRound, 'OTP-secured', 'Every ride starts only after you share your one-time code.'],
  [Leaf, 'Electric options', 'E-rickshaws and EV cars for quieter, cleaner trips.'],
  [CalendarClock, 'Now or later', 'Ride right away, or schedule a pickup for later.'],
];

const FAQS = [
  ['How is the fare calculated?', 'Each vehicle has a base fare and a per-kilometre rate. We estimate the distance from your pickup and drop points and show the total upfront. A minimum fare applies to very short trips.'],
  ['Can I pay in cash?', 'Yes. Choose “Cash” at checkout and your ride is confirmed immediately — just pay the driver at the end of the trip.'],
  ['Can I book a ride for later?', 'Yes. Pick “Schedule” and choose a date and time at least 15 minutes from now.'],
  ['How do I cancel a booking?', 'Open the booking from My bookings and tap “Cancel booking”. Rides can be cancelled until the trip starts.'],
  ['What is the ride OTP?', 'A 4-digit code shown on your booking. Share it with the driver so the ride starts only for you.'],
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [pickup, setPickup] = useState(null);
  const [drop, setDrop] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [step, setStep] = useState(0);
  const [faq, setFaq] = useState(-1);

  useEffect(() => {
    api.get('/vehicles').then((r) => setVehicles(r.data.vehicles)).catch(() => {});
  }, []);

  const go = (e) => {
    e.preventDefault();
    navigate('/book', { state: { pickup, drop } });
  };

  const minFare = vehicles.length ? Math.min(...vehicles.map((v) => v.minFare || v.baseFare)) : 25;

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero" id="home">
        <div className="hero-bg" aria-hidden="true">
          <div className="hero-road" />
          <div className="hero-glow" />
          <div className="hero-grain" />
        </div>
        <div className="container hero-inner">
          <div className="hero-top">
            <div>
              <p className="hero-kicker" data-hero style={{ '--i': 0 }}>
                <span className="live" /> Cars · Autos · E-rickshaws · Bike taxis
              </p>
              <h1 data-hero style={{ '--i': 1 }}>Rides that get you there, on time.</h1>
            </div>

            <form className="hero-card" data-hero style={{ '--i': 2 }} onSubmit={go}>
              <h3>Where to? <MapPinned size={18} strokeWidth={1.5} color="var(--orange)" /></h3>
              <p className="muted small" style={{ margin: 0 }}>Instant fares for every vehicle.</p>
              <LocationSearch dot="pickup" label="Pickup" placeholder="Enter pickup location" value={pickup} onChange={setPickup} allowCurrent />
              <LocationSearch dot="drop" label="Drop" placeholder="Enter drop location" value={drop} onChange={setDrop} />
              <button className="btn btn-primary btn-block btn-lg">See prices <ArrowRight size={18} strokeWidth={1.5} /></button>
            </form>
          </div>

          <div className="hero-row">
            <p data-hero style={{ '--i': 3 }}>
              Upfront prices, OTP-secured rides and live booking status — from a quick auto hop to a family SUV.
            </p>
            <div className="hero-actions" data-hero style={{ '--i': 4 }}>
              <button className="btn btn-light btn-lg" onClick={() => navigate('/book')}>
                Book a ride <ArrowDownRight size={17} strokeWidth={1.5} />
              </button>
              <a href="#fleet" className="btn btn-outline-light btn-lg">Explore the fleet</a>
            </div>
          </div>

          <div className="hero-foot" data-hero style={{ '--i': 5 }}>
            <span>Starting at {rupees(minFare)} · no hidden charges</span>
            <a href="#proof">Scroll to discover <ArrowDown size={15} strokeWidth={1.5} /></a>
          </div>
        </div>
      </section>

      {/* ---------- Proof ---------- */}
      <section className="proof" id="proof">
        <div className="container proof-grid">
          {[
            ['Vehicle types', vehicles.length || 6],
            ['Starting fare', rupees(minFare)],
            ['Hidden charges', '₹0'],
            ['Booking hours', '24×7'],
          ].map(([l, v], i) => (
            <div key={l} data-reveal style={{ '--d': i }}>
              <p className="lbl">{l}</p>
              <p className="val">{v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Fleet ---------- */}
      <section className="section" id="fleet">
        <div className="container">
          <div className="section-head" data-reveal>
            <p className="tag">Our fleet</p>
            <h2>Six ways to ride. One simple app.</h2>
          </div>
          <div className="fleet-grid">
            {vehicles.map((v, i) => (
              <article
                key={v._id}
                className={`fleet-card ${i % 4 === 1 || i % 4 === 2 ? 'alt' : ''}`}
                data-reveal
                style={{ '--d': i % 3 }}
                onClick={() => navigate('/book', { state: { pickup, drop, vehicleId: v._id } })}
              >
                <div className="top">
                  <span className="idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="emoji">{v.icon}</span>
                </div>
                <div>
                  <h3>{v.name} {v.isElectric && <span className="tag-ev">EV</span>}</h3>
                  <p>{v.description}</p>
                  <div className="meta">
                    <span>{v.seats} seat{v.seats > 1 ? 's' : ''}</span>
                    <span><b>{rupees(v.perKm)}</b>/km</span>
                    <span>from {rupees(v.minFare || v.baseFare)}</span>
                  </div>
                </div>
                <ArrowUpRight className="go" size={22} strokeWidth={1.5} />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Marquee ---------- */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <span key={k}>
              {['E-Rickshaw', 'Auto Rickshaw', 'Bike Taxi', 'EV Mini Car', 'Sedan', 'SUV', 'Ride now', 'Schedule later'].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ---------- How it works ---------- */}
      <section className="section light" id="how">
        <div className="container">
          <div className="section-head" data-reveal>
            <p className="tag">How it works</p>
            <h2>Clear steps. Fewer surprises.</h2>
          </div>
          <div className="process">
            <div className="process-aside" data-reveal>
              <p>From search to seat in under a minute — and you always know what happens next.</p>
              <button className="btn btn-dark btn-lg" onClick={() => navigate('/book')}>Start booking <ArrowRight size={17} strokeWidth={1.5} /></button>
            </div>
            <div>
              {STEPS.map(([title, text, out], i) => (
                <button
                  key={title}
                  className={`process-step ${step === i ? 'open' : ''}`}
                  aria-expanded={step === i}
                  onClick={() => setStep(step === i ? -1 : i)}
                >
                  <span className="n">0{i + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <div className="detail">
                      <div>
                        <p>{text}</p>
                        <p style={{ fontSize: '0.9rem', color: 'rgba(0,0,0,.4)', marginTop: 12 }}>Result: {out}</p>
                      </div>
                    </div>
                  </div>
                  <ChevronDown className="pm" size={22} strokeWidth={1.5} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="section">
        <div className="container">
          <div className="section-head" data-reveal>
            <p className="tag">Why BookMyCar</p>
            <h2>Built for the trips you take every day.</h2>
          </div>
          <div className="feature-grid">
            {FEATURES.map(([Icon, t, d], i) => (
              <div key={t} className="feature-cell" data-reveal style={{ '--d': i }}>
                <Icon size={28} strokeWidth={1.5} />
                <h4>{t}</h4>
                <p>{d}</p>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 28, gap: 10, color: 'var(--muted)' }} data-reveal>
            <ShieldCheck size={18} strokeWidth={1.5} color="var(--orange)" /> Every driver is assigned by our team and every ride is tracked from booking to drop.
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section light" id="faq">
        <div className="container">
          <div className="section-head" data-reveal>
            <p className="tag">FAQ</p>
            <h2>A few direct answers.</h2>
          </div>
          <div className="faq">
            <p className="muted" style={{ color: 'rgba(0,0,0,.55)', margin: 0 }} data-reveal>
              Still unsure? Write to support@bookmycar.com — we reply within a day.
            </p>
            <div>
              {FAQS.map(([q, a], i) => (
                <div key={q} className={`faq-item ${faq === i ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="faq-q"
                    aria-expanded={faq === i}
                    aria-controls={`faq-answer-${i}`}
                    onClick={() => setFaq(faq === i ? -1 : i)}
                  >
                    {q} <Plus size={22} strokeWidth={1.5} />
                  </button>
                  <div className="faq-a" id={`faq-answer-${i}`} aria-hidden={faq !== i}><div><p>{a}</p></div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="section orange cta">
        <div className="container">
          <h2 data-reveal>Let’s get you moving.</h2>
          <div className="cta-row" data-reveal>
            <p>Pick a pickup point, choose your ride and you’re on your way — pay online or in cash.</p>
            <div className="hero-actions">
              <button className="btn btn-dark btn-lg" onClick={() => navigate('/book')}>Book a ride <ArrowRight size={17} strokeWidth={1.5} /></button>
              {!user && <button className="btn btn-ghost btn-lg" style={{ borderColor: 'rgba(0,0,0,.4)', color: '#000' }} onClick={() => navigate('/register')}>Create account</button>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
