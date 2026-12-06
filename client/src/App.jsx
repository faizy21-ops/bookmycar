import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import useReveal from './hooks/useReveal.js';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Loader from './components/Loader.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Book from './pages/Book.jsx';
import Payment from './pages/Payment.jsx';
import MyBookings from './pages/MyBookings.jsx';
import BookingDetail from './pages/BookingDetail.jsx';
import Profile from './pages/Profile.jsx';
import AdminLayout from './admin/AdminLayout.jsx';
import Dashboard from './admin/Dashboard.jsx';
import AdminBookings from './admin/Bookings.jsx';
import AdminPayments from './admin/Payments.jsx';
import AdminUsers from './admin/Users.jsx';
import AdminVehicles from './admin/Vehicles.jsx';

function RequireAuth({ children, admin = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

// Pages that run edge-to-edge under the transparent header.
const FLUSH = ['/', '/login', '/register'];

export default function App() {
  const { pathname } = useLocation();
  const inAdmin = pathname.startsWith('/admin');
  useReveal();

  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      {!inAdmin && <Navbar />}
      <main className={inAdmin ? '' : `site-main ${FLUSH.includes(pathname) ? 'flush' : ''}`}>
        <div key={inAdmin ? 'admin' : pathname} className={inAdmin ? '' : 'page-enter'}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/book" element={<Book />} />
            <Route path="/pay/:id" element={<RequireAuth><Payment /></RequireAuth>} />
            <Route path="/bookings" element={<RequireAuth><MyBookings /></RequireAuth>} />
            <Route path="/bookings/:id" element={<RequireAuth><BookingDetail /></RequireAuth>} />
            <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
            <Route path="/admin" element={<RequireAuth admin><AdminLayout /></RequireAuth>}>
              <Route index element={<Dashboard />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="vehicles" element={<AdminVehicles />} />
            </Route>
            <Route path="*" element={<div className="container empty"><h2>Page not found</h2></div>} />
          </Routes>
        </div>
      </main>
      {!inAdmin && <Footer />}
    </>
  );
}
