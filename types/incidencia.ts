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

// Marcas de "ya no está aquí" necesarias (de dispositivos distintos) para ocultar
// una incidencia. Las de peligro alto exigen más para que sea más difícil ocultarlas.
export const UMBRAL_MARCAS_RESUELTA: Record<NivelPeligro, number> = {
  alto: 3,
  medio: 2,
  bajo: 2,
};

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
  token_edicion_hash: string | null; // las incidencias antiguas no tienen
}

// Lo que se envía al navegador: sin huella, autor ni código de edición
export type IncidenciaPublica = Omit<
  Incidencia,
  "huella" | "autor" | "token_edicion_hash"
>;

// Respuesta del POST al crear: la incidencia pública + el código de edición,
// que se entrega una sola vez (en la base de datos solo se guarda su hash)
export type IncidenciaCreada = IncidenciaPublica & { tokenEdicion: string };

// Lo que envía el navegador al crear: la huella la calcula el servidor
export interface DatosIncidenciaInput {
  descripcion: string;
  peligro: NivelPeligro;
  lat: number;
  lng: number;
}

// Lo que envía el navegador al editar: no se puede cambiar la ubicación
export interface DatosEdicionInput {
  descripcion: string;
  peligro: NivelPeligro;
  tokenEdicion: string;
}

// Respuesta de la ruta que registra una marca de "resuelta"
export interface RespuestaMarcaResuelta {
  estado: EstadoIncidencia;
}