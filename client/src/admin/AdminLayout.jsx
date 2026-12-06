import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CarFront, CreditCard, ExternalLink, LayoutDashboard, LogOut, Menu, ReceiptText, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/Logo.jsx';

const LINKS = [
  ['/admin', LayoutDashboard, 'Dashboard', true],
  ['/admin/bookings', ReceiptText, 'Bookings'],
  ['/admin/payments', CreditCard, 'Payments'],
  ['/admin/users', Users, 'Users'],
  ['/admin/vehicles', CarFront, 'Vehicles & fares'],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className={`admin ${open ? 'side-open' : ''}`}>
      <aside className="admin-side">
        <Link to="/admin" className="brand"><Logo /></Link>
        <span className="admin-tag">Admin console</span>
        <nav>
          <span className="nav-label">MANAGE</span>
          {LINKS.map(([to, Icon, label, end]) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/"><ExternalLink size={16} /> View website</Link>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <button className="icon-btn nav-toggle show" onClick={() => setOpen(!open)} aria-label="Menu"><Menu size={18} /></button>
          <div className="who">
            <div style={{ textAlign: 'right' }}>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </div>
            <span className="avatar sm">{user.name[0]}</span>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
      {open && <div className="side-backdrop" onClick={() => setOpen(false)} />}
    </div>
  );
}
