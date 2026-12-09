<script setup lang="ts" generic="T extends string | number">
// Reemplazo del <select> nativo, con los estilos de la marca. Teclado completo
// (flechas, Inicio/Fin, Enter, Escape y búsqueda por letra), búsqueda cuando hay
// muchas opciones, y en móvil se abre como hoja inferior.
import { computed, nextTick, ref, useId, watch } from 'vue'
import BasePopover from '@/components/ui/BasePopover.vue'

export interface SelectOption<V> {
  value: V
  label: string
  hint?: string
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    options: Array<SelectOption<T>>
    label?: string
    placeholder?: string
    error?: string
    disabled?: boolean
    searchable?: boolean
  }>(),
  { label: '', placeholder: 'Selecciona una opción', error: '', disabled: false, searchable: undefined },
)
const model = defineModel<T | null>({ default: null })

const id = useId()
const trigger = ref<HTMLButtonElement | null>(null)
const lista = ref<HTMLElement | null>(null)
const buscador = ref<HTMLInputElement | null>(null)
const abierto = ref(false)
const query = ref('')
const activo = ref(-1)

const conBusqueda = computed(() => props.searchable ?? props.options.length > 8)
const seleccionada = computed(() => props.options.find((o) => o.value === model.value))
const visibles = computed(() => {
  const q = query.value.trim().toLowerCase()
  return q ? props.options.filter((o) => o.label.toLowerCase().includes(q)) : props.options
})

function abrir() {
  if (props.disabled) return
  query.value = ''
  abierto.value = true
}

function cerrar(devolverFoco = true) {
  abierto.value = false
  if (devolverFoco) trigger.value?.focus()
}

function elegir(opcion: SelectOption<T>) {
  if (opcion.disabled) return
  model.value = opcion.value
  cerrar()
}

function mover(paso: number) {
  const total = visibles.value.length
  if (!total) return
  let i = activo.value
  for (let n = 0; n < total; n++) {
    i = (i + paso + total) % total
    if (!visibles.value[i]?.disabled) break
  }
  activo.value = i
}

let tecleado = ''
let tecleadoTimer = 0
function alTeclear(e: KeyboardEvent) {
  const acciones: Record<string, () => void> = {
    ArrowDown: () => mover(1),
    ArrowUp: () => mover(-1),
    Home: () => ((activo.value = -1), mover(1)),
    End: () => ((activo.value = 0), mover(-1)),
    Enter: () => visibles.value[activo.value] && elegir(visibles.value[activo.value]!),
    Tab: () => cerrar(false),
  }
  if (!conBusqueda.value) acciones[' '] = acciones.Enter!
  const accion = acciones[e.key]
  if (accion) {
    if (e.key !== 'Tab') e.preventDefault()
    accion()
    return
  }
  // Escribir una letra salta a la primera opción que empieza así.
  if (!conBusqueda.value && e.key.length === 1) {
    tecleado += e.key.toLowerCase()
    clearTimeout(tecleadoTimer)
    tecleadoTimer = window.setTimeout(() => (tecleado = ''), 600)
    const i = visibles.value.findIndex((o) => o.label.toLowerCase().startsWith(tecleado))
    if (i >= 0) activo.value = i
  }
}

watch(abierto, async (si) => {
  if (!si) return
  activo.value = Math.max(0, visibles.value.findIndex((o) => o.value === model.value))
  await nextTick()
  // Doble frame: espera a que el Teleport y la transición pinten el panel.
  requestAnimationFrame(() => (conBusqueda.value ? buscador.value : lista.value)?.focus())
})

watch(query, () => (activo.value = visibles.value.length ? 0 : -1))

watch(activo, async (i) => {
  await nextTick()
  lista.value?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' })
})
</script>

<template>
  <div class="field" :class="{ 'field--error': error, 'field--disabled': disabled }">
    <label v-if="label" :id="`${id}-label`" class="field__label" @click="trigger?.focus()">{{ label }}</label>
    <button
      ref="trigger"
      type="button"
      class="field__control select__trigger"
      :class="{ 'select__trigger--open': abierto }"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="abierto"
      :aria-labelledby="label ? `${id}-label` : undefined"
      :aria-invalid="!!error"
      :disabled="disabled"
      @click="abierto ? cerrar() : abrir()"
      @keydown.down.prevent="abrir"
      @keydown.up.prevent="abrir"
    >
      <span :class="{ 'select__placeholder': !seleccionada }">{{ seleccionada?.label ?? placeholder }}</span>
      <i class="fa-solid fa-chevron-down select__chevron" aria-hidden="true"></i>
    </button>
    <Transition name="rise">
      <p v-if="error" class="field__error"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> {{ error }}</p>
    </Transition>

    <BasePopover :open="abierto" :anchor="trigger" :title="label || placeholder" @close="cerrar(false)">
      <div class="select__panel" @keydown="alTeclear">
        <div v-if="conBusqueda" class="select__search">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <input ref="buscador" v-model="query" type="text" placeholder="Buscar…" aria-label="Buscar opción" />
        </div>
        <ul
          ref="lista"
          class="select__list"
          role="listbox"
          tabindex="-1"
          :aria-labelledby="label ? `${id}-label` : undefined"
          :aria-activedescendant="activo >= 0 ? `${id}-op-${activo}` : undefined"
        >
          <li
            v-for="(opcion, i) in visibles"
            :id="`${id}-op-${i}`"
            :key="String(opcion.value)"
            :data-i="i"
            class="select__option"
            :class="{
              'select__option--activa': i === activo,
              'select__option--elegida': opcion.value === model,
              'select__option--off': opcion.disabled,
            }"
            role="option"
            :aria-selected="opcion.value === model"
            :aria-disabled="opcion.disabled"
            @click="elegir(opcion)"
            @pointermove="activo = i"
          >
            <span class="select__texto">
              {{ opcion.label }}
              <small v-if="opcion.hint">{{ opcion.hint }}</small>
            </span>
            <i v-if="opcion.value === model" class="fa-solid fa-check"></i>
          </li>
          <li v-if="!visibles.length" class="select__vacio">Sin resultados para “{{ query }}”</li>
        </ul>
      </div>
    </BasePopover>
  </div>
</template>

<style scoped lang="scss">
.select {
  &__trigger {
    @include flex(row, center, space-between, 0.75rem);
    text-align: left;
    cursor: pointer;

    &--open {
      border-color: $accent;
      box-shadow: 0 0 0 3px rgba($accent, 0.15);

      .select__chevron {
        transform: rotate(180deg);
      }
    }
  }

  &__placeholder {
    color: $ink-muted;
  }

  &__chevron {
    font-size: 0.8rem;
    color: $ink-muted;
    transition: transform 0.3s $ease;
  }

  &__panel {
    @include flex(column, stretch, flex-start);
    min-height: 0;
    flex: 1;
  }

  &__search {
    @include flex(row, center, flex-start, 0.6rem);
    padding: 0.5rem 0.9rem;
    border-bottom: 1px solid $line;
    color: $ink-muted;

    // El foco ya lo marca el panel: sin borde ni anillo propio.
    input,
    input:focus,
    input:focus-visible {
      border: none;
      box-shadow: none;
      outline: none;
      padding: 0.55rem 0;
      background: transparent;
    }
  }

  &__list {
    list-style: none;
    max-height: 17rem;
    overflow-y: auto;
    padding: 0.35rem;
    outline: none;
    overscroll-behavior: contain;

    @include until('md') {
      max-height: none;
      flex: 1;
    }
  }

  &__option {
    @include flex(row, center, space-between, 0.75rem);
    min-height: 2.9rem;
    padding: 0.55rem 0.85rem;
    border-radius: $radius-sm;
    cursor: pointer;
    transition: background 0.15s ease;

    &--activa {
      background: $sand;
    }

    &--elegida {
      color: $accent-deep;
      font-weight: 600;
    }

    &--off {
      opacity: 0.4;
      cursor: not-allowed;
    }

    i {
      font-size: 0.85rem;
    }
  }

  &__texto small {
    display: block;
    font-size: $text-xs;
    font-weight: 400;
    color: $ink-muted;
  }

  &__vacio {
    padding: 1.2rem;
    text-align: center;
    font-size: $text-sm;
    color: $ink-muted;
  }
}
</style>
