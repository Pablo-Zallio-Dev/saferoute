export const NIVELES_PELIGRO = ["alto", "medio", "bajo"] as const;
export const ESTADOS_INCIDENCIA = ["activa", "resuelta"] as const;

export type NivelPeligro = (typeof NIVELES_PELIGRO)[number];
export type EstadoIncidencia = (typeof ESTADOS_INCIDENCIA)[number];

export const ETIQUETAS_PELIGRO: Record<NivelPeligro, string> = {
  alto: "Peligro alto",
  medio: "Peligro medio",
  bajo: "Peligro bajo",
};

// Clases de Tailwind completas (Tailwind solo detecta las que aparecen escritas enteras)
export const COLORES_PELIGRO: Record<NivelPeligro, string> = {
  alto: "bg-red-600",
  medio: "bg-orange-500",
  bajo: "bg-yellow-400",
};

export const MAX_CARACTERES_DESCRIPCION = 200;

// Fila completa de la tabla: solo se usa en el servidor
export interface Incidencia {
  id: string;
  descripcion: string;
  peligro: NivelPeligro;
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
  descripcion: string;
  peligro: NivelPeligro;
  lat: number;
  lng: number;
}