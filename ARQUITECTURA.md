# SafeRoute — Arquitectura

App web donde los senderistas registran y consultan incidencias en las rutas (carteles rotos, obstáculos, otros). Proyecto de portfolio. Primera versión **sin inicio de sesión**.

## Stack

- Next.js (App Router) + TypeScript estricto + Tailwind CSS
- Leaflet con react-leaflet y mapas de OpenStreetMap (sin clave de API)
- Supabase (Postgres) como base de datos
- Vercel para el despliegue

## Estructura de carpetas

```
app/
  page.tsx                          # Mapa + lista de incidencias
  api/incidencias/route.ts          # GET (listar activas) y POST (crear)
  api/incidencias/[id]/resuelta/route.ts   # POST (marcar como resuelta)
components/
  Mapa.tsx                          # Componente de cliente (Leaflet)
  FormularioIncidencia.tsx
  ListaIncidencias.tsx
lib/
  supabase-servidor.ts              # Cliente de Supabase, SOLO para el servidor
  validacion.ts                     # Validación de los datos de entrada
types/
  incidencia.ts                     # Tipos y constantes compartidos
docs/
  BITACORA.md                       # Diario de decisiones y problemas
```

## Modelo de datos

Tabla `incidencias`:

| Campo | Tipo | Notas |
| --- | --- | --- |
| id | uuid | clave primaria |
| tipo | text | `cartel_roto`, `obstaculo` u `otro` |
| descripcion | text | máximo 280 caracteres |
| lat | double precision | entre -90 y 90 |
| lng | double precision | entre -180 y 180 |
| creada_en | timestamptz | por defecto `now()` |
| estado | text | `activa` (por defecto) o `resuelta` |
| huella | text | hash del dispositivo/IP, para limitar el spam; nunca la IP en claro |
| autor | uuid | opcional, vacío por ahora (reservado para el inicio de sesión) |

Tabla `marcas_resuelta`:

| Campo | Tipo | Notas |
| --- | --- | --- |
| incidencia_id | uuid | referencia a `incidencias` |
| huella | text | hash del dispositivo/IP |
| creada_en | timestamptz | por defecto `now()` |

Restricción única sobre (`incidencia_id`, `huella`): un dispositivo solo puede marcar una vez cada incidencia.

## Reglas de negocio

- Una incidencia pasa a `resuelta` cuando recibe **2 marcas de huellas distintas**. Se oculta del mapa pero **no se borra** de la base de datos.
- Límite anti-spam: máximo **5 incidencias por huella en una hora** (valor ajustable en una constante).
- Solo se guarda la ubicación de la incidencia, nunca la del usuario.

## API

| Método y ruta | Qué hace |
| --- | --- |
| `GET /api/incidencias` | Devuelve las incidencias con estado `activa` |
| `POST /api/incidencias` | Valida y crea una incidencia (aplica el límite anti-spam) |
| `POST /api/incidencias/[id]/resuelta` | Añade una marca de resuelta y actualiza el estado si procede |

## Seguridad

- El navegador **nunca** escribe directamente en Supabase. Toda escritura pasa por las rutas de API.
- Las reglas de seguridad de Supabase (RLS) permiten solo lectura pública de incidencias activas.
- La clave `SUPABASE_SERVICE_ROLE_KEY` vive en variables de entorno del servidor. Jamás con prefijo `NEXT_PUBLIC_` y jamás en el repositorio (`.env.local` está en `.gitignore`).
- Toda entrada se valida en el servidor (tipo permitido, longitud, rangos de coordenadas).

## Limitaciones conocidas (para el README)

- Sin registro, el límite anti-spam no detiene un abuso decidido.
- En zonas de montaña puede no haber cobertura.
- Supabase pausa los proyectos gratuitos tras una semana de poca actividad; se mitiga con una consulta programada diaria.

## Fases

1. Crear el proyecto Next.js y subirlo a GitHub.
2. Mostrar un mapa vacío.
3. Crear las tablas en Supabase y leer incidencias.
4. Formulario para añadir una incidencia (con la ruta de API y la validación).
5. Marcar como resuelta y ocultar tras 2 marcas.
6. Límite anti-spam.
7. Despliegue en Vercel y README.

Segunda fase del proyecto: inicio de sesión, fotos, filtros, confirmaciones.
