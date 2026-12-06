import { useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin, X } from 'lucide-react';

const NOMINATIM = 'https://nominatim.openstreetmap.org';

export async function reverseGeocode(lat, lng) {
  try {
    const r = await fetch(`${NOMINATIM}/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18`);
    const data = await r.json();
    return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

/**
 * Address input with OpenStreetMap suggestions.
 * value: { address, lat, lng } | null
 */
export default function LocationSearch({ label, dot, value, onChange, onFocus, placeholder, allowCurrent }) {
  const [text, setText] = useState(value?.address || '');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef();
  const typed = useRef(false);

  useEffect(() => {
    setText(value?.address || '');
  }, [value?.address]);

  useEffect(() => {
    if (!typed.current) return undefined;
    clearTimeout(timer.current);
    if (text.trim().length < 3) {
      setResults([]);
      return undefined;
    }
    timer.current = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`${NOMINATIM}/search?format=json&limit=6&countrycodes=in&q=${encodeURIComponent(text)}`);
        setResults(await r.json());
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setBusy(false);
      }
    }, 450);
    return () => clearTimeout(timer.current);
  }, [text]);

  const pick = (r) => {
    typed.current = false;
    setOpen(false);
    onChange({ address: r.display_name, lat: Number(r.lat), lng: Number(r.lon) });
  };

  const useCurrent = () => {
    if (!navigator.geolocation) return alert('Location is not supported in this browser');
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        onChange({ address: await reverseGeocode(lat, lng), lat, lng });
        setBusy(false);
      },
      () => {
        setBusy(false);
        alert('Could not get your location. Please allow location access or type the address.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const clear = () => {
    typed.current = false;
    setText('');
    setResults([]);
    onChange(null);
  };

  return (
    <div className="loc-field">
      {label && <label>{label}</label>}
      <div className="loc-input">
        <span className={`dot dot-${dot}`} />
        <input
          value={text}
          placeholder={placeholder}
          onFocus={() => {
            onFocus?.();
            if (results.length) setOpen(true);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          onChange={(e) => {
            typed.current = true;
            setText(e.target.value);
            if (!e.target.value) onChange(null);
          }}
        />
        {busy && <span className="spinner sm" />}
        {!busy && text && (
          <button type="button" className="icon-btn sm" title="Clear" onClick={clear}><X size={14} /></button>
        )}
        {allowCurrent && !busy && (
          <button type="button" className="icon-btn sm" title="Use my current location" onClick={useCurrent}><LocateFixed size={15} /></button>
        )}
      </div>
      {open && results.length > 0 && (
        <ul className="loc-results">
          {results.map((r) => (
            <li key={r.place_id} onMouseDown={() => pick(r)}>
              <MapPin size={16} />
              <span>
                <b>{r.display_name.split(',')[0]}</b>
                <small>{r.display_name.split(',').slice(1, 4).join(',')}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
