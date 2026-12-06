import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Transparent over the home hero; solid once scrolled or on other pages.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const overHero = pathname === '/' || pathname === '/login' || pathname === '/register';
  const solid = scrolled || open || !overHero;

  const doLogout = () => {
    logout();
    navigate('/');
  };

  const links = [
    ['/book', 'Book a ride'],
    ...(user ? [['/bookings', 'My bookings'], ['/profile', 'Profile']] : []),
    ...(user?.role === 'admin' ? [['/admin', 'Admin']] : []),
  ];

  return (
    <>
    <header className={`navbar ${solid ? 'solid' : ''}`}>
      <div className="container nav-inner">
        <Link to="/" className="brand" aria-label="BookMyCar home">
          <Logo />
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/admin' ? false : undefined}>{label}</NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          {user ? (
            <button className="btn btn-ghost btn-sm" onClick={doLogout}><LogOut size={15} strokeWidth={1.5} /> Logout</button>
          ) : (
            <>
              <Link to="/login" className="btn btn-sm u-link" style={{ padding: 0, minHeight: 0 }}>Login</Link>
              <Link to="/register" className="btn btn-light btn-sm">Get started <ArrowUpRight size={15} strokeWidth={1.5} /></Link>
            </>
          )}
        </div>

        <button className="icon-btn nav-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'}>
          {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
      </div>
    </header>

      {open && (
        <div className="mobile-menu">
          {links.map(([to, label]) => (
            <Link key={to} to={to}>{label} <ArrowUpRight size={22} strokeWidth={1.5} /></Link>
          ))}
          {user ? (
            <button className="m-link" onClick={doLogout}>Logout <LogOut size={22} strokeWidth={1.5} /></button>
          ) : (
            <>
              <Link to="/login">Login <ArrowUpRight size={22} strokeWidth={1.5} /></Link>
              <Link to="/register">Get started <ArrowUpRight size={22} strokeWidth={1.5} /></Link>
            </>
          )}
        </div>
      )}
    </>
  );
}
