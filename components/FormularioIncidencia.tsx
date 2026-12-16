'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  COLORES_PELIGRO,
  ETIQUETAS_PELIGRO,
  MAX_CARACTERES_DESCRIPCION,
  NIVELES_PELIGRO,
} from '@/types/incidencia';
import type {
  IncidenciaCreada,
  IncidenciaPublica,
  NivelPeligro,
} from '@/types/incidencia';

interface FormularioIncidenciaProps {
  // Al crear: el punto elegido en el mapa
  punto: { lat: number; lng: number } | null;
  // Al editar: la incidencia y su código de edición
  incidenciaEditada: IncidenciaPublica | null;
  tokenEdicion: string | null;
  // Al crear, llega también el código de edición nuevo
  onGuardada: (incidencia: IncidenciaPublica, codigoNuevo?: string) => void;
  onCancelar: () => void;
}

export default function FormularioIncidencia({
  punto,
  incidenciaEditada,
  tokenEdicion,
  onGuardada,
  onCancelar,
}: FormularioIncidenciaProps) {
  const edicion =
    incidenciaEditada && tokenEdicion
      ? { incidencia: incidenciaEditada, token: tokenEdicion }
      : null;

  const [descripcion, setDescripcion] = useState(incidenciaEditada?.descripcion ?? '');
  const [peligro, setPeligro] = useState<NivelPeligro | null>(
    incidenciaEditada?.peligro ?? null
  );
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const puedeEnviar =
    descripcion.trim().length > 0 &&
    peligro !== null &&
    !enviando &&
    (edicion !== null || punto !== null);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!puedeEnviar) return;

    const peticion = edicion
      ? {
          url: `/api/incidencias/${edicion.incidencia.id}`,
          metodo: 'PATCH',
          cuerpo: { descripcion, peligro, tokenEdicion: edicion.token },
        }
      : punto
        ? {
            url: '/api/incidencias',
            metodo: 'POST',
            cuerpo: { descripcion, peligro, lat: punto.lat, lng: punto.lng },
          }
        : null;
    if (!peticion) return;

    setEnviando(true);
    setError(null);

    try {
      const res = await fetch(peticion.url, {
        method: peticion.metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(peticion.cuerpo),
      });

      if (!res.ok) {
        const cuerpo = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(cuerpo?.error ?? 'No se pudo guardar la incidencia');
        return;
      }

      const datos = (await res.json()) as IncidenciaPublica | IncidenciaCreada;
      if ('tokenEdicion' in datos) {
        const { tokenEdicion: codigoNuevo, ...incidencia } = datos;
        onGuardada(incidencia, codigoNuevo);
      } else {
        onGuardada(datos);
      }
    } catch {
      setError('No se pudo conectar con el servidor');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={manejarEnvio} className="mx-auto max-w-md space-y-4 p-4">
      <h2 className="text-lg font-semibold text-gray-900">
        {edicion ? 'Editar incidencia' : 'Nueva incidencia'}
      </h2>

      <div>
        <label htmlFor="descripcion" className="mb-1 block text-sm font-medium text-gray-700">
          ¿Qué te has encontrado?
        </label>
        <textarea
          id="descripcion"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          maxLength={MAX_CARACTERES_DESCRIPCION}
          rows={4}
          placeholder="Describe lo que has visto en la ruta..."
          className="w-full resize-none rounded-md border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="mt-1 text-right text-xs text-gray-500">
          {descripcion.length}/{MAX_CARACTERES_DESCRIPCION}
        </p>
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-medium text-gray-700">Nivel de peligro</legend>
        <div className="grid grid-cols-3 gap-2">
          {NIVELES_PELIGRO.map((nivel) => {
            const elegido = peligro === nivel;
            return (
              <button
                key={nivel}
                type="button"
                aria-pressed={elegido}
                disabled={enviando}
                onClick={() => setPeligro(nivel)}
                className={`flex flex-col items-center gap-1 rounded-md p-3 text-sm font-semibold ${
                  elegido
                    ? `${COLORES_PELIGRO[nivel]} ${
                        nivel === 'bajo' ? 'text-black' : 'text-white'
                      } ring-2 ring-blue-300 ring-offset-2`
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span
                  className={`${COLORES_PELIGRO[nivel]} h-3 w-3 rounded-full border border-white`}
                />
                {ETIQUETAS_PELIGRO[nivel]}
              </button>
            );
          })}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={!puedeEnviar}
          className="flex-1 rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
        >
          {enviando ? 'Guardando...' : edicion ? 'Guardar cambios' : 'Enviar'}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          disabled={enviando}
          className="flex-1 rounded-md bg-gray-200 px-4 py-2 font-medium text-gray-700 hover:bg-gray-300 disabled:text-gray-400"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}