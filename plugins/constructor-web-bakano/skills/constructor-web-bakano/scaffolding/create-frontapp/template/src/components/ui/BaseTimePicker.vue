<script setup lang="ts">
// Reemplazo de <input type="time">: un BaseSelect con las horas en pasos fijos.
// Valor `HH:mm` en 24 h; se muestra en formato de 12 h para que se lea natural.
import { computed } from 'vue'
import BaseSelect, { type SelectOption } from '@/components/ui/BaseSelect.vue'

const props = withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    error?: string
    disabled?: boolean
    desde?: string
    hasta?: string
    paso?: number
  }>(),
  { label: '', placeholder: 'Elige una hora', error: '', disabled: false, desde: '07:00', hasta: '21:00', paso: 30 },
)
const model = defineModel<string | null>({ default: null })

const aMinutos = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  return h * 60 + m
}

const opciones = computed<Array<SelectOption<string>>>(() => {
  const lista: Array<SelectOption<string>> = []
  for (let t = aMinutos(props.desde); t <= aMinutos(props.hasta); t += props.paso) {
    const h = Math.floor(t / 60)
    const m = t % 60
    const valor = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    const h12 = h % 12 || 12
    lista.push({ value: valor, label: `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}` })
  }
  return lista
})
</script>

<template>
  <BaseSelect
    v-model="model"
    :options="opciones"
    :label="label"
    :placeholder="placeholder"
    :error="error"
    :disabled="disabled"
    :searchable="false"
  />
</template>
