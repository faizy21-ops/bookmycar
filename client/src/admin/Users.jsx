import { useEffect, useState } from 'react';
import { AlertCircle, Ban, Search, ShieldCheck, ShieldOff, UserCheck } from 'lucide-react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from '../components/Loader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { dateOnly, rupees } from '../utils/format.js';
import Pager from './Pager.jsx';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [filters, setFilters] = useState({ q: '', role: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    const query = Object.fromEntries(Object.entries({ ...filters, page }).filter(([, v]) => v));
    api.get('/admin/users', { params: query }).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  };

  useEffect(() => {
    const t = setTimeout(load, filters.q ? 350 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

  const patch = async (u, body, question) => {
    if (!window.confirm(question)) return;
    try {
      await api.patch(`/admin/users/${u._id}`, body);
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <h1 className="page-title">Users</h1>
      <p className="page-sub">Customers and admins, with their booking activity.</p>
      <div className="card filters">
        <div className="input-icon">
          <Search size={16} />
          <input placeholder="Search name, email, phone…" value={filters.q} onChange={(e) => { setPage(1); setFilters({ ...filters, q: e.target.value }); }} />
        </div>
        <select value={filters.role} onChange={(e) => { setPage(1); setFilters({ ...filters, role: e.target.value }); }}>
          <option value="">All roles</option>
          <option value="user">Customers</option>
          <option value="admin">Admins</option>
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
                <tr><th>User</th><th>Contact</th><th>Role</th><th>Bookings</th><th>Spent</th><th>Joined</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {data.users.map((u) => {
                  const self = u._id === me.id;
                  return (
                    <tr key={u._id}>
                      <td><div className="cell-user"><span className="avatar sm">{u.name[0]}</span> <b>{u.name}</b></div></td>
                      <td className="small">{u.email}<div className="muted">{u.phone}</div></td>
                      <td>{u.role === 'admin' ? <StatusBadge status="admin" label="Admin" /> : <span className="muted">Customer</span>}</td>
                      <td>{u.bookings}</td>
                      <td><b>{rupees(u.spent)}</b></td>
                      <td className="small muted">{dateOnly(u.createdAt)}</td>
                      <td>{u.isBlocked ? <StatusBadge status="blocked" label="Blocked" /> : <StatusBadge status="active" label="Active" />}</td>
                      <td>
                        <div className="actions">
                          {self ? (
                            <span className="faint small">You</span>
                          ) : (
                            <>
                              <button
                                className={`btn btn-sm ${u.isBlocked ? 'btn-success' : 'btn-danger'}`}
                                onClick={() => patch(u, { isBlocked: !u.isBlocked }, `${u.isBlocked ? 'Unblock' : 'Block'} ${u.name}?`)}
                              >
                                {u.isBlocked ? <><UserCheck size={14} /> Unblock</> : <><Ban size={14} /> Block</>}
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() =>
                                  patch(u, { role: u.role === 'admin' ? 'user' : 'admin' }, u.role === 'admin' ? `Remove admin rights from ${u.name}?` : `Make ${u.name} an admin? They will see all bookings and payments.`)
                                }
                              >
                                {u.role === 'admin' ? <><ShieldOff size={14} /> Remove admin</> : <><ShieldCheck size={14} /> Make admin</>}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {data.users.length === 0 && <tr><td colSpan={8} className="center muted">No users found</td></tr>}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </div>
      )}
    </>
  );
}
