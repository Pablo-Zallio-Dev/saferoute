'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { LatLngTuple } from 'leaflet';
import FormularioIncidencia from './FormularioIncidencia';
import type { IncidenciaPublica } from '@/types/incidencia';

const Mapa = dynamic(() => import('./Mapa'), { ssr: false });

type Modo = 'navegando' | 'eligiendo' | 'formulario';
type Punto = { lat: number; lng: number };

export default function Principal() {
  const [incidencias, setIncidencias] = useState<IncidenciaPublica[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [modo, setModo] = useState<Modo>('navegando');
  const [puntoElegido, setPuntoElegido] = useState<Punto | null>(null);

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

  function elegirPunto(lat: number, lng: number) {
    setPuntoElegido({ lat, lng });
    setModo('formulario');
  }

  function incidenciaEnviada(nueva: IncidenciaPublica) {
    setIncidencias((anteriores) => [nueva, ...anteriores]);
    setPuntoElegido(null);
    setModo('navegando');
  }

  function cancelar() {
    setPuntoElegido(null);
    setModo('navegando');
  }

  const puntoParaMapa: LatLngTuple | null = puntoElegido
    ? [puntoElegido.lat, puntoElegido.lng]
    : null;

  return (
    <div className="relative h-screen w-full">
      <Mapa
        incidencias={incidencias}
        puntoElegido={puntoParaMapa}
        eligiendoPunto={modo === 'eligiendo'}
        onElegirPunto={elegirPunto}
      />

      {modo === 'navegando' && (
        <button
          type="button"
          onClick={() => setModo('eligiendo')}
          className="absolute bottom-6 left-1/2 z-1000 -translate-x-1/2 rounded-full bg-blue-600 px-6 py-3 font-medium text-white shadow-lg hover:bg-blue-700"
        >
          Añadir incidencia
        </button>
      )}

      {modo === 'eligiendo' && (
        <div className="absolute bottom-6 left-1/2 z-1000 flex -translate-x-1/2 flex-col items-center gap-2">
          <div className="rounded bg-gray-800 px-4 py-2 text-white shadow-lg">
            Toca el mapa para marcar el punto
          </div>
          <button
            type="button"
            onClick={cancelar}
            className="rounded bg-gray-600 px-4 py-2 text-white shadow-lg hover:bg-gray-700"
          >
            Cancelar
          </button>
        </div>
      )}

      {modo === 'formulario' && puntoElegido && (
        <div className="absolute inset-x-0 bottom-0 z-1000 max-h-[80vh] overflow-y-auto rounded-t-lg bg-white shadow-lg">
          <FormularioIncidencia
            punto={puntoElegido}
            onEnviada={incidenciaEnviada}
            onCancelar={cancelar}
          />
        </div>
      )}

      {error && (
        <div className="absolute left-4 top-4 z-1000 rounded bg-yellow-100 px-4 py-2 text-yellow-800 shadow">
          {error}
        </div>
      )}
    </div>
  );
}