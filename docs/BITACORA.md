## Fase 2 — Mapa con Leaflet ([02/12/2026])

**Qué hice:** mostrar un mapa de Valencia a pantalla completa con OpenStreetMap, usando Next.js (App Router), TypeScript y react-leaflet 5. Archivos: `components/Mapa.tsx`, `components/MapaCliente.tsx` y `app/page.tsx`.

**Decisiones**
- **Leaflet solo en el cliente.** Leaflet usa `window`, que no existe cuando Next.js renderiza en el servidor, así que `Mapa` se carga con importación dinámica y sin SSR.
- **Esa importación vive en `MapaCliente.tsx`**, un componente de cliente, y no en `page.tsx`: Next.js no permite `ssr: false` dentro de un componente de servidor.
- **react-leaflet en lugar de Leaflet "a mano".** Menos código y más fácil añadir marcadores en la fase 3.
- **react-leaflet 5**, porque es la versión compatible con React 19.

**Problemas y cómo los resolví**
1. **El agente se adelantó.** Propuso crear `.env.local` y pedirme una clave de Supabase, algo de la fase 3. Lo rechacé y le recordé el alcance. Aprendizaje: con un modelo local pequeño hay que decir también lo que NO debe hacer.
2. **Coordenadas inventadas.** Puso 43.7696, -0.5726, que está en el suroeste de Francia. Las corregí a 39.4699, -0.3763 (Valencia). Aprendizaje: la IA puede dar un dato falso con total seguridad, así que hay que comprobarlo.
3. **Primera versión de `Mapa.tsx` rechazada.** Usaba `L.map` directamente en vez de react-leaflet, que es lo que dice `ARQUITECTURA.md`, y dejaba una variable y un import sin usar. Le pedí rehacerlo con `MapContainer` y `TileLayer`.
4. **Error de tipos en `center`.** Corregi el tipado con `LatLngTuple` para no tener errores de tipo.

**Qué aprendí:** revisar cada propuesta antes de aceptarla me ahorró errores que habrían aparecido más tarde. Dividir el trabajo en tareas pequeñas y con límites claros funciona mejor con este modelo.

## Fase 3 — Datos con Supabase ([fecha])

**Qué hice:** crear la base de datos en Supabase, una API (`GET /api/incidencias`) que lee las incidencias activas, y mostrarlas como marcadores en el mapa. Archivos: `types/incidencia.ts`, `lib/supabase-servidor.ts`, `app/api/incidencias/route.ts` y `components/Mapa.tsx`.

**Decisiones**
- **Todo el acceso a datos pasa por el servidor.** El navegador nunca habla con Supabase: solo llama a mi API, y la API usa la clave secreta, que vive en `.env.local` (sin prefijo `NEXT_PUBLIC_`, y ignorado por Git).
- **RLS activado sin ninguna política.** Como solo el servidor accede, con la clave secreta (que se salta RLS), no hace falta ninguna política pública. Así, aunque alguien consiguiera la clave pública, no podría leer ni escribir nada.
- **Clave secreta en lugar de `service_role`.** Supabase está retirando las claves antiguas, así que usé el sistema nuevo.
- **Reglas de validación dentro de la base de datos.** Los tipos permitidos, la longitud de la descripción y los rangos de coordenadas se comprueban con restricciones en las tablas, no solo en el código.
- **Solo se envían las columnas públicas.** La API pide `id, tipo, descripcion, lat, lng, creada_en, estado`, y nunca la `huella`, que identifica al dispositivo.
- **Marcadores con `L.divIcon`** (un círculo de color con Tailwind), en lugar de los iconos por defecto de Leaflet, que dependen de imágenes externas y suelen romperse con el empaquetador de Next.js.

**Problemas y cómo los resolví**
1. **Una restricción de la base de datos rechazó mi fila de prueba.** Escribí `Obstaculos` y la tabla solo acepta `obstaculo`. Fue una buena señal: la validación funciona incluso si falla otra capa.
2. **Error `PGRST125` en la API.** Supabase respondía "Invalid path specified in request URL". La terminal de `pnpm dev` mostraba el error real, mientras que el navegador solo enseña un mensaje genérico a propósito. La causa era la URL de `SUPABASE_URL` en `.env.local`. Aprendizaje: los errores reales se leen en el servidor, no en el navegador.
3. **Revisé el código que propuso el agente y encontré varios fallos:** tipos incorrectos (`Date` para una fecha que llega como texto, `autor` como opcional cuando la base de datos devuelve `null`), un comentario que decía que RLS permitía la lectura pública (no era cierto), y la `huella` incluida en el tipo de entrada, cuando debe calcularla el servidor.
4. **El agente dejó `Mapa.tsx` cortado, dos veces.** Además, en el primer intento puso un `return () => {}` antes del `fetch`, así que la petición nunca se ejecutaba. Le había pedido demasiadas cosas en un solo archivo. Decidí escribir ese archivo yo y reservar el agente para tareas más pequeñas. Aprendizaje: saber cuándo dejar de usar el agente.

**Flujo de ramas.** A partir de esta fase trabajo con `main` (estable), `develop` (integración) y una rama por fase. Al fusionar la fase 2 en GitHub y también en local, `git push` fue rechazado por tener dos commits de merge distintos. Lo resolví con `git pull`, tras comprobar con `git log` que no había nada propio sin subir. Aprendizaje: fusionar en un único sitio.

**Qué aprendí:** revisar cada propuesta, línea por línea, me permitió encontrar errores que habrían llegado a producción, como exponer la huella o una clave mal nombrada. En seguridad, un fallo de la IA no avisa: hay que comprobarlo.