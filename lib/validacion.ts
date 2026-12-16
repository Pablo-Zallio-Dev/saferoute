import { MAX_CARACTERES_DESCRIPCION, NIVELES_PELIGRO } from '@/types/incidencia';
import type {
  DatosEdicionInput,
  DatosIncidenciaInput,
  NivelPeligro,
} from '@/types/incidencia';

type Resultado<T> = { valido: true; datos: T } | { valido: false; error: string };

export type ResultadoValidacion = Resultado<DatosIncidenciaInput>;
export type ResultadoValidacionEdicion = Resultado<DatosEdicionInput>;

// 32 bytes en base64url = 43 caracteres (ver lib/token-edicion.ts)
const FORMATO_TOKEN = /^[A-Za-z0-9_-]{43}$/;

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

// Regla común a crear y editar: la descripción
function validarDescripcion(
  valor: unknown
): { valido: true; descripcion: string } | { valido: false; error: string } {
  if (typeof valor !== 'string') {
    return { valido: false, error: 'La descripción es obligatoria' };
  }
  const descripcion = valor.trim();
  if (descripcion.length === 0) {
    return { valido: false, error: 'La descripción no puede estar vacía' };
  }
  if (descripcion.length > MAX_CARACTERES_DESCRIPCION) {
    return {
      valido: false,
      error: `La descripción no puede superar ${MAX_CARACTERES_DESCRIPCION} caracteres`,
    };
  }
  return { valido: true, descripcion };
}

export function validarIncidencia(datos: unknown): ResultadoValidacion {
  if (!esObjeto(datos)) {
    return { valido: false, error: 'Los datos enviados no son válidos' };
  }

  const { descripcion, peligro, lat, lng } = datos;

  const descripcionValidada = validarDescripcion(descripcion);
  if (!descripcionValidada.valido) return descripcionValidada;

  if (!esNivelValido(peligro)) {
    return { valido: false, error: 'El nivel de peligro no es válido' };
  }

  if (!esNumeroEnRango(lat, -90, 90) || !esNumeroEnRango(lng, -180, 180)) {
    return { valido: false, error: 'La ubicación no es válida' };
  }

  return {
    valido: true,
    datos: { descripcion: descripcionValidada.descripcion, peligro, lat, lng },
  };
}

// Al editar solo cambian la descripción y el nivel; la ubicación no se toca
export function validarEdicion(datos: unknown): ResultadoValidacionEdicion {
  if (!esObjeto(datos)) {
    return { valido: false, error: 'Los datos enviados no son válidos' };
  }

  const { descripcion, peligro, tokenEdicion } = datos;

  const descripcionValidada = validarDescripcion(descripcion);
  if (!descripcionValidada.valido) return descripcionValidada;

  if (!esNivelValido(peligro)) {
    return { valido: false, error: 'El nivel de peligro no es válido' };
  }

  if (typeof tokenEdicion !== 'string' || !FORMATO_TOKEN.test(tokenEdicion)) {
    return { valido: false, error: 'El código de edición no es válido' };
  }

  return {
    valido: true,
    datos: { descripcion: descripcionValidada.descripcion, peligro, tokenEdicion },
  };
}