import { TIPOS_INCIDENCIA } from '@/types/incidencia';
import type { DatosIncidenciaInput, TipoIncidencia } from '@/types/incidencia';

export const MAX_CARACTERES_DESCRIPCION = 280;

export type ResultadoValidacion =
  | { valido: true; datos: DatosIncidenciaInput }
  | { valido: false; error: string };

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esTipoValido(valor: unknown): valor is TipoIncidencia {
  return (
    typeof valor === 'string' &&
    (TIPOS_INCIDENCIA as readonly string[]).includes(valor)
  );
}

function esNumeroEnRango(valor: unknown, min: number, max: number): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= min && valor <= max;
}

export function validarIncidencia(datos: unknown): ResultadoValidacion {
  if (!esObjeto(datos)) {
    return { valido: false, error: 'Los datos enviados no son válidos' };
  }

  const { tipo, descripcion, lat, lng } = datos;

  if (!esTipoValido(tipo)) {
    return { valido: false, error: 'El tipo de incidencia no es válido' };
  }

  if (typeof descripcion !== 'string') {
    return { valido: false, error: 'La descripción es obligatoria' };
  }
  const descripcionLimpia = descripcion.trim();
  if (descripcionLimpia.length === 0) {
    return { valido: false, error: 'La descripción no puede estar vacía' };
  }
  if (descripcionLimpia.length > MAX_CARACTERES_DESCRIPCION) {
    return {
      valido: false,
      error: `La descripción no puede superar ${MAX_CARACTERES_DESCRIPCION} caracteres`,
    };
  }

  if (!esNumeroEnRango(lat, -90, 90) || !esNumeroEnRango(lng, -180, 180)) {
    return { valido: false, error: 'La ubicación no es válida' };
  }

  return { valido: true, datos: { tipo, descripcion: descripcionLimpia, lat, lng } };
}