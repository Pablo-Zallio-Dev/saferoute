'use client';

import { useEffect, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import type { LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { IncidenciaPublica, TipoIncidencia } from '@/types/incidencia';

// Coordenadas de Valencia (latitud, longitud)
const VALENCIA_COORDENADAS: LatLngTuple = [39.4699, -0.3763];

const COLORES_TIPO: Record<TipoIncidencia, string> = {
  cartel_roto: 'bg-orange-500',
  obstaculo: 'bg-red-600',
  otro: 'bg-slate-500',
};

const ETIQUETAS_TIPO: Record<TipoIncidencia, string> = {
  cartel_roto: 'Cartel roto',
  obstaculo: 'Obstáculo',
  otro: 'Otro',
};

function crearIcono(tipo: TipoIncidencia) {
  return L.divIcon({
    className: '',
    html: `<div class="${COLORES_TIPO[tipo]} h-5 w-5 rounded-full border-2 border-white shadow"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function MarcadorIncidencia({ incidencia }: { incidencia: IncidenciaPublica }) {
  return (
    <Marker
      position={[incidencia.lat, incidencia.lng]}
      icon={crearIcono(incidencia.tipo)}
    >
      <Popup>
        <strong>{ETIQUETAS_TIPO[incidencia.tipo]}</strong>
        <p>{incidencia.descripcion}</p>
      </Popup>
    </Marker>
  );
}

export default function Mapa() {
  const [incidencias, setIncidencias] = useState<IncidenciaPublica[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    fetch('/api/incidencias')
      .then((res) => {
        if (!res.ok) throw new Error('Respuesta no válida');
        return res.json() as Promise<IncidenciaPublica[]>;
      })
      .then((data) => {
        if (activo) setIncidencias(data);
      })
      .catch(() => {
        if (activo) setError('No se pudieron cargar las incidencias');
      });
    return () => {
      activo = false;
    };
  }, []);

  return (
    <div className="relative h-screen w-full">
      <MapContainer
        center={VALENCIA_COORDENADAS}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors'
        />
        {incidencias.map((inc) => (
          <MarcadorIncidencia key={inc.id} incidencia={inc} />
        ))}
      </MapContainer>
      {error && (
        <div className="absolute left-4 top-4 z-[1000] rounded bg-yellow-100 px-4 py-2 text-yellow-800 shadow">
          {error}
        </div>
      )}
    </div>
  );
}