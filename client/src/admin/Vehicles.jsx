import { useEffect, useState } from 'react';
import { AlertCircle, CarFront, CircleCheck, Info, Pencil, Plus, Save, Trash2, Zap } from 'lucide-react';
import api, { errMsg } from '../api.js';
import Loader from '../components/Loader.jsx';
import { rupees } from '../utils/format.js';

const EMPTY = { name: '', category: 'car', icon: '🚗', description: '', seats: 4, baseFare: 50, perKm: 12, minFare: 80, isElectric: false, isActive: true, sortOrder: 10 };

export default function AdminVehicles() {
  const [vehicles, setVehicles] = useState(null);
  const [editing, setEditing] = useState(null); // vehicle object, or EMPTY for a new one
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => api.get('/admin/vehicles').then((r) => setVehicles(r.data.vehicles)).catch((e) => setError(errMsg(e)));
  useEffect(() => {
    load();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const body = { ...editing, seats: Number(editing.seats), baseFare: Number(editing.baseFare), perKm: Number(editing.perKm), minFare: Number(editing.minFare), sortOrder: Number(editing.sortOrder) };
      if (editing._id) await api.put(`/admin/vehicles/${editing._id}`, body);
      else await api.post('/admin/vehicles', body);
      setEditing(null);
      setMsg('Vehicle saved');
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const remove = async (v) => {
    if (!window.confirm(`Delete ${v.name}? (If it has bookings it will be deactivated instead.)`)) return;
    try {
      const { data } = await api.delete(`/admin/vehicles/${v._id}`);
      setMsg(data.message);
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const toggle = async (v) => {
    await api.put(`/admin/vehicles/${v._id}`, { isActive: !v.isActive });
    load();
  };

  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Vehicles & fares</h1>
          <p className="page-sub row"><Info size={15} /> Fare = base + (per-km × distance), never below the minimum. Changes apply to new bookings.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}><Plus size={17} /> Add vehicle</button>
      </div>
      {msg && <div className="alert success" style={{ marginTop: 0 }}><CircleCheck size={18} /> {msg}</div>}
      {error && <div className="alert error"><AlertCircle size={18} /> {error}</div>}
      {!vehicles ? (
        <Loader />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Vehicle</th><th>Category</th><th>Seats</th><th>Base</th><th>Per km</th><th>Min fare</th><th>Bookings</th><th>Active</th><th /></tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v._id} className={v.isActive ? '' : 'dim'}>
                    <td>
                      <div className="cell-user">
                        <span className="v-emoji sm">{v.icon}</span>
                        <div>
                          <b>{v.name}</b> {v.isElectric && <span className="tag-ev"><Zap size={10} /> EV</span>}
                          <div className="muted small">{v.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="muted" style={{ textTransform: 'capitalize' }}>{v.category}</td>
                    <td>{v.seats}</td>
                    <td>{rupees(v.baseFare)}</td>
                    <td><b>{rupees(v.perKm)}</b></td>
                    <td>{rupees(v.minFare)}</td>
                    <td>{v.bookings}</td>
                    <td>
                      <label className="switch" title={v.isActive ? 'Active' : 'Inactive'}>
                        <input type="checkbox" checked={v.isActive} onChange={() => toggle(v)} />
                        <span />
                      </label>
                    </td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" title="Edit" onClick={() => setEditing({ ...v })}><Pencil size={15} /></button>
                        <button className="icon-btn" title="Delete" onClick={() => remove(v)} style={{ color: 'var(--red)' }}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="modal card" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <h3><CarFront size={20} /> {editing._id ? `Edit ${editing.name}` : 'New vehicle type'}</h3>
            <div className="form-grid">
              <div><label>Name</label><input required value={editing.name} onChange={set('name')} /></div>
              <div><label>Icon (emoji)</label><input value={editing.icon} onChange={set('icon')} /></div>
              <div>
                <label>Category</label>
                <select value={editing.category} onChange={set('category')}>
                  <option value="car">Car</option>
                  <option value="rickshaw">Rickshaw</option>
                  <option value="bike">Bike</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div><label>Seats</label><input type="number" min={1} required value={editing.seats} onChange={set('seats')} /></div>
              <div><label>Base fare (₹)</label><input type="number" min={0} required value={editing.baseFare} onChange={set('baseFare')} /></div>
              <div><label>Per km (₹)</label><input type="number" min={0} step="0.5" required value={editing.perKm} onChange={set('perKm')} /></div>
              <div><label>Minimum fare (₹)</label><input type="number" min={0} value={editing.minFare} onChange={set('minFare')} /></div>
              <div><label>Sort order</label><input type="number" value={editing.sortOrder} onChange={set('sortOrder')} /></div>
            </div>
            <label>Description</label>
            <input value={editing.description} onChange={set('description')} />
            <div className="checks">
              <label><span className="switch"><input type="checkbox" checked={editing.isElectric} onChange={set('isElectric')} /><span /></span> Electric vehicle</label>
              <label><span className="switch"><input type="checkbox" checked={editing.isActive} onChange={set('isActive')} /><span /></span> Active (bookable)</label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary"><Save size={16} /> Save</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
