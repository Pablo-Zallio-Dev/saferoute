const CLAVE = 'saferoute:codigos-edicion';

// id de la incidencia → código de edición
export type CodigosEdicion = Record<string, string>;

function esCodigos(valor: unknown): valor is CodigosEdicion {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    !Array.isArray(valor) &&
    Object.values(valor).every((v) => typeof v === 'string')
  );
}

export function leerCodigosEdicion(): CodigosEdicion {
  try {
    const texto = window.localStorage.getItem(CLAVE);
    if (!texto) return {};
    const datos: unknown = JSON.parse(texto);
    return esCodigos(datos) ? datos : {};
  } catch {
    return {};
  }
}

export function guardarCodigoEdicion(id: string, codigo: string): CodigosEdicion {
  const codigos = { ...leerCodigosEdicion(), [id]: codigo };
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(codigos));
  } catch {
    // Sin almacenamiento: la incidencia se crea igual, pero no podrá editarse después
  }
  return codigos;
}