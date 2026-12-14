import { MAX_CARACTERES_DESCRIPCION, NIVELES_PELIGRO } from '@/types/incidencia';
import type { DatosIncidenciaInput, NivelPeligro } from '@/types/incidencia';

export type ResultadoValidacion =
  | { valido: true; datos: DatosIncidenciaInput }
  | { valido: false; error: string };

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esNivelValido(valor: unknown): valor is NivelPeligro {
  return (
    typeof valor === 'string' &&
    (NIVELES_PELIGRO as readonly string[]).includes(valor)
  );
}

function esNumeroEnRango(valor: unknown, min: number, max: number): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= min && valor <= max;
}

export function validarIncidencia(datos: unknown): ResultadoValidacion {
  if (!esObjeto(datos)) {
    return { valido: false, error: 'Los datos enviados no son válidos' };
  }

  const { descripcion, peligro, lat, lng } = datos;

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

  if (!esNivelValido(peligro)) {
    return { valido: false, error: 'El nivel de peligro no es válido' };
  }

  if (!esNumeroEnRango(lat, -90, 90) || !esNumeroEnRango(lng, -180, 180)) {
    return { valido: false, error: 'La ubicación no es válida' };
  }

  return {
    valido: true,
    datos: { descripcion: descripcionLimpia, peligro, lat, lng },
  };
}