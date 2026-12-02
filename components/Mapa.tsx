'use client';

import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { LatLngTuple } from 'leaflet';

// Constante con coordenadas de Valencia (latitud, longitud)
const VALENCIA_COORDENADAS: LatLngTuple = [39.4699, -0.3763] as const;

export default function Mapa() {
  return (
    <MapContainer
      center={VALENCIA_COORDENADAS}
      zoom={13}
      style={{ height: '100vh', width: '100%' }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors'
      />
    </MapContainer>
  );
}
