# SafeRoute — Arquitectura

App web donde los senderistas registran y consultan incidencias en las rutas. Proyecto de portfolio. Primera versión **sin inicio de sesión**.

## Flujo del usuario

**Crear una incidencia**

1. Pulsa "Añadir incidencia".
2. Toca el mapa para marcar el punto.
3. Escribe la **descripción** de lo que ha encontrado (máximo 200 caracteres, obligatoria).
4. Elige el **nivel de peligro** con tres botones: Peligro alto, Peligro medio o Peligro bajo.
5. Envía y el marcador aparece en el mapa con el color de su nivel.

No hay tipo ni título: solo descripción y nivel de peligro.

**Editar una incidencia propia**

1. Toca el marcador de una incidencia que creaste desde este mismo dispositivo: el popup muestra el botón **Editar**.
2. El formulario se abre con los datos actuales. Se pueden cambiar la descripción y el nivel de peligro (la ubicación no).
3. Guarda y el marcador se actualiza al momento.

## Niveles de peligro

| Nivel | Valor guardado | Color |
| --- | --- | --- |
| Peligro alto | `alto` | rojo |
| Peligro medio | `medio` | naranja |
| Peligro bajo | `bajo` | amarillo |

- No se usa verde, para que ningún marcador transmita "aquí no pasa nada".
- Al tocar una incidencia, el popup muestra la palabra del nivel junto a la descripción, para que el color no sea lo único que informa.
- No hay criterios fijos de peligro: cada lector decide por la descripción si se atreve o no.

## Stack

- Next.js (App Router) + TypeScript estricto + Tailwind CSS
- Leaflet con react-leaflet y mapas de OpenStreetMap (sin clave de API)
- Supabase (Postgres) como base de datos
- Vercel para el despliegue

## Estructura de carpetas

```
app/
  page.tsx                                  # Usa el componente Principal
  api/incidencias/route.ts                  # GET (listar activas) y POST (crear)
  api/incidencias/[id]/route.ts             # PATCH (editar con código de edición)
  api/incidencias/[id]/resuelta/route.ts    # POST (marcar como resuelta)
components/
  Principal.tsx                             # Estado y flujo: navegando / eligiendo / formulario / editando
  Mapa.tsx                                  # Componente de cliente (Leaflet), recibe datos por props
  FormularioIncidencia.tsx                  # Crear y editar: descripción + nivel de peligro
  ListaIncidencias.tsx
lib/
  supabase-servidor.ts                      # Cliente de Supabase, SOLO para el servidor
  validacion.ts                             # Validación de los datos de entrada (crear y editar)
  huella.ts                                 # Cálculo de la huella (HMAC SHA-256)
  token-edicion.ts                          # Código de edición y su hash, SOLO servidor
  codigos-edicion.ts                        # Guarda los códigos en el navegador (localStorage), SOLO cliente
types/
  incidencia.ts                             # Tipos y constantes compartidos
docs/
  BITACORA.md                               # Diario de decisiones y problemas
  esquema.sql                               # Esquema de la base de datos (solo referencia)
```

## Modelo de datos

Tabla `incidencias`:

| Campo | Tipo | Notas |
| --- | --- | --- |
| id | uuid | clave primaria |
| descripcion | text | de 1 a 200 caracteres |
| peligro | text | `alto`, `medio` o `bajo` |
| lat | double precision | entre -90 y 90 |
| lng | double precision | entre -180 y 180 |
| creada_en | timestamptz | por defecto `now()` |
| estado | text | `activa` (por defecto) o `resuelta` |
| huella | text | HMAC-SHA256 de la IP con `HUELLA_SAL`; nunca la IP en claro |
| autor | uuid | opcional, vacío por ahora (reservado para el inicio de sesión) |
| token_edicion_hash | text | SHA-256 del código de edición; vacío en las incidencias antiguas; nunca sale del servidor |

Tabla `marcas_resuelta`:

| Campo | Tipo | Notas |
| --- | --- | --- |
| incidencia_id | uuid | referencia a `incidencias` |
| huella | text | huella del dispositivo que marca |
| creada_en | timestamptz | por defecto `now()` |

Clave primaria (`incidencia_id`, `huella`): un dispositivo solo puede marcar una vez cada incidencia.

## Reglas de negocio

- Una incidencia pasa a `resuelta` cuando recibe **2 marcas de huellas distintas**. Se oculta del mapa pero **no se borra**.
- Límite anti-spam por huella: **20 incidencias por hora y 50 por día**. Los valores van en constantes, para poder ajustarlos.
- Solo se guarda la ubicación de la incidencia, nunca la del usuario.
- **Edición:** solo puede editar quien tiene el código de edición, que el servidor entrega **una sola vez**, al crear la incidencia, y que el navegador guarda en su `localStorage`. Se pueden cambiar la descripción y el nivel de peligro, no la ubicación. No se pueden editar incidencias ya resueltas ni las antiguas (sin código). No hay borrado ni historial de cambios.

## API

| Método y ruta | Qué hace |
| --- | --- |
| `GET /api/incidencias` | Devuelve las incidencias con estado `activa` (solo columnas públicas) |
| `POST /api/incidencias` | Valida `{ descripcion, peligro, lat, lng }`, calcula la huella, crea la incidencia y devuelve las columnas públicas más `tokenEdicion` (solo esta vez) |
| `PATCH /api/incidencias/[id]` | Valida `{ descripcion, peligro, tokenEdicion }` y actualiza solo si el id, el estado `activa` y el hash del código coinciden, en una sola consulta. Cualquier rechazo (código incorrecto, id inexistente, incidencia resuelta o antigua) devuelve el mismo mensaje |
| `POST /api/incidencias/[id]/resuelta` | Añade una marca de resuelta y actualiza el estado si procede |

## Seguridad

- El navegador **nunca** habla directamente con Supabase. Toda lectura y escritura pasa por las rutas de API.
- RLS activado **sin ninguna política**: la clave pública no puede leer ni escribir. El servidor accede con la clave secreta, que se salta RLS.
- Variables de entorno, solo en el servidor y en `.env.local` (ignorado por Git): `SUPABASE_URL`, `SUPABASE_SECRET_KEY` y `HUELLA_SAL`. Nunca con prefijo `NEXT_PUBLIC_`.
- Toda entrada se valida en el servidor (nivel permitido, longitud de la descripción, rangos de coordenadas, formato del código de edición) y solo se usan los campos validados.
- La huella y el hash del código de edición se calculan en el servidor y nunca salen de él: las respuestas piden solo las columnas públicas (`IncidenciaPublica`).
- El código de edición solo aparece en la respuesta del `POST` que crea la incidencia (con `Cache-Control: no-store`) y nunca se escribe en los registros del servidor. En la base de datos solo se guarda su hash.

## Limitaciones conocidas (para el README)

- Sin registro, el límite anti-spam no detiene un abuso decidido, y varias personas pueden compartir IP.
- El código de edición vive en el navegador: si el usuario borra los datos del navegador o cambia de dispositivo, pierde la posibilidad de editar esa incidencia (la incidencia no se borra). Para editar desde cualquier dispositivo haría falta el inicio de sesión.
- La descripción es texto libre sin moderación.
- En zonas de montaña puede no haber cobertura.
- Supabase pausa los proyectos gratuitos tras una semana de poca actividad; se mitiga con una consulta programada diaria.

## Fases

1. Crear el proyecto Next.js y subirlo a GitHub. (hecha)
2. Mostrar un mapa. (hecha)
3. Crear las tablas en Supabase y mostrar incidencias en el mapa. (hecha)
4. Crear incidencias: ruta `POST` con validación y huella, y formulario. (hecha)
4b. Editar incidencias con código de edición guardado en el navegador. (hecha)
5. Marcar como resuelta y ocultar tras 2 marcas.
6. Límite anti-spam.
7. Despliegue en Vercel y README.

Segunda versión del proyecto: inicio de sesión (y con él, editar desde cualquier dispositivo), fotos, filtros, confirmaciones.
