import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase-servidor";
import { calcularHuella, obtenerIp } from "@/lib/huella";
import { UMBRAL_MARCAS_RESUELTA } from "@/types/incidencia";
import type { Incidencia, RespuestaMarcaResuelta } from "@/types/incidencia";

const FORMATO_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NO_ENCONTRADA = {
  error: "La incidencia no existe o ya está resuelta",
};

// Códigos de error de Postgres
const VIOLACION_CLAVE_UNICA = "23505";
const VIOLACION_CLAVE_FORANEA = "23503";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!FORMATO_UUID.test(id)) {
    return NextResponse.json(NO_ENCONTRADA, { status: 404 });
  }

  try {
    // 1) La incidencia tiene que existir y estar activa
    const { data: incidencia, error: errorIncidencia } = await supabase
      .from("incidencias")
      .select("id, peligro")
      .eq("id", id)
      .eq("estado", "activa")
      .maybeSingle();

    if (errorIncidencia) {
      console.error("Error al buscar la incidencia:", errorIncidencia);
      return NextResponse.json(
        { error: "No se pudo registrar el aviso" },
        { status: 500 }
      );
    }
    if (!incidencia) {
      return NextResponse.json(NO_ENCONTRADA, { status: 404 });
    }
    const { peligro } = incidencia as Pick<Incidencia, "id" | "peligro">;

    // 2) Registrar la marca de este dispositivo. Se inserta ANTES de contar,
    //    para que dos avisos simultáneos no se pisen.
    const huella = calcularHuella(obtenerIp(request));
    const { error: errorMarca } = await supabase
      .from("marcas_resuelta")
      .insert({ incidencia_id: id, huella });

    if (errorMarca) {
      if (errorMarca.code === VIOLACION_CLAVE_UNICA) {
        return NextResponse.json(
          { error: "Ya has avisado de esto" },
          { status: 409 }
        );
      }
      if (errorMarca.code === VIOLACION_CLAVE_FORANEA) {
        return NextResponse.json(NO_ENCONTRADA, { status: 404 });
      }
      console.error("Error al registrar la marca:", errorMarca);
      return NextResponse.json(
        { error: "No se pudo registrar el aviso" },
        { status: 500 }
      );
    }

    // 3) Contar las marcas (head: true no devuelve filas, solo el total)
    const { count, error: errorConteo } = await supabase
      .from("marcas_resuelta")
      .select("huella", { count: "exact", head: true })
      .eq("incidencia_id", id);

    if (errorConteo || count === null) {
      console.error("Error al contar las marcas:", errorConteo);
      return NextResponse.json(
        { error: "No se pudo registrar el aviso" },
        { status: 500 }
      );
    }

    // 4) Si se alcanza el umbral de su nivel de peligro, pasa a resuelta
    let estado: RespuestaMarcaResuelta["estado"] = "activa";
    if (count >= UMBRAL_MARCAS_RESUELTA[peligro]) {
      const { error: errorEstado } = await supabase
        .from("incidencias")
        .update({ estado: "resuelta" })
        .eq("id", id)
        .eq("estado", "activa");

      if (errorEstado) {
        console.error("Error al marcar como resuelta:", errorEstado);
        return NextResponse.json(
          { error: "No se pudo registrar el aviso" },
          { status: 500 }
        );
      }
      estado = "resuelta";
    }

    const respuesta: RespuestaMarcaResuelta = { estado };
    return NextResponse.json(respuesta);
  } catch (error) {
    console.error("Error inesperado en POST /api/incidencias/[id]/resuelta:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}