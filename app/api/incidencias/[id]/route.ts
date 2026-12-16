import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase-servidor";
import { hashTokenEdicion } from "@/lib/token-edicion";
import { validarEdicion } from "@/lib/validacion";
import type { IncidenciaPublica } from "@/types/incidencia";

const FORMATO_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Mismo mensaje para cualquier motivo de rechazo, para no dar pistas
const NO_EDITABLE = { error: "No se puede editar esta incidencia" };

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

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
  const resultado = validarEdicion(cuerpo);
  if (!resultado.valido) {
    return NextResponse.json({ error: resultado.error }, { status: 400 });
  }
  const { descripcion, peligro, tokenEdicion } = resultado.datos;

  if (!FORMATO_UUID.test(id)) {
    return NextResponse.json(NO_EDITABLE, { status: 403 });
  }

  try {
    // 3) Una sola consulta: actualiza solo si el id, el estado y el hash coinciden
    const { data, error } = await supabase
      .from("incidencias")
      .update({ descripcion, peligro })
      .eq("id", id)
      .eq("estado", "activa")
      .eq("token_edicion_hash", hashTokenEdicion(tokenEdicion))
      .select("id, descripcion, peligro, lat, lng, creada_en, estado")
      .maybeSingle();

    if (error) {
      console.error("Error al editar incidencia:", error);
      return NextResponse.json(
        { error: "No se pudo guardar el cambio" },
        { status: 500 }
      );
    }

    // 4) Si no se actualizó ninguna fila, no era editable con ese código
    if (!data) {
      return NextResponse.json(NO_EDITABLE, { status: 403 });
    }

    return NextResponse.json(data as IncidenciaPublica);
  } catch (error) {
    console.error("Error inesperado en PATCH /api/incidencias/[id]:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}