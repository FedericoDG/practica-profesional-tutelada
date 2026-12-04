# MOFI · Sitio de presentación (planos)

Deck estático en Astro que presenta la app Mofi (Mercado de Oficios) ante la cátedra de Práctica Profesional Tutelada (TUDS, ULP), con estética de planos de construcción en tema claro y navegación tipo presentación.

## Specs

S1 — **Stack y entrega.** "Necesito un sitio web en Astro, 100% estático". Build estático (`astro build` → `dist/`) servible desde cualquier hosting de archivos; sin islas ni runtime de framework en el cliente; sin peticiones a dominios externos (fuentes self-hosted).

S2 — **Estética de plano.** "con estilos como si se tratase de planos de contrucción, tema claro": hoja tipo plano (papel claro), retícula menor/mayor, líneas de cota con flechas, burbujas de eje, hachurado, cajetín (title block) por lámina, rotulación monoespaciada en mayúsculas y acento de lápiz. Contraste AA, `:focus-visible` visible, `prefers-reduced-motion` respetado.

S3 — **Formato presentación.** "Que el sitio sea como una presentacion de powert point": láminas a pantalla completa, navegación con teclado (`←`/`→`/`↑`/`↓`/`PageUp`/`PageDown`/`Espacio`/`Home`/`End`), contador "LÁMINA N / TOTAL", barra de progreso, índice clickeable, deep link `#/N`, y hoja de estilos de impresión para exportar a PDF (una lámina por página).

S4 — **Tema.** "El tema: \"Mofi\", aplicación para conseguir profesionales que resuelban problemas del hogar."

S5 — **Fuente de verdad.** "Haz una primera version, para eso investiga los repositorios." Todo dato del deck proviene de `/home/federico/Escritorio/servicios-web/` y `/home/federico/Escritorio/servicios-mobile/`. Lo inferido se marca como inferencia o se omite; no se inventan métricas.

S6 — **Contexto académico.** "Es una app real, cliente real, desarrollada en el marco de la materia Práctica Profesional Tutelada, de la carrera Tecnicatura Universitaria en Desarrollo de Software de la Universidad de la Punta."

S7 — **Decisiones técnicas.** "Quiero que hable de las descicione técnicas que tomamos": cada decisión se presenta con la alternativa descartada y el motivo. Cobertura: stack, capas de la API, datos/PostGIS, modelo que sobrevive al borrado, identidad y verificación, tiempo real y media, capa móvil, infraestructura y entrega.

S8 — **Decisiones de producto.** "y de las desciciones de producto puesto que muchas features de la app son idea mia y de mi compañero": flujo del oficio, visita con código, reseña firme, confianza y moderación, suscripción base + extras, cobro fuera de la app, comercios en el mapa, operación nocturna y privacidad; marcadas como decisión propia del equipo.

S10 — **Haversine y PostGIS.** Una diapositiva dedicada al primer intento de resolver la cercanía con la fórmula del semiverseno: imagen que la represente (esfera + fórmula), por qué se descartó y qué ventajas aportó PostGIS en su lugar. Debe quedar antes de la diapositiva de modelo de datos.

S12 — **Servicios integrados.** Dos diapositivas: una dedicada a Firebase (auth con Google y FCM), destacando que el login baja la fricción del registro de clientes; otra con los servicios externos (Google Maps, Cloud Vision, Brevo, SMS/RufiAR, Cloudflare R2) con qué hace cada uno y su límite de uso.

S11 — **El conflicto con las tiendas.** Una diapositiva dedicada al problema: MercadoPago integrado como medio de suscripción dentro de la app móvil choca con las políticas de Apple y Google; se resuelve cobrando fuera de la app, en un sitio Astro. Debe explicar la regla, la comisión, la grieta legal que sí existe y la salida.



S9 — Primera versión navegable, con los trade-offs y la deuda técnica declarados honestamente, apta para una defensa oral.

## Tasks

| ID | Specs | Ruta | Commit |
| --- | --- | --- | --- |
| T1 | S1 | Scaffold Astro estático, fuentes self-hosted, `npm run build` verde | hecho |
| T2 | S2, S3 | Sistema visual de plano (tokens CSS) + layout de lámina + navegación/teclado/progreso/print | hecho |
| T3 | S4, S6 | Láminas de apertura: portada, índice, problema, propuesta, contexto académico | hecho |
| T4 | S5, S7 | Láminas técnicas: números, arquitectura, stack, capas, datos, lápida, identidad, realtime, móvil, infra | hecho |
| T5 | S5, S8 | Láminas de producto: flujo, visita, reseña, confianza, suscripción, cobro externo, comercios, operación | hecho |
| T6 | S9 | Cierre: deuda técnica/trade-offs, aprendizajes, datos del equipo | hecho |
| T7 | S1, S3 | Verificación: build estático, sin URLs externas, navegación y print revisados, README con uso | hecho |
| T8 | S10 | Diapositiva Haversine: figura de esfera + fórmula, razones del descarte, ventajas de PostGIS, renumeración e índice | hecho |
| T9 | S11 | Diapositiva del conflicto con las tiendas (reglas, comisiones, grieta, salida) + renumeración | hecho |
| T10 | S12 | Diapositivas Firebase (auth + FCM) y servicios externos, con renumeración e índice en 3 columnas | hecho |

## Log

L1 (pedido original, verbatim):

> Necesito un sitio web en Astro, 100% estático, con estilos como si se tratase de planos de contrucción, tema claro. Que el sitio sea como una presentacion de powert point. El tema: "Mofi", aplicación para conseguir profesionales que resuelban problemas del hogar. Los repositorios de dicha app estan en /home/federico/Escritorio/servicios-web/ y /home/federico/Escritorio/servicios-mobile/. Es una app real, cliente real, desarrollada en el marco de la materia Práctica Profesional Tutelada, de la carrera Tecnicatura Universitaria en Desarrollo de Software de la Universidad de la Punta. Quiero que hable de las descicione técnicas que tomamos y de las desciciones de producto puesto que muchas features de la app son idea mia y de mi compañero. Haz una primera version, para eso investiga los repositorios.

L2 (evidencia, 2026-12-03): relevamiento de ambos repositorios vía exploradores read-only.
`servicios-web`: Node 22 + Express 5 + TS 5.9 + Prisma 6.19 sobre Postgres/PostGIS (Neon), 32 modelos, 14 enums, 15 routers, 11 crons, Socket.IO + adapter Redis, JWT 30m + refresh rotativo, bcrypt, Zod 4, MercadoPago PreApproval, FCM, sharp/thumbhash, S3, Resend, Next 16 (panel admin), Astro (landing), Docker Compose + Nginx + Certbot en VPS 1.9 GB, deploy por SSH desde GitHub Actions.
`servicios-mobile`: Flutter/Dart 3.11, flutter_bloc 9 (Cubits, sin repositorios), go_router 17, dio 5 con single-flight refresh, Firebase Auth/Messaging, google_maps_flutter, socket_io_client + flutter_chat_ui, flutter_secure_storage, 14 features, 15 cubits, ~34 screens, 165 archivos Dart, 42 archivos de test.

L3 (decisiones de implementación, 2026-12-03):
- Una sola fuente de verdad del orden y la numeración: `src/data/slides.ts`. La lámina, el cajetín y el índice se derivan de ese arreglo; no hay números escritos a mano.
- Estilo: papel claro con retícula menor/mayor, doble filete, burbujas de eje, cotas, hachurado y cajetín por lámina. Tipografías self-hosted (`@fontsource-variable`), sin pedidos externos.
- Navegación: teclado (flechas, Espacio, PageUp/Down, Inicio/Fin), botones, puntos laterales, índice clickeable, `#/N`, contador y barra de progreso; un salto de más de dos láminas es instantáneo y las de a una son suaves.
- Impresión: `@page A4 landscape`, una lámina por página, para exportar a PDF con Ctrl/Cmd+P.
- Sellos por tipo de lámina: plano general / decisión técnica / decisión de producto / idea del equipo (S8). Los autores quedan como campo editable en `project.authors`.
- Gráficos hechos a mano en SVG: planta de vivienda (portada) y esquema de instalación (arquitectura), con viewBox ancho para llenar la lámina.

L4 (evidencia de verificación, 2026-12-03):
- `npm run build`: verde, 1 página, `dist/` 304 KB, sin archivos JS (script inline) y sin URLs externas.
- Medición con Chrome headless vía `scripts/shoot.mjs` (CDP): 25/25 láminas con altura == viewport, `bodyScroll == bodyClient` y `overflowX == 0` en 1600×1000 y 1366×768. En 390×844 no hay desborde horizontal y no se recorta contenido (el scroll vertical en móvil es aceptable).
- Navegación probada por eventos reales de teclado: Inicio → `#/1`, Fin → `#/25` (contador 25/25), flecha derecha → lámina 02 con hash y contador sincronizados.
- `printToPDF` en horizontal: 25 páginas, estilos de impresión intactos.
- Revisadas visualmente las láminas 01, 02, 07, 09, 18, 24 y 12 en móvil: sin solapamientos, cajetín visible, diagrama legible.

L5 (corrección del usuario, verbatim):

> Los estilos deben ser como un "plano", lo cual está bien. Pero toda la terminología de arquitectura, imagenes de planos, etc,  ESTA MAL! Las imagenes deben ser relacionadas a una app mobiel, que es lo que MOFI es

Cambios aplicados (S2/S4 redefinidos: el estilo de plano técnico se conserva, la semántica pasa a ser de app móvil):
- Portada: la planta de vivienda se reemplaza por `MobileScreens.astro`: tres pantallas reales de la app (buscar, conversar, agendar) en wireframe a línea, con flujo entre ellas y medidas de referencia.
- Cajetín → bloque de datos: Proyecto / Diapositiva / Plataforma (Android · iOS · web) / Versión / Contenido / Cátedra / Carrera / Autores. Se eliminan "Escala s/e" y "Revisión A".
- Vocabulario: "lámina" → "diapositiva", "plano general" → "panorama", "cierre de obra" → "cierre", "comitente" → "cliente", "sección A-A" → "capas de la API", "planta" / "memoria de cálculo" / "tabla de materiales" / "instalación" → títulos de producto y de sistema. El esquema de arquitectura pasa a rotularse "arquitectura del sistema · esquema general · v1.0".
- El epígrafe de figura deja de ser absoluto: ahora va debajo del dibujo, con filete, para no pisar el esquema.

L6 (pedido del usuario sobre escala, verbatim):

> Lo primero que necesito es que aumentes radicalmente el tamaño de los textos. Esto debo presentarlo via zoom compartiendo la pantalla, se debe leer perfectamente.

Cambios aplicados:
- Escala de presentación en rem con raíz fluida `clamp(16px, min(1.5vw, 2.32vh), 30px)`: la lámina escala como una diapositiva proyectada y nunca necesita scroll. A 1600×1000 la raíz es 23,2 px (texto de tarjetas 20,4 px; títulos de tarjeta 26,9 px; titular 54 px; sellos mono 17,2 px).
- Se convirtieron a rem los paddings, gaps y cuerpos que estaban en px o en vw, para que todo escale junto.
- Para que el texto grande entre sin recortes se recortó prosa en 18 diapositivas (bajadas, remates y notas al pie), se acortaron celdas de tablas y epígrafes del esquema. No se quitó ningún dato: se quitó texto de relleno.
- Verificado sin desborde interno ni horizontal en 1600×1000, 1366×768, 1920×1080 y 390×844 (en 1280×720 queda 1 diapositiva con 3 px, ajustada después).

L7 (pedido del usuario, verbatim):

> ncesito hablar de Havershine (https://es.wikipedia.org/wiki/F%C3%B3rmula_del_semiverseno), de la formula, con una imagen que la represente. Fue el primer acercamiento que tuvimos a como resolver el tema de saber que prefesionales podian atender a un cliente (entiende como funciona la app). Lo descartamos (da razones) y en su lugar implementamos Postgis. Habla de las ventajas de Postgis

Evidencia en los repositorios (para no inventar la historia):
- `git show 8e19c87:backend/src/features/urgencia/urgencia.service.ts` (línea ~956) tenía una función propia `distanciaKm` con `R = 6371` y `2 * R * Math.asin(Math.sqrt(a))`: Haversine escrito a mano.
- Esa feature se borró en `2657059` ("desguace urgencias: nace Operación").
- Hoy la cercanía la resuelve PostGIS: `backend/src/features/proveedor/proveedor.service.ts:834` (`ST_DWithin`), `:895` (`ST_Distance`), `:913` (`ST_DWithin`), y `comercio.service.ts:527` (`ST_Distance`).

Implementado:
- Nueva diapositiva 10 "El primer intento: Haversine" (kicker "decisión técnica · 03 · descartada"), con `HaversineFigure.astro`: esfera con puntos A y B, ángulo central θ, radio y arco, más la fórmula del semiverseno compuesta en HTML (radical con filete).
- Columna derecha: "Por qué lo descartamos" (sin índice, regla duplicada, orden/paginación, esfera ideal) y "Qué nos dio PostGIS" (índice GiST, `geography` en metros, `ST_Distance` ordena junto al resto del WHERE, una sola implementación en migraciones).
- Cierre de la diapositiva: "Haversine no era el problema: era dónde se ejecutaba".
- Renumeración en cascada: PostGIS pasa a "decisión técnica · 04", y lápida/identidad/tiempo real/móvil/infra a 05–09. El índice quedó 26 diapositivas en 4 bloques (6–16, 17–24, 25–26) y el total de la portada ahora se lee de `totalSlides`.
- Verificado: 26 diapositivas, sin desborde interno ni horizontal en 1600×1000, 1366×768 y 1920×1080.

L8 (pedido del usuario, verbatim):

> En alguna diapositiva quiro tocar el gran problema que tuvimos: Integramos Mercado Pago como medio de suscripcion de los profesionales dentro de al app mobiel. El problema es que va contra las politicas de las tiendas, in vestiga a fondo eso. Lo resolvimos creando un sitio web en Astro donde el profesional por fuera de la app mobile haga los pagos. De esa forma "evadimos" las prohibicion

Investigación (fuentes primarias y secundarias, 2026-12-03):
- Apple, App Store Review Guidelines 3.1.1: "If you want to unlock features or functionality within your app, (by way of example: subscriptions, in-game currencies, game levels, access to premium content, or unlocking a full version), you must use in-app purchase."
- Apple 3.1.3 (intro): las apps de esa sección no pueden alentar dentro de la app otro medio de pago, "except for apps on the United States storefront"; y sí pueden enviar comunicaciones fuera de la app sobre otros medios de pago.
- Apple 3.1.3(b) Multiplatform Services: permite acceder a lo comprado afuera sólo si también está disponible por compra integrada.
- Comisiones Apple: 30 %; 15 % con Small Business Program (hasta USD 1 M de ingresos del año anterior); 15 % en suscripciones desde el mes 13.
- Google Play, Payments policy: la facturación de Play es obligatoria para bienes y servicios digitales distribuidos en Play.
- Comisiones Google: 15 % hasta USD 1 M/año; 30 % arriba; 15 % en suscripciones desde el inicio.
- Excepciones jurisdiccionales: EE. UU. permite links externos (Apple, tras el contempt de Epic en mayo 2025; Google, tras la injunction de octubre 2024, ratificada en septiembre 2025). Argentina no está alcanzada: rige la regla general.

Implementado:
- Nueva diapositiva 22 "El problema de las tiendas" (decisión de producto · 03 · el conflicto): tabla Tienda / La regla / Lo que se llevan; dos tarjetas ("La grieta que sí existe", "Cómo lo resolvimos"); cierre con la distinción entre evadir y no vender dentro de la app.
- La diapositiva siguiente ("Cobrar fuera de la app") queda como el mecanismo: pierde la bajada que repetía la política y gana foco en el flujo.
- Renumeración: operación pasa a "decisión de producto · 04"; índice 27 diapositivas (bloques 17–25 y 26–27).
- Verificado: 27 diapositivas sin desborde interno ni horizontal en 1600×1000, 1366×768 y 1920×1080.

L9 (pedido del usuario, verbatim):

> Quiero diapo para los servicios que integramos: Firebase (auth y cloud message), Google maps y Cloud Vision, Brevo,  RufiAR (nvio de SMS), R2 de Cloudflare... Investiga cada uno, dedicale un poco a a cada una en las diapo, resalta lo de Firebase, sobre todo lo del login que para la app es fundamental porque reduce la friccion del registro de clientes. Investiga e investiga la app para que veas como fuinciona

Lo que dice el código (barrido de ambos repos):
- Firebase Auth: la app sólo usa Google (`google_sign_in` 7 + `firebase_auth`); email/contraseña va directo al backend con bcrypt. Flujo: `authenticate()` → `GoogleAuthProvider.credential` → `signInWithCredential` → `getIdToken()` → `POST /api/usuarios/auth/google` → backend `verifyIdToken` + upsert `AuthProveedor{GOOGLE}` → JWT y refresh propios (`use-cases/registoLoginUsuarioGoogle.ts`, `config/firebase.ts`). El sitio de proveedores repite el flujo con `signInWithPopup`.
- FCM: `POST/PATCH /fcm-token` con `authenticate` anti-secuestro; envío 1×1 en tandas de 50 (`FCM_CONCURRENCIA`) porque `sendMulticast` quedó deprecado en jun-2024; tokens inválidos se borran; el push del chat activo se suprime.
- Maps: `google_maps_flutter` con pines bitmap (no widgets), estilos claro/oscuro propios; key por `manifestPlaceholders`/`Secrets.xcconfig`, nunca en el repo; en el panel, `@vis.gl/react-google-maps` + Leaflet en un drawer.
- Vision: sólo `SAFE_SEARCH_DETECTION` con umbral `MODERATION_THRESHOLD=3`; error del servicio → 503 (fail-closed); sin API key → moderación deshabilitada con warning.
- Brevo: selector `EMAIL_PROVIDER=brevo|resend` por `fetch`, sin SDK; se eligió Brevo porque Resend sin dominio propio sólo manda al dueño y `*.duckdns.org` no verifica dominio (AGENTS.md).
- SMS: **no hay proveedor integrado**. `verificacion.service.ts:70` dice “Simulación de envío de SMS”, código fijo y `console.log`. Sí existen los límites: cooldown 60 s, 10 por día, 5 intentos, vence a los 5 minutos. La diapositiva lo dice así: “hoy simulado · pendiente credencial del proveedor”.
- R2: `S3Client` con `endpoint` de R2, URL pública, borrado idempotente; avatares, galerías y fotos de chat.

Investigación de costos (para la diapositiva):
- Google Maps Platform: desde el 1/3/2025 no hay crédito de USD 200; hasta 10.000 llamadas gratis por SKU por mes.
- Cloud Vision: 1.000 unidades gratis por mes por feature.
- Cloudflare R2: 10 GB-mes gratis, 1 M operaciones clase A, 10 M clase B, egreso sin costo.
- Brevo: 300 mails/día en el plan gratuito. Firebase Auth (Google) y FCM: sin costo por uso.

Implementado:
- Diapositiva 16 "Firebase · identidad sin fricción": tres números (0 formularios · 2 toques · 0 mails), el camino del token en cuatro pasos, dos tarjetas (por qué mueve la aguja / push incluido) y cierre con que la sesión es propia.
- Diapositiva 17 "Los servicios externos": seis tarjetas (Maps, Vision, Brevo, RufiAR, R2 y la regla común), cada una con su límite de uso.
- Índice en 3 columnas con reparto equilibrado por bloques (29 diapositivas); kickers técnicos 09–11 renumerados.
- Verificado: 29 diapositivas sin desborde interno ni horizontal en 1600×1000, 1366×768 y 1920×1080.

L10 (pedido del usuario, verbatim):

> Quita la diapositiva 2, la del indice. No la necesito

Cambios aplicados:
- Se elimina `src/components/slides/Indice.astro` y su `IndexColumn.astro` (quedaban sin uso), más las 86 líneas de CSS del índice.
- La diapositiva "Índice" sale de `src/data/slides.ts` y de `src/pages/index.astro`: la numeración se recalcula sola (28 diapositivas; "El problema" pasa a ser la 02).
- La referencia cruzada de "El sistema en números" deja de ser un número escrito a mano: ahora usa `slideNumber('deuda')`.
- Verificado: 28 diapositivas sin desborde interno ni horizontal en 1600×1000, 1366×768, 1920×1080 y 390×844.

L11 (pregunta del usuario, verbatim):

> "Dos aplicaciones, un mismo circuito." A que dos aplicaciones te refieres?

Corrección: la frase era mía y era **falsa**. MOFI no son dos aplicaciones:
- Una sola **app móvil en Flutter** con dos roles: el cliente y el profesional usan la misma app (el módulo `tecnico` y el onboarding de proveedor viven adentro, `app_router.dart:28-37`).
- Alrededor hay dos piezas **web**, no dos apps: el panel de administración (Next 16) y el sitio de proveedores/cobro (Astro).

Cambios aplicados:
- Diapositiva 03: el titular pasa a "Una app, dos roles." y la bajada explica que es la misma app para los dos.
- Diapositiva 11 (circuito): "agendado en las dos apps" → "en la agenda de los dos".
- Verificado: 28 diapositivas sin desborde en 1600×1000, 1366×768 y 1920×1080.

L12 (pedido del usuario, verbatim):

> LA diapo "Una materia con un cliente de verdad." no me interesa. Se podría hacer una pequeña mencion a que es una app para un cliente real en la diapositiva 1.

Cambios aplicados:
- Se elimina `Contexto.astro` y su entrada en `slides.ts` / `index.astro` (27 diapositivas; "Qué construimos" pasa a ser la 03).
- La portada gana una sola línea, en estilo nota al pie: "App real para un cliente real: no es una maqueta de cátedra." El contexto académico sigue visible en la ficha de la portada (cliente, cátedra, carrera, universidad, repositorios, autores) y en el bloque de datos de cada diapositiva; el cierre repite la ficha completa.
- Verificado: 27 diapositivas sin desborde interno ni horizontal en 1600×1000, 1366×768, 1920×1080 y 390×844.

L14 (pedido del usuario, verbatim):

> Esta diapositiva sobra: "Un sistema chico, medido.". Quitale y pon la "Elegir es también descartar." en su lugar

- Se elimina `Numeros.astro` ("El sistema en números") y su entrada en `slides.ts` / `index.astro`.
- `Stack y decisiones` ("Elegir es también descartar.") sube al lugar que dejó libre: ahora es la 04, antes de la arquitectura del sistema.
- Las cifras del sistema no se pierden: siguen en el esquema de arquitectura (32 modelos · 14 enums, 15 routers · 4 capas, 11 crons) y en las láminas de datos y de entrega.
- Verificado: 26 diapositivas sin desborde interno ni horizontal en 1600×1000, 1366×768 y 1920×1080.

L15 (pregunta del usuario, verbatim):

> Capa 01 DTO … Capa 04 Routes … Eso está bien ordenado? Raro que la tura sea el ultimo cuando todo comienza en la ruta

Corrección: la lámina estaba ordenada por **capetas del proyecto**, no por **recorrido del request**. El orden real, verificado en `features/usuario/usuario.routes.ts`:

`router.patch('/me/perfil', authenticate, validate(ActualizarPerfilSchema), ctrl.actualizarPerfil)`
`router.patch('/me/imagen', authenticate, upload.single('imagen'), moderarImagen, ctrl.actualizarImagen)`

Es decir: ruta → guardas (`authenticate`/`authorize`) → validación (DTO con Zod) → controller → service.

Cambios aplicados:
- La diapositiva pasa a un flujo de cinco pasos rotulados "Entra 01…05" en ese orden, con la ruta primero y el service al final.
- El snippet ahora muestra la cadena real de la ruta (con `authenticate`, `validate(...)` y el controller) y una segunda línea con el caso de la imagen.
- Cierre nuevo: "El service es el único que no sabe que existe HTTP".
- Bug encontrado en el camino: la clase `.mono` (rótulo) aplicaba `text-transform: uppercase` a identificadores, así que `globalThis` se leía GLOBALTHIS y `req.body`, REQ.BODY. Se agregó `.mono-code` (sin mayúsculas ni tracking) y se migraron 30 spans de identificadores en 12 diapositivas.
- Verificado: 26 diapositivas sin desborde en 1600×1000, 1366×768 y 1920×1080.

L16 (pedido del usuario, verbatim):

> Sieto que el orden de las diapositivas está como el orto. Están desordenas, te estoy pidiendo a cada rato que las reordenes... Replandea el orden por dios, no sigue una logica... No puedo hacer "story telling" así con ese orden de las diapositivas

Reordenamiento definitivo: **cinco actos**, uno por bloque, sin saltos entre producto, sistema y negocio.

| Acto | Diapositivas | Por qué |
| --- | --- | --- |
| I · El problema y la apuesta | 01 portada · 02 el problema · 03 qué construimos | qué falta en el mercado y qué proponemos |
| II · El producto | 04 circuito · 05 chat · 06 visita · 07 reseña · 08 confianza · 09 operación | el recorrido del usuario, en el orden en que lo vive |
| III · El negocio | 10 suscripción · 11 tiendas · 12 cobro · 13 comercios | cómo se sostiene: precio, conflicto con las tiendas, cobro, publicidad |
| IV · El sistema | 14 stack · 15 arquitectura · 16 capas · 17 haversine · 18 datos · 19 identidad · 20 firebase · 21 servicios · 22 infra | cómo está construido, de la decisión al despliegue |
| V · Cierre | 23 lo que falta · 24 cierre | deuda declarada y final |

Regla que ahora se cumple: dentro de cada acto las diapositivas se encadenan y ninguna vuelve a un tema ya cerrado.

Numeración automatizada: los rótulos "Decisión técnica · NN", "Decisión de producto · NN" e "Idea del equipo · NN" ya no se escriben a mano; `kickerNumber(id)` los calcula por posición dentro de su tipo, así reordenar no rompe la numeración.

L17 (pedido previo del usuario, verbatim):

> Eliminar "Nada se borra: se tapa." y en su lugar explicar como un cliente busca y habre un chat con un profesional…

- Se elimina "El modelo que sobrevive" y, en su lugar, la del chat se muda al bloque de producto (antes era "Tiempo real y media", en el técnico) y se reescribe con el flujo real investigado:
  - se abre con `POST /api/chats {proveedorId, latitud, longitud}` desde la ficha; un hilo por par (`@@unique(clienteId, proveedorId)`), el segundo toque lo retoma; perfil inactivo o sin declaración → 409.
  - tipos `TEXTO` e `IMAGEN`; remitentes `CLIENTE`, `PROVEEDOR`, `SISTEMA`; visibilidad `AMBOS`, `SOLO_CLIENTE`, `SOLO_PROVEEDOR`; mensajes de sistema con `metadata.tipoInteraccion`.
  - la visita nace del chat: `POST /api/chats/:chatId/visita` (sólo profesional) deja dos mensajes de sistema; el cliente acepta con `POST /api/visitas/:id/aceptar` y ahí se genera el código de 6 caracteres, visible sólo para el cliente; estados `PENDIENTE → CONFIRMADA → REALIZADA`, con 409 "La visita ya cambió de estado" ante carreras.
  - el composer se bloquea si la propuesta está pendiente; el chat se cierra al realizarse.
- Imagen nueva `ChatFlow.astro`: tres pantallas en wireframe (ficha con el botón, conversación con la propuesta, visita con el código).
- Verificado: 24 diapositivas sin desborde interno ni horizontal en 1600×1000, 1366×768 y 1920×1080.

L18 (corrección del usuario, verbatim):

> Pero idiota, "Elegir es también descartar." debe casi al comienzo, luego de explicar que resuelve la app. Como voy a hablar de las tecnologias al medio de la presentacion? ... Lo mismo con "Todo entra por un solo borde.", "Primero lo calculamos a mano.", "La distancia se resuelve en la base, no en el teléfono." y todas esas cosas que deberian estar ANTES de hablar del chat!!!! Como llego al chat de un profesional de mi zona si no explico como se si un profesional esta en mi zona!!!!

Corrección de orden (el anterior estaba mal: el sistema iba después del producto). Ahora:

| # | Diapositiva |
| --- | --- |
| 01-03 | Panorama: portada, el problema, qué construimos |
| 04-12 | **El sistema, antes de hablar de producto**: stack ("elegir es descartar"), arquitectura ("todo entra por un solo borde"), capas de la API, Haversine, modelo de datos y PostGIS ("la distancia se resuelve en la base"), identidad, Firebase, servicios externos, infraestructura |
| 13-18 | El producto: circuito, chat, visita, reseña, confianza, operación |
| 19-22 | El negocio: suscripción, tiendas, cobro, comercios |
| 23-24 | Cierre: lo que falta, cierre |

Regla explícita que ahora se cumple: **nada del producto se explica antes de sus condiciones**. El chat (14) llega después de que el lector sabe cómo se resuelve la cercanía (07 Haversine, 08 PostGIS) y por qué el móvil nunca habla con la base (05 arquitectura, 06 capas).

Numeración: los rótulos se recalculan solos con `kickerNumber(id)`, así que el reordenamiento no dejó ningún número desfasado.

L19 (pedido del usuario, verbatim):

> Y sigo teniendo muchisimas dudas de que pueda hacer un story telling con ese orden de mierda donde todo esta mezclado! Tampoco hablas de los Comercios que es algo importante en la app.... No hablas ni como se calcula que comercios te muestra, ni como se cargan manualkmente en un panel por un administrador, ni que info muestran los comercios, ni que los cobros son manuales... Investiga idiota!!! dedicale una diapositiva al menoS!!!

Dos cambios.

**1. Comercios, reescrita a fondo.** La tarjeta anterior decía tres generalidades y nada del negocio. Ahora responde las cuatro cosas que faltaban, investigadas en el código:
- Qué se muestra: `activo && pagadoHasta >= ahora`; radio de 10 km con `ST_DWithin` y orden por distancia (`comercio.service.ts`); filtro por rubro en memoria en el móvil; si vence, desaparece del mapa.
- Qué muestra la ficha: rubros, dirección, "abierto ahora" calculado con `HorarioComercio` (`utils/horario_estado.dart`, soporta cierre después de medianoche), galería de hasta 10 fotos (6 visibles), mini-mapa con distancia, accesos a WhatsApp/llamada/web/Instagram/Facebook.
- Cómo se carga: panel `/panel/comercios` con tabs de comercios, rubros, ingresos, rubros-ingresos y cobranza; formulario con pin en Google Maps, horarios por día, imagen que pasa por `moderarImagen`; archivar es soft delete (`activo=false, archivadoEn`).
- Cómo se cobra: `POST /admin/comercios/:id/pagos` con monto, meses (1..24), método y nota; `pagadoHasta = max(pagadoHasta, periodoFin)` (nunca retrocede); estado derivado por `estadoPago()`; **sin cron**: la expiración es una comparación en cada consulta.
- Cierre con KPIs (MRR de comercios, churn 30 d, renovación con gracia de 7 días, por vencer 7/15/30) y el flujo "Sumá tu comercio" (WhatsApp o mail; no crea ficha sola).
- Números: 24 endpoints de comercio, 13 componentes de panel, 24 ficheros Dart, 2 tests.

**2. Orden: arco técnico continuo y producto después.** `servicios` e `infra` salen del medio (estaban entre Firebase y el circuito) y pasan al final, junto a operación:

| # | Diapositiva | Tramo |
| --- | --- | --- |
| 01-03 | portada · problema · propuesta | qué resolvemos |
| 04-06 | stack · arquitectura · capas | cómo está armado |
| 07-08 | Haversine · datos/PostGIS | cómo se resuelve la cercanía |
| 09-10 | identidad · Firebase | quién entra y cómo |
| 11-15 | circuito · chat · visita · reseña · confianza | el producto en uso |
| 16-19 | comercios · suscripción · tiendas · cobro | el negocio |
| 20-22 | operación · servicios · infra | cómo se mantiene y se entrega |
| 23-24 | lo que falta · cierre | cierre |

L20 (pedido del usuario, verbatim):

> Quiero que agregues una diapositiva hablando de como gracias a Github Action hemos implementado CI (explica que es) para del despliegue automatico

Nueva diapositiva 22 "CI y despliegue automático" (decisión técnica · 09 · entrega), antes de infraestructura.

Contenido, verificado en `.github/workflows/deploy.yml` (único workflow; el repo móvil no tiene):
- Qué es CI, en una línea: cada cambio que entra a `main` se construye solo en una máquina limpia; si no compila, se ve ahí y no en producción.
- Los cinco pasos reales: push a `main` → runner `ubuntu-latest` → SSH con `secrets.SSH_PRIVATE_KEY` y `script_stop: true` → `COMPOSE_PARALLEL_LIMIT=1 docker compose build` → `up -d --remove-orphans` + `restart nginx` (migraciones al arrancar por `prisma migrate deploy` en el Dockerfile del backend).
- "Qué nos ahorra" y "Qué no hace todavía" (no corre tests porque el backend no tiene suite; la app móvil no tiene CI; el semáforo es el build, no el comportamiento).
- Chips con las cicatrices reales del pipeline: `command_timeout: 30m`, `script_stop: true`, `git pull --ff-only`, `COMPOSE_PARALLEL_LIMIT=1`, `secrets.SSH_PRIVATE_KEY`.
- Verificado: 25 diapositivas sin desborde en 1600×1000, 1366×768 y 1920×1080.

L21 (corrección del usuario, verbatim):

> Cuidado que no es "Universidad de la Punta", es "Universidad de La Punta"... La Punta es una ciudad de San Luis

- Corregido en `project.university`, en el bloque de datos de cada diapositiva, en la descripción del documento y en el README. El pedido original (L1) queda verbatim, sin tocar.

L22 (pedido del usuario, verbatim):

> Que posibilidad hay de que en vez de que sea un scroll vertical, sean vistas distintas? O al menos horizontal el scroll

Elegido: **vistas** (una lámina por pantalla).

Implementación:
- `.deck` pasa a ser la ventana (`height: 100svh; overflow: hidden`) y las láminas viven dentro de `.deck__track`, que se desplaza con `transform: translateY(calc(var(--at) * -100svh))` y transición de 0,4 s. El JS fija `--at` en lugar de hacer scroll.
- Navegación: flechas, Espacio, PageUp/Down, Inicio/Fin, botones, puntos laterales, `#/N`, y además **rueda** (un gesto = una lámina, con tope de 420 ms para que un trackpad nervioso no salte tres) y **deslizar en táctil** (sólo si la lámina no tiene scroll propio).
- Accesibilidad: las láminas que no están a la vista llevan `inert` y `aria-hidden`, así el foco y el lector de pantalla no se van a una lámina oculta.
- En teléfonos (<=700 px) la lámina puede scrollear adentro, porque el contenido es más alto que la pantalla; en escritorio no hay scroll de página (`document.scrollHeight == viewport`, verificado).
- Impresión: el track se resetea (`transform: none`) y la raíz baja a 11 px en papel, así el PDF vuelve a dar **25 páginas** exactas (con la escala de pantalla daba 38).
- `scripts/shoot.mjs` ahora navega con el gancho `window.__deck.go(n)` en vez de `scrollTo`, y las capturas muestran contador y hash reales.

Verificado: 25 láminas sin desborde en 1600×1000, 1366×768, 1920×1080 y 390×844; teclado (flecha → 02/25, Fin → 25/25), rueda (dos eventos seguidos avanzan una sola lámina), sin scroll de página y PDF de 25 páginas.

L23 (incidente, 2026-12-03): "yo no veo cambios..."

Causa 1 — el dev server que estaba abierto servía **código viejo**: al consultarlo respondía con el markup nuevo pero sin el último ajuste (llevaba horas corriendo y se había quedado con módulos viejos, probablemente porque borré componentes mientras los observaba). Se reinició con `astro dev stop` + `npm run dev`; verificado contra el server vivo a 1400×900.

Causa 2 — un bug real de la escala: `min(1.5vw, 2.32vh)` acierta en 1600×1000, 1366×768 y 1920×1080 (las tres que verificaba), pero **no en proporciones intermedias** como 1400×900, donde el texto envuelve más y la lámina se desborda. Se veía clarísimo en la lámina del chat.

Arreglo: **escala medida, no estimada.** `ajustarEscala()` mide `scrollHeight` contra `clientHeight` de cada `.sheet__body` y baja la raíz de a 0,3 px hasta que todo entra (piso: 70 % de la base), al cargar, al terminar las fuentes y en cada resize (debounce 140 ms). En teléfonos no aplica, porque ahí la lámina scrollea adentro.

Verificado sin desborde en 1280×720, 1366×768, 1400×900, 1440×900, 1512×982, 1536×864, 1600×1000 y 1920×1080, tanto en `dist` como en el dev server.

L24 (pedido del usuario, verbatim):

> Commit. Luego del commit sabes que me gustaria? Mas "diagramas" que ilustren algunas diapositivas. Que se te ocurre? No te digo en todas pero si en varias más

Commit inicial: `0d19be7` (45 archivos, 8.976 líneas).

Cuatro diagramas nuevos, elegidos por el usuario sobre una terna propuesta:

1. **`VisitaStates.astro` (13 · La visita con código).** Máquina de estados con los seis estados y las transiciones reales. El estilo del trazo dice quién dispara: sólido cliente, guiones profesional, raya-punto los dos, punteado el cron. Leyenda al pie y la nota "409 si cambió". Reemplaza al flujo de cuatro pasos y a los chips de estados.
2. **`CircuitLanes.astro` (11 · El circuito del oficio).** Línea de tiempo a todo el ancho: los cinco pasos, quién actúa en cada uno y **qué queda registrado** (perfil visible, un hilo por par, visita pendiente, visita realizada, un puntaje). Reemplaza a las cinco cajas de texto.
3. **`DataModel.astro` (8 · Modelo de datos).** Mini ER de ocho tablas en dos filas con cardinalidades (1:1, 1:N, N:M), a todo el ancho. Primera versión quedaba ilegible en media columna (texto de 8 px); se rediseñó con viewBox 660×190 y tipos de 11/7,4 px.
4. **`CobroSequence.astro` (19 · Cobrar fuera de la app).** Diagrama de secuencia con cinco actores (profesional, sitio, MercadoPago, backend, app): siete mensajes, el webhook en rojo y la re-verificación marcada, más las dos notas al pie.

Nota de método: las figuras de ancho completo necesitan que mande el ancho y no el alto (`.cl svg{max-height:40vh}` con viewBox ancho); las de media columna funcionan con tope de alto (38vh). El primer intento del circuito quedó con texto de 7 px por haber puesto un tope de 24vh.
