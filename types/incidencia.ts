export const TIPOS_INCIDENCIA = ["cartel_roto", "obstaculo", "otro"] as const;
export const ESTADOS_INCIDENCIA = ["activa", "resuelta"] as const;

export type TipoIncidencia = (typeof TIPOS_INCIDENCIA)[number];
export type EstadoIncidencia = (typeof ESTADOS_INCIDENCIA)[number];

// Fila completa de la tabla: solo se usa en el servidor
export interface Incidencia {
  id: string;
  tipo: TipoIncidencia;
  descripcion: string;
  lat: number;
  lng: number;
  creada_en: string; // texto ISO, no Date
  estado: EstadoIncidencia;
  huella: string;
  autor: string | null;
}

// Lo que se envía al navegador: sin huella ni autor
export type IncidenciaPublica = Omit<Incidencia, "huella" | "autor">;

// Lo que envía el navegador al crear: la huella la calcula el servidor
export interface DatosIncidenciaInput {
  tipo: TipoIncidencia;
  descripcion: string;
  lat: number;
  lng: number;
}