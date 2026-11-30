'use client';

import { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css'; // Import CSS trực tiếp để chống lỗi vỡ Layout
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';

type MapLocation = {
  id: string;
  lat: number;
  lng: number;
  name: string;
  category: string;
  /** Visit order shown inside the marker (1-based). Omit for a plain dot. */
  label?: number;
  /** Extra popup line, e.g. "Ngày 2 · Sáng". */
  subtitle?: string;
};

type MapComponentProps = {
  locations: MapLocation[];
  /** Draw a line through the locations in the order given. */
  showRoute?: boolean;
};

function createMarkerIcon(category: string, label?: number) {
  const palette: Record<string, string> = {
    ATTRACTION: '#10b981',
    RESTAURANT: '#f97316',
    CAFE: '#d97706',
    DEFAULT: '#4f46e5',
  };

  const color = palette[category] || palette.DEFAULT;

  if (label !== undefined) {
    return L.divIcon({
      className: 'custom-map-marker',
      html: `<span style="display:flex; align-items:center; justify-content:center; width:26px; height:26px; border-radius:50%; background:${color}; color:#fff; font:700 12px/1 system-ui,sans-serif; border:3px solid white; box-shadow:0 1px 4px rgba(15,23,42,0.35);">${label}</span>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      popupAnchor: [0, -12],
    });
  }

  return L.divIcon({
    className: 'custom-map-marker',
    html: `<span style="display:block; width:18px; height:18px; border-radius:50%; background:${color}; border:3px solid white; box-shadow:0 0 0 3px rgba(15,23,42,0.08);"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });
}

function FitBounds({ locations }: { locations: MapLocation[] }) {
  const map = useMap();

  useEffect(() => {
    if (!locations || locations.length === 0) return;

    const bounds = L.latLngBounds(
      locations.map((location) => [location.lat, location.lng] as [number, number])
    );

    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        padding: [50, 50],
        maxZoom: 16, // Giới hạn mức độ zoom cận cảnh
      });
    }
  }, [map, locations]);

  return null;
}

export default function MapComponent({ locations, showRoute = false }: MapComponentProps) {
  const center = locations.length > 0
    ? [locations[0].lat, locations[0].lng] as [number, number]
    : ([11.9404, 108.4421] as [number, number]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <MapContainer
        center={center}
        zoom={12}
        maxZoom={18} // Khóa maxZoom để OSM không bị mất ảnh
        scrollWheelZoom={true}
        className="h-[420px] w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
          maxZoom={18}
        />
        <FitBounds locations={locations} />

        {showRoute && locations.length > 1 && (
          <Polyline
            positions={locations.map((l) => [l.lat, l.lng] as [number, number])}
            pathOptions={{ color: '#6366f1', weight: 3, opacity: 0.55, dashArray: '6 8' }}
          />
        )}

        {locations.map((location) => (
          <Marker
            key={location.id}
            position={[location.lat, location.lng]}
            icon={createMarkerIcon(location.category, location.label)}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold text-slate-900">{location.name}</div>
                <div className="mt-1 text-slate-600">{location.subtitle || location.category}</div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
