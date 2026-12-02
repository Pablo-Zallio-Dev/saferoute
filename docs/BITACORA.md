## Fase 2 — Mapa con Leaflet ([fecha])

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