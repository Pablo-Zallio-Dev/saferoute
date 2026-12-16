## Fase 2 — Mapa con Leaflet (02/12/2026)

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

## Fase 3 — Datos con Supabase (03/12/2026)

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

## Fase 4 — Crear incidencias (14/12/2026)

**Qué hice:** permitir que un senderista registre una incidencia: tocar el mapa para marcar el punto, describir lo que ha encontrado, elegir un nivel de peligro y enviarla. Incluye la ruta `POST /api/incidencias` (con validación en el servidor y huella), `components/FormularioIncidencia.tsx` y `components/Principal.tsx`, que mantiene el estado y el flujo. `Mapa.tsx` pasó a recibir los datos por props.

**Decisiones**
- **Rediseñé el formulario a mitad de fase.** Empecé con tres tipos de incidencia (cartel roto, obstáculo, otro). Luego pensé en que el usuario escribiera el tipo con sus palabras, y lo descarté: con texto libre se pierden los colores y cualquier filtro. Acabé con **descripción libre y un nivel de peligro** (alto, medio o bajo) con tres botones, y sin tipo. Cada nivel tiene su color (rojo, naranja, amarillo) y la palabra aparece también en el popup, para que el color no sea lo único que informa. Elegí esa solución porque a quien consulta le importa más cuánta gravedad tiene lo que va a encontrar que su categoría, y porque es más rápido de rellenar. Los niveles no tienen criterios fijos: cada lector decide por la descripción si se atreve.
- **Descripción de 200 caracteres** (antes 280), para que se escriba rápido en ruta y el popup quede compacto.
- **Huella con HMAC-SHA256.** La huella es un código derivado de la IP y de una clave secreta del servidor (`HUELLA_SAL`). Permite contar cuántas incidencias envía un mismo origen sin guardar la IP, ni identificar a nadie. La calcula siempre el servidor, nunca el navegador, y nunca se devuelve en las respuestas.
- **Límite anti-spam: 20 por hora y 50 por día.** Había puesto 5 por hora, pero un senderista puede encontrar varias incidencias en una misma ruta y registrarlas todas al recuperar cobertura. Lo subí tras pensar en un caso real. (El límite se implementa en la fase 6.)
- **El servidor solo usa los campos validados**, nunca el cuerpo original de la petición, para que nadie pueda colar campos como `estado`.
- **Sin librería de estado.** `Principal` guarda en `useState` la lista, el modo (navegando, eligiendo, formulario) y el punto elegido, y se los pasa al mapa y al formulario por props.
- **Una sola fuente para las constantes.** Los niveles, etiquetas, colores y el límite de la descripción viven en `types/incidencia.ts`. Antes estaban repetidos en varios archivos.

**Problemas y cómo los resolví**
1. **La IA guardó la IP en claro.** El agente propuso `const huella = ip` en lugar de llamar a la función que calcula el hash, e incluso lo justificaba en un comentario. Lo vi al revisar el código antes de guardarlo. Aprendizaje: una instrucción de seguridad explícita no garantiza que el agente la cumpla, así que hay que leer cada línea relacionada con datos personales.
2. **Más errores del agente en la ruta y en `huella.ts`:** usaba `exito` cuando la función devolvía `valido`, un JSON inválido daba 500 en lugar de 400, la sal de la huella no se leía nunca por un error de escritura en el nombre de la variable, e importaba un tipo que no existe en `next/server`.
3. **En el formulario y en `Principal`** hubo imports que faltaban, errores mostrados con `alert()`, texto blanco sobre el amarillo, `<Mapa />` sin las props que necesita, y un manejador de clic que pasaba al modo equivocado y habría impedido llegar al formulario. Los corregí y usé `tsc --noEmit` como comprobación.
4. **Pensé que se podía ejecutar el script de creación de tablas para cambiar la base de datos.** Supabase respondió que la tabla ya existía. Aprendizaje: `create table` crea desde cero y `alter table` modifica lo existente. Además, Supabase pide confirmación al quitar columnas.
5. **El formulario tapaba el punto que acababa de tocar.** El panel inferior ocupa parte del mapa. Añadí un pequeño componente que desplaza el mapa para que el punto quede en la parte alta si se ha tocado en la mitad inferior.
6. **Dejé de usar el agente para algunos archivos.** Para `validacion.ts`, el mapa y `Principal`, revisar y corregir las propuestas llevaba más tiempo que escribirlos yo con una buena especificación.

**Pruebas:** probé el `POST` con `curl` en seis casos (uno correcto y cinco con datos inválidos: nivel inventado, descripción vacía, latitud fuera de rango, formato antiguo y descripción de 201 caracteres) y comprobé que los inválidos no crean filas.

**Pendiente:** el límite anti-spam (fase 6). Hasta entonces no despliego: sin límite, cualquiera podría llenar la base de datos.

**Qué aprendí:** definir bien el flujo antes de programar ahorra trabajo, y cambiarlo a tiempo costó mucho menos que cambiarlo después. Y que la revisión del código generado por IA no es opcional en las partes de seguridad.

## Fase 4b — Editar incidencias (15/12/2026)

**Qué hice:** permitir que quien crea una incidencia pueda corregirla después (descripción y nivel de peligro, no la ubicación) sin que exista inicio de sesión. Incluye la ruta `PATCH /api/incidencias/[id]`, un código de edición que genera el servidor, un pequeño módulo que guarda esos códigos en el navegador, y el formulario reutilizado para crear y editar.

**El problema de diseño:** sin cuentas, la app no sabe quién es cada persona. Si cualquiera pudiera editar cualquier incidencia, se podría cambiar un "Peligro alto" por uno "bajo" en la de otro, y eso es peor que no tener edición. La huella (el hash de la IP) tampoco sirve para identificar a quien edita: dos personas en la misma wifi comparten IP, y una misma persona cambia de IP al pasar de wifi a datos.

**Decisiones**
- **Código de edición como "resguardo".** Al crear una incidencia, el servidor genera un código aleatorio de 256 bits y lo devuelve **una sola vez**. El navegador lo guarda en `localStorage`. Para editar, lo envía; si coincide, se permite el cambio. En la base de datos solo se guarda su hash.
- **SHA-256 sin clave para el código, pero HMAC con sal para la huella.** La huella parte de una IP, que tiene pocas combinaciones y se podría adivinar probando todas, así que necesita una clave secreta. El código de edición son 32 bytes aleatorios, imposibles de adivinar, y con una función hash simple basta.
- **Una sola consulta para comprobar y actualizar.** La ruta hace "actualiza esta fila si el id, el estado `activa` y el hash coinciden". Cualquier rechazo (código incorrecto, id inexistente, incidencia resuelta o antigua sin código) devuelve el mismo mensaje, para que nadie pueda saber cuál de esas cosas falla.
- **El código viaja con `Cache-Control: no-store`** y no se escribe en ningún registro.
- **Validación compartida.** Las reglas de la descripción y del nivel se sacaron a funciones comunes que usan tanto crear como editar, para que no haya dos copias que se desincronicen.
- **Lectura segura de `localStorage`.** Solo en el navegador, dentro de la respuesta del `fetch`, y se ignora el contenido si no tiene la forma esperada.
- **Sin borrado ni historial de cambios**, para mantener la primera versión simple.

**Limitación aceptada:** el código vive en el navegador. Si el usuario borra los datos o cambia de móvil, pierde la posibilidad de editar esa incidencia. La incidencia no se borra: sigue en el mapa y puede marcarse como resuelta. Editar desde cualquier dispositivo requeriría cuentas de usuario, que quedan para la segunda versión.

**Problemas y cómo los resolví**
1. **Dudé de si perder el código "borraba" la incidencia.** No: la incidencia vive en la base de datos y el código es solo la llave para editarla. Distinguirlo me ayudó a aceptar la limitación con criterio.
2. **Ejecuté otra vez un script de SQL que ya había ejecutado** al añadir la columna nueva, y falló porque la columna `peligro` ya existía. Aprendizaje: los cambios de esquema se ejecutan una vez y en consultas separadas; y lo que se repite debe ser idempotente (`if not exists`).
3. **Al probar con `curl`, el servidor no estaba arrancado.** El error "Could not connect to server" no era del código: faltaba tener `pnpm dev` en una terminal y los `curl` en otra.
4. **El proyecto de Supabase estaba pausado** tras más de una semana sin actividad, y la API devolvía 500. Esa fue la señal de que el despliegue necesitará una tarea programada que consulte la base de datos cada día.
5. **Cambié las props del formulario** (de `onEnviada` a `onGuardada`) y `tsc` marcó el error en `Principal.tsx`, como esperaba. Usé el compilador como lista de cosas por arreglar.

**Pruebas:** probé el `PATCH` con `curl` en cinco casos (código correcto: 200; código incorrecto: 403; código con formato inválido: 400; id inexistente: 403; incidencia antigua sin código: 403), comprobé que no se modifica ninguna fila en los rechazos, y que ninguna respuesta de la API incluye el código ni su hash. En el navegador: crear, ver el botón **Editar** solo en mi incidencia, editar, recargar, y comprobar en ventana de incógnito que sin el código no aparece el botón.

**Pendiente:** el límite anti-spam (fase 6) y los detalles de uso en móvil (el teclado al escribir y la barra del navegador).

**Qué aprendí:** que en una app sin cuentas la identidad hay que diseñarla, y que la decisión importante no era el código, sino qué pasa cuando se pierde. Y que hacer una sola comprobación en la propia consulta evita dar pistas a quien intente atacar.

## Fase 5 — Marcar una incidencia como resuelta ([fecha])

**Qué hice:** un botón "Ya no está aquí" en el popup de cada incidencia. Cuando varios dispositivos distintos lo pulsan, la incidencia pasa a `resuelta` y se oculta del mapa sin borrarse. Incluye la ruta `POST /api/incidencias/[id]/resuelta`, el umbral por nivel de peligro en `types/incidencia.ts`, y en el cliente el botón, un aviso temporal y la actualización inmediata del mapa.

**Decisiones**
- **Más marcas para lo más grave: 2 para peligro bajo y medio, 3 para alto.** El peor fallo posible es que una incidencia de peligro alto desaparezca por error o por mala intención, porque alguien podría salir sin saber que sigue ahí. Sin cuentas no se puede evitar del todo, pero subir el umbral de las graves aumenta el esfuerzo necesario para ocultarlas. Los valores viven en una constante tipada (`UMBRAL_MARCAS_RESUELTA`), ajustable en un solo sitio.
- **Una marca por dispositivo, garantizada por la base de datos.** La clave primaria (`incidencia_id`, `huella`) hace que repetir el aviso falle con un error que el servidor traduce en "Ya has avisado de esto". No hay que comprobarlo a mano.
- **Insertar la marca antes de contar.** Así, si dos personas pulsan a la vez, la segunda siempre ve las dos marcas y el umbral se detecta. La actualización de estado es idempotente: si dos peticiones la hacen a la vez, el resultado es el mismo.
- **Ocultar, no borrar.** La incidencia resuelta queda en la base de datos con su estado. Reabrirla no existe: si seguía ahí, se crea otra.
- **El mismo 404 para tres casos** (incidencia inexistente, ya resuelta o con identificador mal formado), para no dar pistas.
- **No se enseña cuántas marcas lleva una incidencia.** Un contador invitaría a manipular ("solo falta una") y no aporta nada a quien consulta.
- **Aviso temporal en pantalla** en lugar de ventanas emergentes, y si el servidor responde 404 (el mapa tenía una copia desactualizada), el marcador se quita al momento.

**Problemas y cómo los resolví**
1. **Pegué el marcador `ID_MEDIO` literalmente en el `curl`** en lugar de sustituirlo por un identificador real. La ruta respondió 404 "La incidencia no existe", que es lo correcto: el identificador no tenía formato válido. Fue una comprobación gratuita de que el 404 funciona.
2. **Todas mis pruebas locales comparten la misma huella**, porque en local no llega cabecera de IP. Para simular otros dispositivos usé `-H "x-forwarded-for: ..."` con IP inventadas. Aprendizaje: la lógica de umbrales se puede probar sin desplegar, pero conviene recordar que la IP se puede falsear desde un cliente de pruebas, así que la huella frena el spam casual y no un ataque decidido.

**Pruebas:** con `curl`, comprobé que una incidencia de peligro medio pasa a resuelta con 2 marcas de huellas distintas y la de peligro alto con 3; que repetir una marca da 409; que una incidencia ya resuelta o con un identificador mal formado da 404; y que en la tabla `marcas_resuelta` solo quedan las marcas aceptadas. En el navegador: el aviso según el caso, la desaparición inmediata del marcador al alcanzar el umbral, y el caso de la copia desactualizada.

**Pendiente:** el límite anti-spam (fase 6), que tiene que cubrir **también** las marcas de resuelta: si solo limitara la creación, alguien podría ocultar muchas incidencias desde distintas IP. Hasta entonces, no se despliega.

**Qué aprendí:** que en una app sin cuentas cada decisión de moderación es un compromiso, y que lo más útil es pensar qué fallo es peor (aquí, ocultar un peligro real) y poner el esfuerzo donde más importa.