# UI profesional: reglas de interfaz del frontapp

Estas reglas no son sugerencias: un frontapp que no las cumple no está terminado. La meta es que cualquier pantalla,
abierta en un teléfono de 360 px, se vea como producto de una agencia seria y no como una plantilla.

## 1. Mobile first, todo

- Los estilos base son para 360 px. El escritorio se agrega con `@include from('md')` / `from('lg')`, nunca al revés
  (nada de `max-width` para "arreglar" el móvil).
- Áreas táctiles de 44 × 44 px como mínimo; separación de 8 px entre elementos tocables.
- Texto de los campos a 16 px o más (con menos, iOS hace zoom al tocar).
- Nada se desborda en horizontal: a 360 px `document.documentElement.scrollWidth` es igual al ancho de la ventana.
- Respeta las zonas seguras: `padding-bottom: env(safe-area-inset-bottom)` en barras fijas y en el menú.
- Revisa cada vista primero a 360 px, después a 768 y a 1440.

## 2. Menú: siempre a pantalla completa, con transiciones

En móvil el menú **nunca** es un dropdown pequeño ni un drawer a medias: es un overlay a pantalla completa.

- `position: fixed; inset: 0;` con `height: 100dvh`, fondo de la marca (sólido o con blur) y `z-index` por encima de todo.
- Botón hamburguesa que se transforma en X con animación (las tres líneas rotan y se cruzan).
- Al abrir: el overlay entra (fundido + `clip-path` o deslizamiento) y luego los enlaces aparecen escalonados
  (`stagger` de 50 a 80 ms, `y: 24 → 0`, `opacity: 0 → 1`). Al cerrar, el orden inverso y más rápido.
- Enlaces grandes, en la tipografía display, con el enlace de la ruta activa marcado.
- Bloquea el scroll del fondo con `useBodyScroll(abierto)` (viene en la plantilla).
- Se cierra con: la X, `Escape`, al elegir un enlace y al cambiar de ruta (`watch(() => route.fullPath, cerrar)`).
- Accesible: `aria-expanded` y `aria-controls` en el botón, el foco va al primer enlace al abrir y vuelve al botón
  al cerrar; `inert` en el resto de la página mientras está abierto.
- Con GSAP (`--gsap`), la secuencia va en una timeline dentro de `useGsap`. Sin GSAP, `<Transition>` de Vue con
  transiciones CSS y `transition-delay` por índice. Con "reducir movimiento", solo fundido.
- En escritorio la navegación puede ser horizontal, pero si el sitio tiene más de 5 enlaces se usa el mismo overlay.

## 3. Prohibidos los controles nativos del navegador

Nunca `<select>`, nunca `<input type="date">`, `type="time"`, `type="datetime-local"`, `type="month"`,
`type="week"` ni `type="color"`. Su apariencia la decide el sistema operativo y rompe la identidad de la página.

`create-frontapp` (0.3+) ya los trae hechos en `src/components/ui/`; úsalos. Si el proyecto es más viejo, créalos
con estas características:

| Componente | Reemplaza a | Debe tener |
|---|---|---|
| `BaseSelect.vue` | `<select>` | `v-model`, opciones `{ value, label }`, búsqueda si hay más de 8, teclado (flechas, Enter, Escape, letras), `role="listbox"` / `role="option"`, `aria-activedescendant` |
| `BaseDatePicker.vue` | `type="date"` | calendario propio con mes y año navegables, `min` / `max`, días deshabilitados, semana que empieza en lunes, nombres en español (`Intl.DateTimeFormat('es')`), valor `YYYY-MM-DD` |
| `BaseTimePicker.vue` | `type="time"` | lista de horas en pasos configurables (15 / 30 min) |
| `BaseCheckbox.vue` / `BaseRadio.vue` / `BaseSwitch.vue` | checkbox y radio sin estilo | el `<input>` nativo queda visualmente oculto (no con `display: none`) para conservar accesibilidad y teclado |

- En móvil, el panel del select y del calendario se abre como **hoja inferior a pantalla completa o casi completa**
  (`bottom sheet` con animación de subida y fondo oscurecido), nunca como un popover diminuto. En escritorio, como
  popover anclado al campo.
- Todos comparten el mismo alto, borde, radio, foco (`:focus-visible` con anillo del color de acento) y estado de error.
- Verificación: `grep -rnE "<select|type=\"(date|time|datetime-local|month|week|color)\"" src/` debe salir vacío.

## 4. Skeleton loading siempre

Ninguna vista que espere datos muestra un spinner solo, un texto "Cargando…" ni la pantalla en blanco.

- Crea `src/components/ui/BaseSkeleton.vue` (props `width`, `height`, `radius`, `variant: 'text' | 'rect' | 'circle'`)
  con un brillo animado (`background: linear-gradient(...)` desplazándose con `@keyframes`), en los tonos de la marca.
- Cada lista, tarjeta, detalle o tabla tiene su skeleton con **la misma forma y tamaño** que el contenido real, para
  que nada salte al cargar (cero layout shift): `ProductCardSkeleton.vue`, `LessonListSkeleton.vue`, etc.
- Patrón: estado `cargando` en el store o composable → `v-if="cargando"` muestra N skeletons → al llegar los datos,
  el contenido entra con un fundido corto.
- Botones que envían algo: estado de carga dentro del propio botón (spinner pequeño + texto), deshabilitado, sin
  cambiar de ancho.
- Imágenes: contenedor con `aspect-ratio` fijo y fondo skeleton hasta que la imagen carga.
- Con "reducir movimiento", el skeleton queda estático (sin brillo).

## 5. Panel de administración: siempre con sidebar

- Todo lo de administración vive bajo `/admin`, como rutas hijas de `layout/admin/AdminLayout.vue`, con
  `meta.requiresAdmin`. Nunca una vista de admin con el header público.
- Escritorio: sidebar fijo a la izquierda (264 px), plegable a solo iconos (80 px) y la preferencia se recuerda.
  Grupos de navegación con título, ícono por módulo, indicador del activo, y abajo "Ver sitio", usuario y salir.
- Móvil: barra superior con hamburguesa y título de la vista; el sidebar se abre a pantalla completa, con los
  enlaces entrando escalonados, foco atrapado y scroll bloqueado.
- Cada módulo nuevo se agrega en `src/config/admin.ts` y en el router. Vistas en `src/views/admin/`.
- Listas: tarjetas en móvil, tabla desde `md`; búsqueda, filtros con `BaseSelect`, paginación, skeleton, vacío y
  error. Acciones de la vista en la barra superior con `<Teleport defer to="#admin-acciones">`.
- Resumen con métricas en tarjetas (`AdminDashboardView.vue` es el patrón).

## 6. Acabado profesional

- **Un solo sistema:** espaciados, radios, sombras y tipografías salen de los tokens de `src/styles/`. Nada de valores
  sueltos inventados en un componente.
- **Microinteracciones en todo lo tocable:** hover (solo con `@media (hover: hover)`), `:active` con leve
  `scale(0.98)`, `:focus-visible` visible. Transiciones de 150 a 250 ms con `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Transición entre rutas:** `<RouterView v-slot="{ Component }">` dentro de `<Transition mode="out-in">` con
  fundido + desplazamiento corto.
- **Estados completos:** cada vista con datos tiene estado de carga (skeleton), vacío (ilustración o ícono + texto
  + acción) y error (mensaje del API + reintentar). Nunca una lista vacía sin explicación.
- **Feedback:** toasts (`ToastList.vue` de la plantilla) para guardar, borrar y errores; confirmación en modal para
  acciones destructivas, nunca `window.confirm` ni `alert`.
- **Modales:** en móvil son hojas inferiores a pantalla completa; en escritorio, centrados. Siempre con animación de
  entrada y salida, cierre con Escape y con el fondo.
- **Formularios:** etiqueta visible arriba del campo (no solo placeholder), validación al salir del campo, mensaje de
  error debajo en el color de error, el primer campo con error recibe el foco al enviar.
- **Imágenes** por Cloudinary con `f_auto,q_auto` y el ancho que corresponde; `loading="lazy"` salvo la del hero.
- **Animación** (si hay `--gsap`): entrada del hero y uno o dos momentos con scroll por página. **3D** (si hay
  `--three`): solo cuando aporta (marcas tech, producto, gaming), cargado diferido y nunca tapando el texto.
- Respeta siempre `prefers-reduced-motion`.

## 7. Íconos: Font Awesome, siempre

- Todos los íconos (o casi todos) son de Font Awesome 6, ya cargado por CDN en `index.html`:
  `<i class="fa-solid fa-cart-shopping" aria-hidden="true"></i>`. `fa-regular` para la variante de contorno y
  `fa-brands` para redes y servicios (`fa-whatsapp`, `fa-instagram`, `fa-tiktok`, `fa-google`, `fa-cc-visa`).
- Busca el nombre en fontawesome.com/search filtrando por *Free*. Mantén un solo estilo por zona (no mezcles
  `solid` y `regular` en la misma barra).
- **Prohibido:** emojis en la UI, Lucide, Heroicons, Material Icons, Iconify, y SVG dibujados a mano para un ícono
  que Font Awesome ya tiene. **Permitido:** logos reales del cliente (como imagen), ilustraciones y animaciones de
  trazo como el check de `BaseCheckbox`.
- Accesibilidad: el ícono decorativo lleva `aria-hidden="true"`; un botón que solo tiene ícono lleva `aria-label`
  con la acción en español ("Cerrar menú", "Eliminar producto"). Los íconos en el sidebar del admin se definen en
  `src/config/admin.ts` como clase (`icon: 'fa-solid fa-box'`).
- Chequeo: `grep -rnE '<i (class="fa|:class=)' src/ | grep -v aria-hidden` debe salir vacío.

## 8. Checklist antes de dar el frontend por terminado

- [ ] A 360 px: sin scroll horizontal, áreas táctiles de 44 px, texto legible.
- [ ] Menú a pantalla completa con animación de apertura y cierre, scroll bloqueado y foco correcto.
- [ ] `grep` de `<select` y de inputs de fecha/hora vacío.
- [ ] Cada vista con datos tiene skeleton, estado vacío y estado de error.
- [ ] Transición entre rutas y microinteracciones en botones, tarjetas y enlaces.
- [ ] Modales y selectores como hojas inferiores en móvil.
- [ ] Panel admin dentro de `AdminLayout`, con sidebar en escritorio y a pantalla completa en móvil.
- [ ] `prefers-reduced-motion` probado (DevTools → Rendering → Emulate).
