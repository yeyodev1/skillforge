---
name: constructor-web-bakano
description: >-
  Esta habilidad debe usarse cuando haya que construir de punta a punta una web, plataforma de cursos, membresía
  o tienda para un cliente a partir de un brief, notas de reunión o transcripción: scaffolding del backend y el frontend
  con `npx create-backapp` y `npx create-frontapp`, proyecto y cluster en MongoDB Atlas vía MCP con el `DB_URI` ya puesto
  en el `.env`, pagos con la Cajita de Pagos de Payphone, videos en Bunny Stream, imágenes en Cloudinary, correos con Resend,
  carga del contenido del cliente desde Google Drive como productos, cuenta de alumno demo y accesos manuales con o sin
  vencimiento. Úsala siempre que el usuario pegue notas de una reunión con un cliente junto con credenciales y pida
  "hacer el back y el front", aunque no nombre la skill.
  Disparadores: "necesitamos hacer una plataforma", "haz el back y el front", "construye la web de [cliente]",
  "arma la tienda de [cliente]", "crea el proyecto en mongo y configura el .env", "sube los cursos del drive".
---

# Constructor Web Bakano: del brief de la reunión a la plataforma funcionando

Esta habilidad convierte las notas de una reunión con un cliente en una plataforma completa: dos repos
(`<cliente>-backapp` y `<cliente>-frontapp`), base de datos en Atlas, integraciones conectadas, contenido cargado y
accesos listos para que el cliente la revise.

El orden de las fases importa. El scaffolding fija las convenciones, Atlas da el `DB_URI` sin el cual el backend no
arranca, y el contenido solo se puede subir cuando los modelos y los servicios de Bunny y Cloudinary ya existen.
No te saltes fases ni las reordenes.

## Reglas duras (aplican a todo el trabajo)

1. **Siempre los CLIs.** El backend nace con `create-backapp` y el frontend con `create-frontapp` (por `npx` o con la
   copia incluida en `scaffolding/`, ver Fase 1). Nunca copies otro repo ni armes la estructura a mano: los CLIs ya
   traen auth, errores, CORS, Vercel, tokens SCSS y `CLAUDE.md`.
2. **Secretos solo en `.env`.** Las credenciales llegan pegadas en el chat. Van al `.env` del backend y a ningún otro
   lugar: ni commits, ni mensajes de commit, ni README, ni `CLAUDE.md`, ni `.env.example` (ahí solo el nombre de la
   variable vacío), ni prompts de subagentes que no las necesiten. Antes del primer commit corre
   `git check-ignore .env` y confirma que responde `.env`.
3. **Mobile first, todo.** Los estilos base son para 360 px; lo demás se agrega con `@include from('md')` hacia arriba.
   Cada vista se revisa primero a 360 px.
4. **Prohibido `display: grid`.** Todo layout es flexbox. Para "grillas" de tarjetas usa el mixin `flex-cards($basis, $gap)`.
   Al terminar, `grep -rn "display: grid\|grid-template" src/` en el frontapp debe salir vacío.
5. **Un commit por archivo, en `main`.** `git add <archivo> && git commit -m "feat: ..."`, mensaje en español y
   convencional (`feat:`, `fix:`, `chore:`). Nunca `git add .` ni `git add -A`.
6. **Subagentes para el trabajo pesado.** Ver la sección *Orquestación*.
7. **Convenciones de cada repo.** Manda el `CLAUDE.md` que deja cada CLI: backapp con comillas dobles y punto y coma,
   capas routes → controllers → services → models, `CustomError` en español; frontapp con `<script setup lang="ts">`,
   sin punto y coma, comillas simples, copy en `src/config/site.ts`, sin librerías UI ni Tailwind.
8. **El `.env` del backapp es la única fuente de verdad.** El `DB_URI` y todas las credenciales se leen del
   `.env` del backapp, en local y en producción. Nunca inventes, cambies ni dupliques un `DB_URI`: si ya hay uno
   que no apunta a `localhost`, ese es el que se usa (Diego usa la misma base en varios proyectos). Para
   producción, las variables se suben a Vercel desde ese mismo `.env` con `scripts/subir-env-vercel.sh`.
   Vercel guarda las variables como Secret y **no deja leerlas de vuelta**: el `.env` local es la única copia legible.
   Nunca lo borres ni lo muevas; el script deja un respaldo en `~/respaldos-env/<proyecto-vercel>.env` (600). Si un
   backapp no tiene `.env`, restáuralo de ese respaldo antes de pedirle nada a Diego.
9. **UI profesional, sin excepciones.** Lee `references/ui-profesional.md` antes de la Fase 5. En resumen:
   - **Menú siempre a pantalla completa**, con transiciones y animaciones de entrada y salida (enlaces escalonados,
     hamburguesa que se vuelve X, scroll bloqueado).
   - **Nunca controles nativos:** ni `<select>`, ni `<input type="date">` / `time` / `datetime-local`. Siempre
     componentes propios (`BaseSelect`, `BaseDatePicker`…) con los estilos de la página; en móvil se abren como hoja
     inferior.
   - **Skeleton loading siempre:** toda vista que espera datos muestra skeletons con la forma del contenido real,
     nunca un spinner solo ni "Cargando…". Además, estado vacío y estado de error.
   - **Íconos: todos de Font Awesome** (`<i class="fa-solid fa-…" aria-hidden="true">`, `fa-brands` para redes y
     WhatsApp), ya cargado por CDN en `index.html`. Nunca emojis, otras librerías de íconos ni SVG a mano para algo
     que Font Awesome ya tiene; solo los logos reales del cliente van como imagen. Botón de solo ícono con `aria-label`.
   - Transición entre rutas, microinteracciones, modales animados y `prefers-reduced-motion` respetado.
   - **Panel de administración siempre con sidebar:** todo vive bajo `/admin` dentro de `AdminLayout` (sidebar fijo
     y plegable en escritorio, a pantalla completa en móvil). Cada módulo se suma en `src/config/admin.ts`.
   - `create-frontapp` ya trae todo esto hecho (menú, `BaseSelect`, `BaseDatePicker`, `BaseTimePicker`,
     `BaseCheckbox`, `BaseSwitch`, `BaseSkeleton`, `AdminLayout`): se usan, no se reinventan.
10. **Ningún archivo pasa de 300 líneas**, contando todo: en un `.vue`, `<script setup>` + `<template>` + `<style>`
    juntos; también `.ts`, `.js` y `.scss`, en los dos repos. Si uno llega, se refactoriza en el mismo cambio
    separando responsabilidades (composables, servicios, subcomponentes, mixins), nunca partiéndolo en dos mitades.
    Chequeo que debe salir vacío en cada repo:
    `find src -type f \( -name '*.vue' -o -name '*.ts' -o -name '*.js' -o -name '*.scss' \) | xargs wc -l | awk '$1>300 && $2!="total"'`
11. **Todo se prueba, absolutamente todo.** Nada se da por hecho sin verlo funcionar: build de los dos repos, backend
    corriendo con cada endpoint nuevo llamado por `curl` (caso feliz, error de validación, sin token, con token),
    y el frontend recorrido en el navegador con `agent-browser` a 390 px y 1366 px: cada vista, clic, formulario,
    select, calendario, menú, estados de carga, vacío y error, flujo de login, compra y acceso, sin errores en
    consola. Lo mismo en producción tras desplegar. Lo que no se pudo probar se reporta como no probado, con el motivo.
12. **Avisa al terminar.** El usuario queda esperando: cierra con el reporte de la Fase 8.

## Fase 0: leer el brief y armar la ficha

Lee completas las notas, la transcripción y todo lo que el usuario pegó. Extrae y muestra una ficha corta:

- **Cliente y slug** (`mariana-ortiz` → repos `mariana-ortiz-backapp` / `-frontapp`).
- **Qué se vende:** cursos grabados, recursos descargables, sesiones 1:1, membresía, productos físicos. De esto salen los módulos.
- **Módulos que aplican:** pagos (Payphone), video (Bunny), archivos (Cloudinary), correo (Resend), contenido (Drive), accesos de alumno.
- **Web de referencia** si la hay: visítala y saca paleta, tipografías, tono del copy, estructura de navegación y textos legales.
- **Dominios:** producción y preview (`https://dev-<proyecto>-front.bakano.ec`).
- **Credenciales recibidas y faltantes**, por nombre de variable, sin repetir los valores.

### Qué pedir y cuándo

No exijas todo al inicio ni asumas que el usuario ya lo pegó. Pide lo mínimo para arrancar y el resto cuando llega la
fase que lo necesita. Lo que ya venga en el mensaje no se vuelve a preguntar: se confirma en la ficha.

| Momento | Se pide (solo si falta) |
|---|---|
| Antes de la Fase 1 | Nombre del cliente, qué vende, dominio de producción, color o web de referencia |
| Antes de la Fase 2 | Nada si el MCP de Atlas responde. Si no está configurado, el `DB_URI` de un cluster existente |
| Antes de la Fase 4 | Según los módulos de la ficha: token y store id de Payphone; library id, CDN hostname y API key de Bunny; cloud name, key y secret de Cloudinary; API key de Resend y remitente |
| Antes de la Fase 6 | Enlace de la carpeta de Drive, compartida con la cuenta conectada al MCP |
| Antes de la Fase 7 | Correo para el alumno demo y cuánto dura el acceso de una compra |

Agrupa las preguntas de cada momento en un solo mensaje, y mientras esperas respuesta avanza con lo que no depende de ella.

Si el usuario no tiene un dato que bloquea un módulo (por ejemplo todavía no le dan el token de Payphone), sigue con
todo lo demás, deja ese módulo listo para enchufar con la variable vacía y repórtalo al final. No frenes el proyecto
entero por una credencial.

## Fase 1: scaffolding

Los dos generadores vienen **incluidos en esta skill**, en `scaffolding/create-backapp` y `scaffolding/create-frontapp`.
No tienen dependencias: solo piden Node 20 o superior. No están publicados en npm, así que un `npx create-backapp` a
secas falla con 404 en cualquier máquina donde no estén enlazados. Por eso primero se resuelve cuál usar:

```bash
command -v create-backapp create-frontapp
```

- **Si responde con las dos rutas** (máquina con los CLIs enlazados por `npm link`): usa `npx create-backapp` y
  `npx create-frontapp`. Es la fuente de verdad y puede estar más al día que la copia.
- **Si no responde:** usa la copia incluida con `node`. `SKILL_DIR` es el directorio base de esta skill, el que se
  informa al cargarla.

```bash
mkdir -p <carpeta-de-proyectos>/<cliente> && cd <carpeta-de-proyectos>/<cliente>

# Con los CLIs enlazados
npx create-backapp  <cliente> -y --uploads --domain <dominio-produccion>
npx create-frontapp <cliente> -y --gsap --title "<Nombre visible>" --color "<#hex de marca>" --domain <dominio-produccion>

# Con la copia incluida (mismos flags)
node "$SKILL_DIR/scaffolding/create-backapp/bin/create-backapp.js"   <cliente> -y --uploads --domain <dominio-produccion>
node "$SKILL_DIR/scaffolding/create-frontapp/bin/create-frontapp.js" <cliente> -y --gsap --title "<Nombre visible>" --color "<#hex de marca>" --domain <dominio-produccion>
```

- **Carpeta de proyectos:** si existe `~/projects/work/bakano/clients`, va ahí. Si no, pregunta dónde crear los repos;
  no asumas una ruta en una máquina ajena.
- Si no hay `pnpm`, agrega `--pm npm`.

- `--uploads` siempre que haya portadas, imágenes o archivos (casi siempre).
- `--cron` si hay tareas programadas: vencimiento de accesos, recordatorios, reportes.
- `--gsap` siempre: el menú a pantalla completa, las entradas y los momentos con scroll se hacen con GSAP. Trae
  `src/composables/useGsap.ts` (ScrollTrigger registrado, limpieza al desmontar y "reducir movimiento" respetado).
- `--three` cuando el brief o la marca piden 3D (tech, producto, gaming, una pieza de impacto en el hero). Trae
  `src/composables/useThreeScene.ts` y `src/components/three/HeroScene.vue` de ejemplo; se carga siempre con
  `defineAsyncComponent` para que three.js no entre al bundle principal.
- `-y` es obligatorio: sin él el CLI hace preguntas interactivas que un agente no puede contestar.
- El backapp nace con su `.env` listo: `JWT_SECRET` y `ADMIN_PASSWORD` generados y `DB_URI` apuntando a Mongo local.
  Esa línea `DB_URI` es la que reemplaza la Fase 2.
- Cada CLI deja el repo con `git init`, dependencias instaladas y el primer commit. Confirma que la rama se llama `main`
  (`git branch -M main` si hace falta).

**CORS:** la plantilla ya acepta `localhost`, `*.vercel.app`, `*.trycloudflare.com` y `*.bakano.ec`, así que
`https://dev-<proyecto>-front.bakano.ec` entra sin tocar nada. El dominio de producción entra por `--domain`; cualquier
otro origen va en `CORS_ORIGINS` del `.env`, separado por comas.

## Fase 2: base de datos (`DB_URI` del `.env` del backapp)

**Primero mira el `.env` del backapp.** Si el usuario pegó un `DB_URI` o el `.env` ya trae uno que no apunta a
`localhost`/`127.0.0.1`, **ese es el definitivo**: no crees nada en Atlas, no lo cambies y sigue a la verificación.
Lo mismo si Diego dice que use "el de siempre": pídele el `DB_URI` una vez y escríbelo en el `.env` del backapp.

Solo si no hay ninguno (o es el de Mongo local que deja el CLI), crea la base en Atlas: sigue `references/atlas-mongo.md`. Resumen: proyecto nuevo en Atlas con el nombre del cliente → cluster gratuito →
usuario de base de datos con contraseña generada → access list `0.0.0.0/0` (Vercel no tiene IPs fijas, por eso
"desde cualquier IP") → connection string → `DB_URI` escrito en el `.env` del backapp.

Verifica arrancando el backend: `pnpm dev` y `curl localhost:8100/api/health`. Si no conecta, no sigas a la Fase 3.

## Fase 3: variables de entorno

Escribe en el `.env` del backapp todo lo recibido y replica **solo los nombres** en `.env.example`. Lee cada variable
únicamente desde `src/config/env.ts`.

| Módulo | Variables |
|---|---|
| Base | `DB_URI` (Fase 2), `JWT_SECRET` (ya lo generó el CLI: no lo cambies), `FRONTEND_URL`, `CORS_ORIGINS` |
| Admin | `ADMIN_EMAIL`, `ADMIN_PASSWORD` (ya lo generó el CLI: no lo cambies, repórtalo al final), `ADMIN_NAME` |
| Alumno demo | `DEMO_STUDENT_EMAIL`, `DEMO_STUDENT_PASSWORD` |
| Payphone | `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID` |
| Bunny Stream | `BUNNY_LIBRARY_ID`, `BUNNY_CDN_HOSTNAME`, `BUNNY_STREAM_API_KEY`, `BUNNY_STREAM_READ_KEY`, `BUNNY_ACCOUNT_API_KEY`, `BUNNY_TOKEN_AUTH_KEY` |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Resend | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` |

En el frontapp solo va `VITE_API_BASE_URL`. Todo `VITE_*` queda expuesto en el navegador: ahí nunca va un secreto.

## Despliegue a producción (Vercel)

Producción usa **exactamente** el `.env` del backapp. Nunca escribas variables a mano en el dashboard.

1. Backapp: `vercel link --yes` (si no tiene `.vercel/`) y `vercel git connect --yes` para que cada push despliegue.
2. Ajusta en el `.env` del backapp lo que cambia en producción (`FRONTEND_URL`, `CORS_ORIGINS` con el dominio real) y
   sube todo: `"$SKILL_DIR/scripts/subir-env-vercel.sh" <ruta-del-backapp>` (production y preview; nunca imprime
   valores; se salta `PORT` y `NODE_ENV`).
3. `vercel --prod --yes` y verifica: `curl https://<backapp>/api/health` debe responder `"db":"connected"`. Si dice
   `disconnected`, revisa que el `DB_URI` subido sea el del `.env` y que Atlas permita `0.0.0.0/0`.
4. Frontapp: `VITE_API_BASE_URL` con la URL de producción del backapp en su `.env`, súbela con el mismo script y
   `vercel --prod --yes`.
5. Si cambias una variable después: edítala en el `.env` del backapp, vuelve a correr el script y redeploya.
6. **Base de producción:** para revisar o corregir datos (sembrar el admin, cargar productos, arreglar documentos) usa
   `mongosh "$(grep -m1 '^DB_URI=' <backapp>/.env | cut -d= -f2- | tr -d '"')" --quiet --eval '…'`, sin imprimir el
   URI. Antes de algo masivo o destructivo, respalda con `mongodump --uri "…" --out ~/respaldos-mongo/<cliente>-<fecha>`.
7. **Auditoría SEO en producción:** con la URL pública ya arriba, corre la skill `seo-geo-aeo` (Quick Audit) sobre
   el dominio, corrige lo crítico que dependa del código (title y description por ruta, Open Graph, `robots.txt`,
   `sitemap.xml`, JSON-LD de la organización y de los productos, encabezados, textos alternativos) y redeploya.
   El reporte `.docx` y `.pdf` queda en `./seo-audits/`; pásale la ruta a Diego. Si la skill no está instalada,
   usa `ibelick/fixing-metadata` del MCP de ui-skills.

## Fase 4: backend

Modela según la ficha. Para una plataforma de cursos o tienda digital, la base es:

- `product` — `type: "course" | "download" | "service" | "physical"`, slug, título, descripción, precio en centavos, portada (Cloudinary), `isPublished`.
- `module` y `lesson` — orden, título, `bunnyVideoId`, duración, adjuntos, `isFreePreview`.
- `order` — usuario, ítems, total en centavos, `clientTransactionId`, estado, respuesta de Payphone.
- `access` — quién puede ver qué y hasta cuándo. Ver `references/accesos-alumnos.md`.

Integraciones, cada una en su `x.service.ts`:

- **Payphone:** `references/payphone.md`. El monto se calcula en el servidor y el pago se confirma en el servidor.
- **Bunny Stream:** `references/bunny-stream.md`. El frontend nunca ve la API key; recibe URLs de embed firmadas.
- **Cloudinary y Resend:** ya vienen en la plantilla (`cloudinary.service.ts` con `--uploads`, `email.service.ts`).
  Agrega los correos transaccionales: bienvenida, compra confirmada, acceso otorgado, acceso por vencer.

Panel de administración (rutas bajo `adminMiddleware`): CRUD de productos, módulos y lecciones, subida de portada,
subida de video, órdenes, alumnos y accesos manuales.

La verificación del backend es `pnpm build` sin errores más una pasada con `curl` por el flujo principal.

## Fase 5: frontend

Vistas mínimas para una plataforma de cursos: home, catálogo, detalle de producto, checkout con la Cajita de Pagos,
página de respuesta del pago, login y registro, "Mis cursos", reproductor de lección, y el panel admin (productos,
contenido, órdenes, alumnos y accesos).

- Identidad desde la web de referencia: paleta en `colorVariables.module.scss`, fuentes en `index.html`, copy en `site.ts`.
- La Cajita de Pagos se monta con estilos propios: contenedor, encabezado y resumen del pedido son nuestros, en SCSS.
- La plantilla ya trae el menú a pantalla completa, los campos propios (`BaseSelect`, `BaseDatePicker`,
  `BaseTimePicker`, `BaseCheckbox`, `BaseSwitch`), `BaseSkeleton`, la transición entre rutas y el panel `/admin`
  con sidebar. Ajusta la marca, revisa `/ui` en desarrollo a 360 px y construye las vistas encima.
- Crea un skeleton con la forma exacta de cada tarjeta o lista (`ProductCardSkeleton.vue`…) con `BaseSkeleton`.
- Panel admin: cada módulo (productos, contenido, órdenes, alumnos, accesos) como hija de `/admin`, con su entrada
  en `src/config/admin.ts`. Listas en tarjetas en móvil y tabla desde `md`, con búsqueda, filtros y paginación.
- **Skills de UI por MCP (ui-skills.com).** Si existen las tools `mcp__ui-skills__*`, antes de construir trae con
  `get_skill` las que aplican y síguelas: `vuejs-ai/vue-best-practices`, `vuejs-ai/vue-pinia-best-practices` y
  `vuejs-ai/vue-router-best-practices` siempre; `mengto/gsap` y `mengto/gsap-scrolltrigger-storytelling` con
  `--gsap`; `mengto/threejs` (y las `cloudai-x/threejs-*` que toque) con `--three`; `mengto/landing-page` o
  `mengto/pricing-page` si hay esas páginas. Antes de la Fase 8, pasa `ibelick/baseline-ui`,
  `ibelick/fixing-accessibility`, `ibelick/fixing-motion-performance`, `ibelick/fixing-metadata` y
  `vercel-labs/web-design-guidelines` sobre el frontapp. Las reglas de esta skill mandan si alguna choca
  (por ejemplo, nada de Tailwind ni CSS Grid). Si el MCP no está, sigue sin él.
- Cada vista con datos: skeleton mientras carga, estado vacío y estado de error.
- Revisa cada vista a 360 px antes que en desktop. Verificación: `pnpm build`, recorrido en navegador y el checklist
  de `references/ui-profesional.md`.

## Fase 6: contenido desde Google Drive

Sigue `references/contenido-drive.md`. Resumen: recorrer la carpeta con el MCP de Drive → proponer el mapeo
carpeta → producto → módulos → lecciones → portadas a Cloudinary, videos a Bunny (una colección por curso), documentos
como adjuntos → crear los documentos en Mongo por el API del propio backend con el token del admin.

El script de carga vive en `src/scripts/` del backapp, es idempotente (busca por slug antes de crear) y se commitea.
No inventes descripciones ni precios: lo que no esté en el Drive ni en el brief queda como borrador (`isPublished: false`)
y va a la lista de pendientes.

## Fase 7: accesos

Sigue `references/accesos-alumnos.md`. Tres cosas deben quedar funcionando:

1. **Alumno demo** sembrado con `pnpm seed:student`, con acceso a todos los productos, para ver la plataforma como alumno.
2. **Acceso manual** desde el admin: correo del alumno + producto + vencimiento. El vencimiento es obligatorio de elegir:
   una fecha concreta en la que se revoca, o "no se revoca" explícito. Nunca un default silencioso.
3. **Revocación** manual con un botón, y automática al pasar `expiresAt`.

## Fase 8: verificación y aviso

Antes de avisar, comprueba y reporta cada punto con su resultado real:

- `pnpm build` pasa en los dos repos y cada endpoint nuevo respondió bien con `curl` (feliz, error y auth).
- Recorrido completo con `agent-browser` a 390 px y 1366 px, sin errores de consola: menú, cada vista, formularios,
  selects y calendarios propios, skeleton, vacío y error. Se adjuntan las capturas al reporte.
- El backend conecta a Atlas y `/api/health` responde.
- Login como admin y como alumno demo funcionan.
- Un producto cargado desde Drive se ve en el catálogo y su video reproduce con el acceso del alumno demo.
- El flujo de pago llega hasta la Cajita (el cobro real depende de que el dominio esté registrado en Payphone Developer).
- `grep` de grid vacío; `grep -rnE "<select|type=\"(date|time|datetime-local|month|week)\"" src/` vacío;
  menú a pantalla completa animado y skeletons en cada vista con datos, comprobados a 360 px;
  el chequeo de 300 líneas vacío en los dos repos; `git status` limpio en ambos repos; `.env` sin versionar.

- `/api/health` en producción responde `"db":"connected"` y la auditoría SEO no deja críticos abiertos.

El mensaje final incluye: rutas de los repos, URL local, URL de producción, puntajes SEO/GEO/AEO, credenciales del admin y del alumno demo (el usuario las
necesita para entrar), qué quedó cargado, y la lista de **pendientes del lado del cliente**: dominio y URL de respuesta
en Payphone Developer, llave de Token Authentication de Bunny, dominio verificado en Resend, contenido faltante.

## Orquestación con subagentes

Tú coordinas; los subagentes ejecutan. Lanza en paralelo solo trabajo que no comparta archivos:

| Momento | Agentes en paralelo |
|---|---|
| Tras la Fase 3 | uno para el backend (modelos + servicios + rutas) y uno para el frontend público (home, catálogo, detalle, auth) |
| Con el API estable | uno para checkout + área de alumno, uno para el panel admin, uno para el inventario del Drive |
| Al final | uno para la carga de contenido, uno para la revisión mobile y la regla de no-grid |

A cada subagente dale: la ruta del repo, la orden de leer su `CLAUDE.md`, las reglas duras de esta skill, la lista
exacta de archivos que le tocan y el contrato del API (rutas, payloads, respuestas). No le pases secretos: el código
los lee de `env.ts`.

### Archivos compartidos: solo los toca el coordinador

Hay archivos que todos los módulos necesitan y donde dos agentes se pisarían aunque sus listas sean distintas:

- **Backapp:** `src/routes/index.ts`, `src/config/env.ts`, `src/app.ts`, `package.json`, `.env.example`.
- **Frontapp:** `src/router/index.ts`, `src/config/site.ts`, `src/types/index.ts`, `src/styles/*`, `src/main.ts`, `package.json`.

Ningún subagente los edita. **Antes** de lanzar una tanda, tú los dejas listos: variables en `env.ts`, rutas montadas en
`routes/index.ts` y en el router apuntando a los archivos que cada agente va a crear, tipos del contrato del API,
dependencias instaladas. Si un subagente descubre que necesita un cambio ahí, no lo hace: lo devuelve en su reporte y
lo aplicas tú al integrar. Lo mismo con `pnpm add`: instalar en paralelo corrompe el lockfile.

Al terminar cada tanda, integra antes de lanzar la siguiente: `pnpm build` en el repo, `git status` limpio y revisión
de que nadie tocó archivos fuera de su lista (`git log --name-only`).

Dos agentes pueden trabajar en el mismo repo solo si sus archivos no se pisan. Cada uno commitea únicamente lo suyo
con `git add <archivo>` y `git commit -m "..." -- <archivo>`. Si aparece `index.lock`, espera y reintenta; no lo borres.
