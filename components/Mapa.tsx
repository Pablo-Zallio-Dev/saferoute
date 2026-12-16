'use client';

import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { COLORES_PELIGRO, ETIQUETAS_PELIGRO } from '@/types/incidencia';
import type { IncidenciaPublica } from '@/types/incidencia';

// Coordenadas de Valencia (latitud, longitud)
const VALENCIA_COORDENADAS: LatLngTuple = [39.4699, -0.3763];

function crearIcono(clasesColor: string) {
  return L.divIcon({
    className: '',
    html: `<div class="${clasesColor} h-5 w-5 rounded-full border-2 border-white shadow"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

interface MapaProps {
  incidencias: IncidenciaPublica[];
  puntoElegido: LatLngTuple | null;
  eligiendoPunto: boolean;
  onElegirPunto: (lat: number, lng: number) => void;
  idsEditables: ReadonlySet<string>;
  onEditar: (incidencia: IncidenciaPublica) => void;
  onMarcarResuelta: (id: string) => void;
}

// Escucha los toques en el mapa solo cuando se está eligiendo un punto
function SelectorDePunto({
  activo,
  onElegir,
}: {
  activo: boolean;
  onElegir: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(evento) {
      if (activo) onElegir(evento.latlng.lat, evento.latlng.lng);
    },
  });
  return null;
}

// Cuando se elige un punto en la mitad inferior, sube el mapa para que
// el punto no quede tapado por el formulario
function AjustarVista({ punto }: { punto: LatLngTuple | null }) {
  const mapa = useMap();
  const lat = punto?.[0];
  const lng = punto?.[1];

  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    const alto = mapa.getSize().y;
    const posicion = mapa.latLngToContainerPoint([lat, lng]);
    if (posicion.y > alto * 0.4) {
      mapa.panBy([0, posicion.y - alto * 0.25], { animate: true });
    }
  }, [lat, lng, mapa]);

  return null;
}

function MarcadorIncidencia({
  incidencia,
  editable,
  onEditar,
  onMarcarResuelta,
}: {
  incidencia: IncidenciaPublica;
  editable: boolean;
  onEditar: (incidencia: IncidenciaPublica) => void;
  onMarcarResuelta: (id: string) => void;
}) {
  const mapa = useMap();

  return (
    <Marker
      position={[incidencia.lat, incidencia.lng]}
      icon={crearIcono(COLORES_PELIGRO[incidencia.peligro])}
    >
      <Popup>
        <span
          className={`${COLORES_PELIGRO[incidencia.peligro]} ${
            incidencia.peligro === 'bajo' ? 'text-black' : 'text-white'
          } rounded px-2 py-0.5 text-sm font-semibold`}
        >
          {ETIQUETAS_PELIGRO[incidencia.peligro]}
        </span>
        <p>{incidencia.descripcion}</p>
        <div className="flex gap-2">
          {editable && (
            <button
              type="button"
              onClick={() => {
                mapa.closePopup();
                onEditar(incidencia);
              }}
              className="rounded bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700"
            >
              Editar
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              mapa.closePopup();
              onMarcarResuelta(incidencia.id);
            }}
            className="rounded bg-gray-200 px-3 py-1 text-sm font-medium text-gray-800 hover:bg-gray-300"
          >
            Ya no está aquí
          </button>
        </div>
      </Popup>
    </Marker>
  );
}

export default function Mapa({
  incidencias,
  puntoElegido,
  eligiendoPunto,
  onElegirPunto,
  idsEditables,
  onEditar,
  onMarcarResuelta,
}: MapaProps) {
  return (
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
      <SelectorDePunto activo={eligiendoPunto} onElegir={onElegirPunto} />
      <AjustarVista punto={puntoElegido} />
      {incidencias.map((inc) => (
        <MarcadorIncidencia
          key={inc.id}
          incidencia={inc}
          editable={idsEditables.has(inc.id)}
          onEditar={onEditar}
          onMarcarResuelta={onMarcarResuelta}
        />
      ))}
      {puntoElegido && (
        <Marker position={puntoElegido} icon={crearIcono('bg-blue-600')} />
      )}
    </MapContainer>
  );
}