import { useEffect } from 'react';
import { TileLayer, useMap, useMapEvents } from 'react-leaflet';

export function OsmTileLayer() {
  return (
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
  );
}

/** Pans and zooms to the given [lat, lng] points whenever they change. */
export function FitBounds({ points, padding = 30 }) {
  const map = useMap();
  const key = JSON.stringify(points);

  useEffect(() => {
    const coordinates = JSON.parse(key);
    if (coordinates.length === 1) map.setView(coordinates[0], Math.max(map.getZoom(), 14));
    else if (coordinates.length > 1) map.fitBounds(coordinates, { padding: [padding, padding] });
  }, [key, padding, map]);

  return null;
}

export function MapClickHandler({ onClick }) {
  useMapEvents({ click: (event) => onClick(event.latlng) });
  return null;
}
