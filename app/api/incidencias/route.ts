import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase-servidor";
import type { IncidenciaPublica } from "@/types/incidencia";
import { obtenerIp, calcularHuella } from "@/lib/huella";
import { validarIncidencia } from "@/lib/validacion";

export async function GET() {
  try {
    // Solo columnas públicas: nunca se envían huella ni autor.
    // Funciona con la clave secreta (en el servidor), que se salta RLS.
    const { data, error } = await supabase
      .from("incidencias")
      .select("id, descripcion, peligro, lat, lng, creada_en, estado")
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

export async function POST(request: Request) {
  // 1) Leer el JSON: si no es válido, 400
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es un JSON válido" },
      { status: 400 }
    );
  }

  // 2) Validar antes de tocar la base de datos
  const resultado = validarIncidencia(cuerpo);
  if (!resultado.valido) {
    return NextResponse.json({ error: resultado.error }, { status: 400 });
  }
  const { descripcion, peligro, lat, lng } = resultado.datos;

  try {
    // 3) La huella se calcula en el servidor; la IP nunca se guarda
    const huella = calcularHuella(obtenerIp(request));

    // 4) Insertar solo los campos validados + la huella
    const { data, error } = await supabase
      .from("incidencias")
      .insert({ descripcion, peligro, lat, lng, huella })
      .select("id, descripcion, peligro, lat, lng, creada_en, estado")
      .single();

    if (error) {
      console.error("Error al insertar incidencia:", error);
      return NextResponse.json(
        { error: "No se pudo guardar la incidencia" },
        { status: 500 }
      );
    }

    // 5) Devolver solo columnas públicas
    return NextResponse.json(data as IncidenciaPublica, { status: 201 });
  } catch (error) {
    console.error("Error inesperado en POST /api/incidencias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}