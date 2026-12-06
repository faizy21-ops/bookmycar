import { useEffect } from 'react';
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';

const INDIA_CENTER = [22.9734, 78.6569];

function FitToPoints({ pickup, drop }) {
  const map = useMap();
  useEffect(() => {
    const pts = [pickup, drop].filter(Boolean).map((p) => [p.lat, p.lng]);
    if (pts.length === 2) map.fitBounds(pts, { padding: [50, 50] });
    else if (pts.length === 1) map.setView(pts[0], 14);
  }, [pickup?.lat, pickup?.lng, drop?.lat, drop?.lng, map]);
  return null;
}

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick?.(e.latlng.lat, e.latlng.lng) });
  return null;
}

const marker = (color) => ({ color: '#111213', weight: 3, fillColor: color, fillOpacity: 1 });
const halo = (color) => ({ color, weight: 0, fillColor: color, fillOpacity: 0.22 });

export default function RouteMap({ pickup, drop, onPick, height = 380 }) {
  return (
    <div className="map-wrap" style={{ height }}>
      <MapContainer center={INDIA_CENTER} zoom={5} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        {/* Free OSM tiles, turned dark with a CSS filter (see .leaflet-tile-pane in styles.css) */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {pickup && drop && (
          <>
            <Polyline positions={[[pickup.lat, pickup.lng], [drop.lat, drop.lng]]} pathOptions={{ color: '#ff6a1a', weight: 10, opacity: 0.2 }} />
            <Polyline positions={[[pickup.lat, pickup.lng], [drop.lat, drop.lng]]} pathOptions={{ color: '#ff6a1a', weight: 3, dashArray: '8 10' }} />
          </>
        )}
        {pickup && (
          <>
            <CircleMarker center={[pickup.lat, pickup.lng]} radius={20} pathOptions={halo('#4ade80')} />
            <CircleMarker center={[pickup.lat, pickup.lng]} radius={9} pathOptions={marker('#4ade80')}>
              <Tooltip>Pickup</Tooltip>
            </CircleMarker>
          </>
        )}
        {drop && (
          <>
            <CircleMarker center={[drop.lat, drop.lng]} radius={20} pathOptions={halo('#ff6a1a')} />
            <CircleMarker center={[drop.lat, drop.lng]} radius={9} pathOptions={marker('#ff6a1a')}>
              <Tooltip>Drop</Tooltip>
            </CircleMarker>
          </>
        )}
        <FitToPoints pickup={pickup} drop={drop} />
        {onPick && <ClickHandler onPick={onPick} />}
      </MapContainer>
    </div>
  );
}
