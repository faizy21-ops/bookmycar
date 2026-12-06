import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Banknote, CircleCheck, CircleX, CreditCard, Hourglass, RotateCcw, Search, Wallet } from 'lucide-react';
import api, { errMsg } from '../api.js';
import Loader from '../components/Loader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { dateTime, rupees, STATUS_LABEL } from '../utils/format.js';
import Pager from './Pager.jsx';

export default function AdminPayments() {
  const [filters, setFilters] = useState({ q: '', status: '', method: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    const query = Object.fromEntries(Object.entries({ ...filters, page }).filter(([, v]) => v));
    api.get('/admin/payments', { params: query }).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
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

  const mark = async (p, status) => {
    if (!window.confirm(status === 'refunded' ? `Mark ${rupees(p.amount)} as refunded?` : `Mark ${rupees(p.amount)} cash as received?`)) return;
    try {
      await api.patch(`/admin/payments/${p._id}`, { status });
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const sum = (st) => data?.summary.find((x) => x._id === st) || { amount: 0, count: 0 };

  return (
    <>
      <h1 className="page-title">Payments</h1>
      <p className="page-sub">Every online and cash payment across all bookings.</p>
      {data && (
        <div className="stat-grid">
          <div className="card stat"><small>Collected</small><span className="stat-ico green"><CircleCheck size={20} /></span><b>{rupees(sum('success').amount)}</b><span>{sum('success').count} payments</span></div>
          <div className="card stat"><small>Cash pending</small><span className="stat-ico amber"><Hourglass size={20} /></span><b>{rupees(sum('pending').amount)}</b><span>{sum('pending').count} payments</span></div>
          <div className="card stat"><small>Refunded</small><span className="stat-ico blue"><RotateCcw size={20} /></span><b>{rupees(sum('refunded').amount)}</b><span>{sum('refunded').count} payments</span></div>
          <div className="card stat"><small>Failed / abandoned</small><span className="stat-ico" style={{ color: 'var(--red)', background: 'rgba(248,113,113,.1)' }}><CircleX size={20} /></span><b>{sum('failed').count + sum('created').count}</b><span>attempts</span></div>
        </div>
      )}
      <div className="card filters">
        <div className="input-icon">
          <Search size={16} />
          <input placeholder="Search booking code, txn id, customer…" value={filters.q} onChange={setF('q')} />
        </div>
        <select value={filters.status} onChange={setF('status')}>
          <option value="">All statuses</option>
          {['created', 'pending', 'success', 'failed', 'refunded'].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select value={filters.method} onChange={setF('method')}>
          <option value="">All methods</option>
          <option value="online">Online</option>
          <option value="cash">Cash</option>
        </select>
      </div>
      {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
      {!data ? (
        <Loader />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Booking</th><th>Customer</th><th>Method</th><th>Reference</th><th>Amount</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {data.payments.map((p) => (
                  <tr key={p._id}>
                    <td className="small muted">{dateTime(p.paidAt || p.createdAt)}</td>
                    <td>{p.booking ? <Link to={`/admin/bookings?open=${p.booking._id}`} className="mono">#{p.booking.bookingCode}</Link> : '—'}</td>
                    <td>{p.user?.name}<div className="muted small">{p.user?.email}</div></td>
                    <td>
                      <span className="row">
                        {p.method === 'cash' ? <><Banknote size={15} /> Cash</> : <>{p.channel === 'wallet' ? <Wallet size={15} /> : <CreditCard size={15} />} {p.channel || 'Online'}</>}
                      </span>
                    </td>
                    <td className="mono small">{p.transactionId || p.orderId || '—'}{p.failureReason && <div className="faint">{p.failureReason}</div>}</td>
                    <td><b>{rupees(p.amount)}</b></td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      {p.status === 'pending' && <button className="btn btn-success btn-sm" onClick={() => mark(p, 'success')}><CircleCheck size={14} /> Received</button>}
                      {p.status === 'success' && <button className="btn btn-ghost btn-sm" onClick={() => mark(p, 'refunded')}><RotateCcw size={14} /> Refund</button>}
                    </td>
                  </tr>
                ))}
                {data.payments.length === 0 && <tr><td colSpan={8} className="center muted">No payments found</td></tr>}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </div>
      )}
    </>
  );
}
