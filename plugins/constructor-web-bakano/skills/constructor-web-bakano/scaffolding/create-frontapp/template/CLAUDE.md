# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es esto

Frontend de __TITLE__. Vue 3 + Vite + TypeScript, SCSS propio, Pinia, vue-router.
Desplegado en Vercel. El backend vive en el repo hermano `*-backapp` (Express 5 + Mongoose).

## Comandos

```sh
__PM_INSTALL__
__PM_RUN__ dev          # :5173 — necesita el backapp en :__API_PORT__
__PM_RUN__ build        # vue-tsc -b && vite build (el type-check corre acá)
__PM_RUN__ typecheck
__PM_RUN__ format
```

No hay suite de tests, pero **todo se prueba antes de darlo por hecho**: `__PM_RUN__ build` sin errores,
el chequeo de líneas de abajo vacío, y un recorrido real en el navegador (a 390 px y a 1366 px) de cada cosa que
cambiaste: clics, formularios, teclado, estados de carga, vacío y error, sin errores en la consola. Si algo no se
pudo probar, se dice explícitamente; nunca se reporta "listo" sin haberlo visto funcionar.
Si vite sirve código viejo tras un cambio grande: `rm -rf node_modules/.vite && __PM_RUN__ dev --force`.

## Reglas duras

- **Ningún archivo pasa de 300 líneas**, contando todo: en un `.vue`, `<script setup>` + `<template>` + `<style>`
  juntos; también `.ts`, `.js` y `.scss`. Si un archivo llega, se refactoriza en el mismo cambio: la lógica a un
  composable o servicio, piezas de UI a subcomponentes, estilos repetidos a mixins. No vale partirlo en dos de 290
  sin separar responsabilidades. Este chequeo debe salir vacío:
  `find src -type f \( -name '*.vue' -o -name '*.ts' -o -name '*.js' -o -name '*.scss' \) | xargs wc -l | awk '$1>300 && $2!="total"'`
- **Layout con flexbox.** Para "grillas" usar el mixin `flex-cards($basis, $gap)`.
- **Nada de librerías UI ni Tailwind.** SCSS propio con los tokens de `src/styles/`.
- **Todos los íconos son de Font Awesome** (CDN ya cargado en `index.html`): `<i class="fa-solid fa-…" aria-hidden="true"></i>`,
  `fa-brands` para redes y WhatsApp. Nada de emojis, otras librerías de íconos ni SVG a mano para algo que Font
  Awesome ya tiene (excepción: logos reales del cliente, ilustraciones y animaciones de trazo). Botón de solo
  ícono con `aria-label`. `grep -rnE '<i (class="fa|:class=)' src/ | grep -v aria-hidden` debe salir vacío.
- **El copy vive en `src/config/site.ts`**, no dentro de los componentes.
- Todo `VITE_*` queda expuesto en el navegador: nunca un secreto con ese prefijo.

## UI: reglas que no se negocian

- **Mobile first, todo.** Estilos base a 360 px, escritorio con `@include from('md')`. Cada vista se revisa
  primero en móvil: sin scroll horizontal, áreas táctiles de 44 px, campos a 16 px o más.
- **Menú siempre a pantalla completa** (`position: fixed; inset: 0; height: 100dvh`), con animación de entrada y
  salida: hamburguesa que se vuelve X, enlaces que aparecen escalonados, scroll del fondo bloqueado con
  `useBodyScroll`, cierre con Escape, al elegir enlace y al cambiar de ruta, foco atrapado mientras está abierto.
- **Nunca controles nativos.** Prohibido `<select>` y `<input type="date|time|datetime-local|month|week|color">`.
  Se usan componentes propios en `src/components/ui/` (`BaseSelect`, `BaseDatePicker`, `BaseTimePicker`,
  `BaseCheckbox`, `BaseSwitch`) con los tokens de la marca, teclado y ARIA. En móvil se abren como hoja inferior.
  `grep -rnE "<select|type=\"(date|time|datetime-local|month|week|color)\"" src/` debe salir vacío.
- **Skeleton loading siempre.** Toda vista que espera datos muestra `BaseSkeleton` con la forma exacta del contenido
  real (cero saltos de layout). Nunca un spinner solo, "Cargando…" ni pantalla en blanco. Cada vista con datos
  tiene además estado vacío y estado de error con reintentar.
- **Acabado profesional:** transición entre rutas, microinteracciones (hover solo con `@media (hover: hover)`,
  `:active`, `:focus-visible`), modales animados que en móvil son hojas inferiores, toasts para feedback, nunca
  `alert` ni `confirm`. Respeta siempre `prefers-reduced-motion`.

## Componentes que ya vienen hechos (úsalos, no los reinventes)

| Archivo | Qué es |
|---|---|
| `layout/TheHeader.vue` + `layout/TheMenu.vue` | Header y menú a pantalla completa animado (círculo que se expande, enlaces escalonados, foco atrapado) |
| `components/ui/BaseSelect.vue` | Select propio: `v-model`, `options: { value, label, hint?, disabled? }[]`, búsqueda automática con más de 8 opciones, teclado completo |
| `components/ui/BaseDatePicker.vue` | Calendario propio: `v-model` `YYYY-MM-DD`, `min`, `max`, `:bloquear="(iso) => boolean"`, semana desde el lunes |
| `components/ui/BaseTimePicker.vue` | Hora: `v-model` `HH:mm`, `desde`, `hasta`, `paso` (min) |
| `components/ui/BaseCheckbox.vue` / `BaseSwitch.vue` | `v-model` booleano, texto en el slot |
| `components/ui/BaseSkeleton.vue` | `variant: 'rect' \| 'text' \| 'circle'`, `width`, `height`, `radius`, `lines` |
| `components/ui/BasePopover.vue` | Panel flotante: hoja inferior en móvil, anclado en escritorio. Base de select y calendario |
| `components/ui/BaseModal.vue` / `ToastList.vue` | Confirmaciones y avisos |
| `layout/admin/AdminLayout.vue` + `AdminSidebar.vue` | Layout del panel: sidebar fijo y plegable en escritorio, a pantalla completa en móvil |
| `composables/useFocusTrap.ts`, `useMediaQuery.ts`, `useBodyScroll.ts`, `useCalendar.ts` | Lógica compartida |

Todos los campos usan la envoltura `.field` (label, control, `error`). En desarrollo, `/ui` muestra todos los
componentes para revisar la marca a 360 px; esa ruta no existe en producción.

## Panel de administración: siempre con sidebar

- Todo lo de administración vive bajo `/admin`, como rutas hijas de `AdminLayout` (`meta.requiresAdmin`).
  Nunca una vista de admin suelta con el header público.
- Cada módulo nuevo (productos, órdenes, alumnos, accesos…) se agrega en `src/config/admin.ts` con su ícono y
  grupo, y como hija de `/admin` en el router.
- Vistas de admin en `src/views/admin/`. Listas como tarjetas en móvil y como tabla desde `md`, con búsqueda,
  filtros (con `BaseSelect`), paginación, skeleton, estado vacío y error. Las acciones de la vista van en la
  barra superior con `<Teleport defer to="#admin-acciones">`.
- Formularios de crear y editar en una hoja lateral o una página propia, nunca en `prompt()`.

## Skills de UI (MCP ui-skills)

Si están las tools `mcp__ui-skills__*`, usa `get_skill` antes de tocar la UI: `vuejs-ai/vue-best-practices`,
`vuejs-ai/vue-pinia-best-practices`, `vuejs-ai/vue-router-best-practices`, `mengto/gsap`, `mengto/threejs`, y al
cerrar un cambio visual `ibelick/baseline-ui`, `ibelick/fixing-accessibility` y `ibelick/fixing-motion-performance`.
Las reglas de este archivo mandan si alguna skill choca con ellas (sin Tailwind, sin CSS Grid).

## Estilos: la trampa de `additionalData`

`vite.config.ts` antepone `@/styles/index.scss` a **cada** bloque `<style lang="scss">`.
Por eso `index.scss` solo puede contener cosas que **no emiten CSS**: variables, `@forward`,
funciones y mixins. Un solo selector ahí se duplica en el CSS de todos los componentes.

Todo lo que emite CSS (reset, `html`/`body`, custom properties, `.btn`, transiciones) va en
`global.scss`, importado una única vez desde `main.ts`. Las fuentes se cargan con `<link>`
en `index.html`.

En componentes: `$ink`, `$accent`, `@include from('md')`, `@include container` — sin `@use`.

## Arquitectura

- **Routes** (`src/router/index.ts`) — lazy imports, `meta.title`, `meta.requiresAuth`; el
  título se aplica en `afterEach`.
- **Services** (`src/services/`) — `class XService extends APIBase`, `export const xService`.
  `httpBase.ts` resuelve la URL del API (env → localhost → túnel `-front`/`-back` → prod),
  pone el Bearer de `localStorage.access_token` y emite `auth:token-expired` en 401.
- **Stores** (`src/stores/`) — Pinia options API. `user.ts` guarda la sesión y `restore()`
  la verifica contra `/auth/me` al arrancar.
- **Composables** — estado de módulo (`ref` fuera de la función) para estado UI compartido.
- **Errores del API** — siempre `{ status, message, data? }` (`ApiError`); el `message` viene
  en español desde el backend y se puede mostrar tal cual en un toast.

## Convenciones

- `<script setup lang="ts">` siempre; orden script → template → style; `<style scoped lang="scss">`.
- Sin punto y coma, comillas simples, 2 espacios (Prettier).
- Componentes PascalCase; singletons de layout con prefijo `The`; vistas con sufijo `View`.
- BEM en clases: `.header__nav`, `.btn--primary`.
- Comentarios y copy en español; explican el porqué, no el qué.
