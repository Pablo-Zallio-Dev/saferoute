import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase-servidor";
import type { IncidenciaPublica } from "@/types/incidencia";

export async function GET() {
  try {
    // Solo columnas públicas: nunca se envían huella ni autor.
    // Funciona con la clave secreta (en el servidor), que se salta RLS.
    const { data, error } = await supabase
      .from("incidencias")
      .select("id, tipo, descripcion, lat, lng, creada_en, estado")
      .eq("estado", "activa")
      .order("creada_en", { ascending: false });

    if (error) {
      console.error("Error al obtener incidencias:", error);
      return NextResponse.json(
        { error: "No se pudieron cargar las incidencias" },
        { status: 500 }
      );
    }

    return NextResponse.json(data as IncidenciaPublica[]);
  } catch (error) {
    console.error("Error inesperado en GET /api/incidencias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}