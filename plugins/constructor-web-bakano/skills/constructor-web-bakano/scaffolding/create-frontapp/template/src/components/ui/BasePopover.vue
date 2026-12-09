<script setup lang="ts">
// Panel flotante para selects, calendarios y menús contextuales.
// Móvil: hoja inferior con fondo oscurecido. Escritorio: panel anclado al campo
// que se voltea hacia arriba si no hay espacio abajo.
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { useBodyScroll } from '@/composables/useBodyScroll'

const props = withDefaults(
  defineProps<{ open: boolean; anchor: HTMLElement | null; title?: string; minWidth?: number }>(),
  { title: '', minWidth: 0 },
)
const emit = defineEmits<{ close: [] }>()

const esMovil = useMediaQuery('(max-width: 767px)')
const panel = ref<HTMLElement | null>(null)
const pos = ref({ top: 0, left: 0, width: 0, arriba: false })

useBodyScroll(computed(() => props.open && esMovil.value))

function ubicar() {
  if (!props.anchor || esMovil.value) return
  const r = props.anchor.getBoundingClientRect()
  const alto = panel.value?.offsetHeight ?? 320
  const width = Math.max(r.width, props.minWidth)
  const arriba = window.innerHeight - r.bottom < alto + 16 && r.top > alto + 16
  const left = Math.min(r.left, window.innerWidth - width - 12)
  pos.value = { top: arriba ? r.top - alto - 8 : r.bottom + 8, left: Math.max(12, left), width, arriba }
}

function alTocarFuera(e: PointerEvent) {
  const t = e.target as Node
  if (panel.value?.contains(t) || props.anchor?.contains(t)) return
  emit('close')
}

function alTeclear(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.stopPropagation()
    emit('close')
  }
}

function escuchar(si: boolean) {
  const accion = si ? 'addEventListener' : 'removeEventListener'
  document[accion]('pointerdown', alTocarFuera as EventListener, true)
  document[accion]('keydown', alTeclear as EventListener)
  window[accion]('resize', ubicar)
  window[accion]('scroll', ubicar, true)
}

watch(
  () => props.open,
  async (abierto) => {
    escuchar(abierto)
    if (abierto) {
      await nextTick()
      ubicar()
    }
  },
)

onUnmounted(() => escuchar(false))

const estilo = computed(() =>
  esMovil.value
    ? {}
    : { top: `${pos.value.top}px`, left: `${pos.value.left}px`, width: `${pos.value.width}px` },
)
</script>

<template>
  <Teleport to="body">
    <Transition :name="esMovil ? 'sheet' : 'pop'">
      <div v-if="open" class="popover" :class="{ 'popover--sheet': esMovil }">
        <div v-if="esMovil" class="popover__backdrop" @click="emit('close')"></div>
        <div
          ref="panel"
          class="popover__panel"
          :class="{ 'popover__panel--arriba': pos.arriba }"
          :style="estilo"
        >
          <header v-if="esMovil" class="popover__head">
            <span class="popover__grip" aria-hidden="true"></span>
            <p class="popover__title">{{ title }}</p>
            <button class="popover__close" type="button" aria-label="Cerrar" @click="emit('close')">
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </header>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.popover {
  position: fixed;
  inset: 0;
  z-index: 300;
  pointer-events: none;

  &--sheet {
    pointer-events: auto;
    @include flex(column, stretch, flex-end);
  }

  &__backdrop {
    position: absolute;
    inset: 0;
    background: $overlay;
    backdrop-filter: blur(2px);
  }

  &__panel {
    position: fixed;
    pointer-events: auto;
    background: $surface;
    border: 1px solid $line;
    border-radius: $radius-md;
    box-shadow: $shadow-lg;
    overflow: hidden;
    transform-origin: top center;

    &--arriba {
      transform-origin: bottom center;
    }

    .popover--sheet & {
      position: relative;
      max-height: 85dvh;
      border-radius: $radius-lg $radius-lg 0 0;
      border-bottom: none;
      padding-bottom: env(safe-area-inset-bottom);
      @include flex(column, stretch, flex-start);
    }
  }

  &__head {
    @include flex(row, center, space-between, 0.5rem);
    position: relative;
    padding: 1.35rem 1rem 0.6rem 1.25rem;
    border-bottom: 1px solid $line;
  }

  &__grip {
    position: absolute;
    top: 0.5rem;
    left: 50%;
    width: 2.5rem;
    height: 4px;
    margin-left: -1.25rem;
    border-radius: $radius-pill;
    background: $line;
  }

  &__title {
    @include display($text-lg, 600);
  }

  &__close {
    @include flex(row, center, center);
    width: 2.75rem;
    height: 2.75rem;
    border-radius: $radius-pill;
    color: $ink-soft;
    font-size: 1.1rem;

    &:active {
      background: $sand;
    }
  }
}

.pop-enter-active,
.pop-leave-active {
  transition: opacity 0.18s ease;

  .popover__panel {
    transition: transform 0.22s $ease;
  }
}

.pop-enter-from,
.pop-leave-to {
  opacity: 0;

  .popover__panel {
    transform: translateY(-6px) scale(0.98);
  }
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.3s ease;

  .popover__panel {
    transition: transform 0.42s $ease;
  }
}

.sheet-leave-active .popover__panel {
  transition-duration: 0.28s;
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;

  .popover__panel {
    transform: translateY(100%);
  }
}
</style>
