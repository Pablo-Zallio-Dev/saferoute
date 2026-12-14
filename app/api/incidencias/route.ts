import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase-servidor";
import { obtenerIp, calcularHuella } from "@/lib/huella";
import { validarIncidencia } from "@/lib/validacion";
import { crearTokenEdicion } from "@/lib/token-edicion";
import type { IncidenciaCreada, IncidenciaPublica } from "@/types/incidencia";

export async function GET() {
  try {
    // Solo columnas públicas: nunca se envían huella, autor ni código de edición.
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
    // 3) La huella se calcula en el servidor; la IP nunca se guarda.
    //    El código de edición se entrega una sola vez; en la base solo va su hash.
    const huella = calcularHuella(obtenerIp(request));
    const { token, hash } = crearTokenEdicion();

    // 4) Insertar solo los campos validados + huella + hash del código
    const { data, error } = await supabase
      .from("incidencias")
      .insert({ descripcion, peligro, lat, lng, huella, token_edicion_hash: hash })
      .select("id, descripcion, peligro, lat, lng, creada_en, estado")
      .single();

    if (error) {
      console.error("Error al insertar incidencia:", error);
      return NextResponse.json(
        { error: "No se pudo guardar la incidencia" },
        { status: 500 }
      );
    }

    // 5) Devolver las columnas públicas + el código de edición (solo esta vez)
    const creada: IncidenciaCreada = {
      ...(data as IncidenciaPublica),
      tokenEdicion: token,
    };
    return NextResponse.json(creada, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error inesperado en POST /api/incidencias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}