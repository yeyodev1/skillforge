<script setup lang="ts">
// Reemplazo de <input type="date">: calendario propio con los estilos de la marca.
// Teclado: flechas mueven el día, Re Pág / Av Pág cambian de mes, Enter elige.
// El valor es texto `YYYY-MM-DD` (o '' si está vacío).
import { nextTick, ref, toRef, useId, watch } from 'vue'
import BasePopover from '@/components/ui/BasePopover.vue'
import {
  useCalendar, diasSemana, formatearFecha, fechaLarga, sumarDias, aIso, desdeIso,
} from '@/composables/useCalendar'

const props = withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    error?: string
    disabled?: boolean
    min?: string
    max?: string
    bloquear?: (iso: string) => boolean
  }>(),
  { label: '', placeholder: 'Elige una fecha', error: '', disabled: false, min: undefined, max: undefined, bloquear: undefined },
)
const model = defineModel<string>({ default: '' })

const id = useId()
const trigger = ref<HTMLButtonElement | null>(null)
const tabla = ref<HTMLElement | null>(null)
const abierto = ref(false)
const foco = ref('')

const { titulo, semanas, irA, mes, puedeAtras, puedeAdelante, bloqueado } = useCalendar({
  min: toRef(props, 'min'),
  max: toRef(props, 'max'),
  bloquear: toRef(props, 'bloquear'),
})

function cerrar(devolverFoco = true) {
  abierto.value = false
  if (devolverFoco) trigger.value?.focus()
}

function elegir(iso: string) {
  if (bloqueado(iso)) return
  model.value = iso
  cerrar()
}

async function enfocar(iso: string) {
  foco.value = iso
  irA(iso)
  await nextTick()
  tabla.value?.querySelector<HTMLElement>(`[data-iso="${iso}"]`)?.focus()
}

function alTeclear(e: KeyboardEvent) {
  const pasos: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
  if (e.key in pasos) {
    e.preventDefault()
    enfocar(sumarDias(foco.value, pasos[e.key]!))
  } else if (e.key === 'PageUp' || e.key === 'PageDown') {
    e.preventDefault()
    const f = desdeIso(foco.value) ?? new Date()
    f.setMonth(f.getMonth() + (e.key === 'PageUp' ? -1 : 1))
    enfocar(aIso(f))
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    elegir(foco.value)
  }
}

watch(abierto, (si) => {
  if (!si) return
  const inicio = model.value || aIso(new Date())
  irA(inicio)
  foco.value = inicio
  requestAnimationFrame(() => enfocar(inicio))
})
</script>

<template>
  <div class="field" :class="{ 'field--error': error, 'field--disabled': disabled }">
    <label v-if="label" :id="`${id}-label`" class="field__label" @click="trigger?.focus()">{{ label }}</label>
    <button
      ref="trigger"
      type="button"
      class="field__control date__trigger"
      :class="{ 'date__trigger--open': abierto }"
      aria-haspopup="dialog"
      :aria-expanded="abierto"
      :aria-labelledby="label ? `${id}-label` : undefined"
      :aria-invalid="!!error"
      :disabled="disabled"
      @click="abierto ? cerrar() : (abierto = true)"
    >
      <span :class="{ 'date__placeholder': !model }">{{ model ? formatearFecha(model) : placeholder }}</span>
      <i class="fa-regular fa-calendar" aria-hidden="true"></i>
    </button>
    <Transition name="rise">
      <p v-if="error" class="field__error"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> {{ error }}</p>
    </Transition>

    <BasePopover :open="abierto" :anchor="trigger" :title="label || placeholder" :min-width="340" @close="cerrar(false)">
      <div class="date" role="dialog" :aria-label="label || placeholder">
        <div class="date__head">
          <button type="button" class="date__nav" aria-label="Mes anterior" :disabled="!puedeAtras" @click="mes(-1)">
            <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
          </button>
          <Transition name="fade" mode="out-in">
            <p :key="titulo" class="date__title" aria-live="polite">{{ titulo }}</p>
          </Transition>
          <button type="button" class="date__nav" aria-label="Mes siguiente" :disabled="!puedeAdelante" @click="mes(1)">
            <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
          </button>
        </div>

        <div class="date__week" aria-hidden="true">
          <span v-for="d in diasSemana" :key="d">{{ d }}</span>
        </div>

        <div ref="tabla" class="date__days" role="grid" @keydown="alTeclear">
          <div v-for="(semana, s) in semanas" :key="s" class="date__row" role="row">
            <button
              v-for="dia in semana"
              :key="dia.iso"
              type="button"
              role="gridcell"
              class="date__day"
              :class="{
                'date__day--fuera': !dia.delMes,
                'date__day--hoy': dia.hoy,
                'date__day--elegido': dia.iso === model,
              }"
              :data-iso="dia.iso"
              :tabindex="dia.iso === foco ? 0 : -1"
              :disabled="dia.bloqueado"
              :aria-label="fechaLarga(dia.iso)"
              :aria-selected="dia.iso === model"
              @click="elegir(dia.iso)"
            >
              {{ dia.dia }}
            </button>
          </div>
        </div>

        <div class="date__foot">
          <button type="button" class="date__link" @click="enfocar(aIso(new Date()))">Hoy</button>
          <button v-if="model" type="button" class="date__link" @click="((model = ''), cerrar())">Borrar</button>
        </div>
      </div>
    </BasePopover>
  </div>
</template>

<style scoped lang="scss">
.date {
  padding: 0.9rem 0.9rem 0.6rem;

  &__trigger {
    @include flex(row, center, space-between, 0.75rem);
    text-align: left;
    cursor: pointer;

    i {
      color: $ink-muted;
    }

    &--open {
      border-color: $accent;
      box-shadow: 0 0 0 3px rgba($accent, 0.15);
    }
  }

  &__placeholder {
    color: $ink-muted;
  }

  &__head {
    @include flex(row, center, space-between, 0.5rem);
    margin-bottom: 0.6rem;
  }

  &__title {
    @include display($text-lg, 600);
    white-space: nowrap;
  }

  &__nav {
    @include flex(row, center, center);
    width: 2.75rem;
    height: 2.75rem;
    border-radius: $radius-pill;
    color: $ink-soft;
    @include transition(background);

    &:disabled {
      opacity: 0.3;
    }

    @media (hover: hover) {
      &:hover:not(:disabled) {
        background: $sand;
      }
    }
  }

  &__week,
  &__row {
    @include flex(row, center, space-between);

    > * {
      flex: 1 1 0;
      min-width: 0;
      text-align: center;
    }
  }

  &__week {
    font-size: $text-xs;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: $ink-muted;
    padding-bottom: 0.35rem;
  }

  &__day {
    aspect-ratio: 1;
    max-height: 2.9rem;
    margin: 1px;
    border-radius: $radius-pill;
    font-size: $text-sm;
    font-variant-numeric: tabular-nums;
    transition:
      background 0.15s ease,
      color 0.15s ease,
      transform 0.15s ease;

    @media (hover: hover) {
      &:hover:not(:disabled):not(.date__day--elegido) {
        background: $sand;
      }
    }

    &:active:not(:disabled) {
      transform: scale(0.92);
    }

    &--fuera {
      color: $ink-muted;
      opacity: 0.55;
    }

    &--hoy {
      box-shadow: inset 0 0 0 1.5px $accent;
    }

    &--elegido {
      background: $accent;
      color: $surface;
      font-weight: 600;
    }

    &:disabled {
      opacity: 0.25;
      text-decoration: line-through;
      cursor: not-allowed;
    }
  }

  &__foot {
    @include flex(row, center, space-between);
    border-top: 1px solid $line;
    margin-top: 0.5rem;
    padding-top: 0.25rem;
  }

  &__link {
    min-height: 2.75rem;
    padding-inline: 0.5rem;
    font-size: $text-sm;
    font-weight: 600;
    color: $accent-deep;
  }
}
</style>
