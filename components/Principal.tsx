'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import type { LatLngTuple } from 'leaflet';
import FormularioIncidencia from './FormularioIncidencia';
import { guardarCodigoEdicion, leerCodigosEdicion } from '@/lib/codigos-edicion';
import type { CodigosEdicion } from '@/lib/codigos-edicion';
import type { IncidenciaPublica } from '@/types/incidencia';

const Mapa = dynamic(() => import('./Mapa'), { ssr: false });

type Modo = 'navegando' | 'eligiendo' | 'formulario' | 'editando';
type Punto = { lat: number; lng: number };

export default function Principal() {
  const [incidencias, setIncidencias] = useState<IncidenciaPublica[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [modo, setModo] = useState<Modo>('navegando');
  const [puntoElegido, setPuntoElegido] = useState<Punto | null>(null);
  const [incidenciaEditada, setIncidenciaEditada] = useState<IncidenciaPublica | null>(null);
  const [codigos, setCodigos] = useState<CodigosEdicion>({});

  useEffect(() => {
    let activo = true;
    fetch('/api/incidencias')
      .then((res) => {
        if (!res.ok) throw new Error('Respuesta no válida');
        return res.json() as Promise<IncidenciaPublica[]>;
      })
      .then((data) => {
        if (!activo) return;
        setIncidencias(data);
        // localStorage solo existe en el navegador, por eso se lee aquí
        setCodigos(leerCodigosEdicion());
      })
      .catch(() => {
        if (activo) setError('No se pudieron cargar las incidencias');
      });
    return () => {
      activo = false;
    };
  }, []);

  const idsEditables = useMemo(() => new Set(Object.keys(codigos)), [codigos]);

  function elegirPunto(lat: number, lng: number) {
    setPuntoElegido({ lat, lng });
    setModo('formulario');
  }

  function empezarEdicion(incidencia: IncidenciaPublica) {
    setIncidenciaEditada(incidencia);
    setModo('editando');
  }

  function cerrarFormulario() {
    setPuntoElegido(null);
    setIncidenciaEditada(null);
    setModo('navegando');
  }

  function incidenciaGuardada(incidencia: IncidenciaPublica, codigoNuevo?: string) {
    if (codigoNuevo) {
      setCodigos(guardarCodigoEdicion(incidencia.id, codigoNuevo));
    }
    setIncidencias((anteriores) =>
      anteriores.some((i) => i.id === incidencia.id)
        ? anteriores.map((i) => (i.id === incidencia.id ? incidencia : i))
        : [incidencia, ...anteriores]
    );
    cerrarFormulario();
  }

  const puntoParaMapa: LatLngTuple | null = puntoElegido
    ? [puntoElegido.lat, puntoElegido.lng]
    : null;

  const tokenEdicion = incidenciaEditada ? (codigos[incidenciaEditada.id] ?? null) : null;
  const mostrarFormulario =
    (modo === 'formulario' && puntoElegido !== null) ||
    (modo === 'editando' && incidenciaEditada !== null && tokenEdicion !== null);

  return (
    <div className="relative h-screen w-full">
      <Mapa
        incidencias={incidencias}
        puntoElegido={puntoParaMapa}
        eligiendoPunto={modo === 'eligiendo'}
        onElegirPunto={elegirPunto}
        idsEditables={idsEditables}
        onEditar={empezarEdicion}
      />

      {modo === 'navegando' && (
        <button
          type="button"
          onClick={() => setModo('eligiendo')}
          className="absolute bottom-6 left-1/2 z-[1000] -translate-x-1/2 rounded-full bg-blue-600 px-6 py-3 font-medium text-white shadow-lg hover:bg-blue-700"
        >
          Añadir incidencia
        </button>
      )}

      {modo === 'eligiendo' && (
        <div className="absolute bottom-6 left-1/2 z-[1000] flex -translate-x-1/2 flex-col items-center gap-2">
          <div className="rounded bg-gray-800 px-4 py-2 text-white shadow-lg">
            Toca el mapa para marcar el punto
          </div>
          <button
            type="button"
            onClick={cerrarFormulario}
            className="rounded bg-gray-600 px-4 py-2 text-white shadow-lg hover:bg-gray-700"
          >
            Cancelar
          </button>
        </div>
      )}

      {mostrarFormulario && (
        <div className="absolute inset-x-0 bottom-0 z-[1000] max-h-[80vh] overflow-y-auto rounded-t-lg bg-white shadow-lg">
          <FormularioIncidencia
            key={incidenciaEditada?.id ?? 'nueva'}
            punto={modo === 'formulario' ? puntoElegido : null}
            incidenciaEditada={modo === 'editando' ? incidenciaEditada : null}
            tokenEdicion={modo === 'editando' ? tokenEdicion : null}
            onGuardada={incidenciaGuardada}
            onCancelar={cerrarFormulario}
          />
        </div>
      )}

      {error && (
        <div className="absolute left-4 top-4 z-[1000] rounded bg-yellow-100 px-4 py-2 text-yellow-800 shadow">
          {error}
        </div>
      )}
    </div>
  );
}