import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div>
            <div className="brand"><Logo /></div>
            <p className="muted" style={{ maxWidth: 340, margin: 0 }}>
              Cars, autos, e-rickshaws and bike taxis — booked in under a minute, with upfront fares.
            </p>
          </div>
          <div>
            <h4>Ride</h4>
            <Link to="/book" className="u-link">Book now</Link>
            <Link to="/bookings" className="u-link">My bookings</Link>
            <Link to="/profile" className="u-link">Profile</Link>
          </div>
          <div>
            <h4>Company</h4>
            <a href="/#fleet" className="u-link">Fleet</a>
            <a href="/#how" className="u-link">How it works</a>
            <a href="/#faq" className="u-link">FAQ</a>
          </div>
          <div>
            <h4>Contact</h4>
            <span>+91 90000 00000</span>
            <span>support@bookmycar.com</span>
            <span className="muted">24×7 support</span>
          </div>
        </div>
        <div className="footer-big" aria-hidden="true">BookMy<span>Car</span></div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} BookMyCar · Demo project, no real payments</span>
        <a href="#top" className="u-link row" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          Back to top <ArrowUp size={14} strokeWidth={1.5} />
        </a>
      </div>
    </footer>
  );
}
