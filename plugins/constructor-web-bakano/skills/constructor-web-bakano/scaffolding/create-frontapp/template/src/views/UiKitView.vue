<script setup lang="ts">
// Muestrario de componentes. Solo existe en desarrollo (ver router): sirve para
// revisar la marca a 360 px y como referencia de uso. No se despliega.
import { onMounted, ref } from 'vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseDatePicker from '@/components/ui/BaseDatePicker.vue'
import BaseTimePicker from '@/components/ui/BaseTimePicker.vue'
import BaseCheckbox from '@/components/ui/BaseCheckbox.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import { aIso } from '@/composables/useCalendar'

const plan = ref<string | null>(null)
const pais = ref<string | null>(null)
const fecha = ref('')
const hora = ref<string | null>(null)
const acepto = ref(false)
const avisos = ref(true)
const cargando = ref(true)

const planes = [
  { value: 'basico', label: 'Básico', hint: '$19 al mes' },
  { value: 'pro', label: 'Pro', hint: '$49 al mes' },
  { value: 'empresa', label: 'Empresa', hint: 'A medida', disabled: true },
]
const paises = ['Argentina', 'Bolivia', 'Chile', 'Colombia', 'Costa Rica', 'Ecuador', 'El Salvador', 'España',
  'Guatemala', 'México', 'Panamá', 'Paraguay', 'Perú', 'Uruguay', 'Venezuela'].map((p) => ({ value: p, label: p }))
const hoy = aIso(new Date())
const domingo = (iso: string) => new Date(`${iso}T12:00`).getDay() === 0

function recargar() {
  cargando.value = true
  setTimeout(() => (cargando.value = false), 1800)
}

onMounted(recargar)
</script>

<template>
  <section class="kit">
    <p class="kit__eyebrow">Solo en desarrollo</p>
    <h1 class="kit__title">Componentes</h1>

    <div class="kit__form">
      <BaseSelect v-model="plan" :options="planes" label="Plan" />
      <BaseSelect v-model="pais" :options="paises" label="País" placeholder="Busca tu país" />
      <BaseDatePicker v-model="fecha" label="Fecha de la cita" :min="hoy" :bloquear="domingo" />
      <BaseTimePicker v-model="hora" label="Hora" />
      <BaseSelect :model-value="null" :options="planes" label="Con error" error="Elige un plan para seguir" />
      <BaseSwitch v-model="avisos">Recibir avisos por correo</BaseSwitch>
      <BaseCheckbox v-model="acepto">Acepto los términos y la política de privacidad</BaseCheckbox>
    </div>

    <h2 class="kit__subtitle">Skeleton</h2>
    <button class="btn btn--ghost kit__reload" @click="recargar">Recargar</button>
    <div class="kit__cards">
      <article v-for="n in 3" :key="n" class="kit__card">
        <template v-if="cargando">
          <BaseSkeleton height="160px" />
          <BaseSkeleton variant="text" :lines="2" />
          <BaseSkeleton width="40%" height="2.6rem" radius="999px" />
        </template>
        <Transition v-else name="fade" appear>
          <div class="kit__real">
            <div class="kit__img"></div>
            <h3>Curso {{ n }}</h3>
            <p>Contenido real que llega del API con la misma forma que su skeleton.</p>
            <button class="btn btn--primary">Ver curso</button>
          </div>
        </Transition>
      </article>
    </div>
  </section>
</template>

<style scoped lang="scss">
.kit {
  @include container(960px);
  @include flex(column, stretch, flex-start, $space-md);
  padding-block: $space-xl;

  &__eyebrow {
    @include eyebrow;
  }

  &__title {
    @include display($display-md);
  }

  &__subtitle {
    @include display($display-sm);
    margin-top: $space-lg;
  }

  &__form {
    @include flex-cards(280px, 1.25rem);
    align-items: flex-start;
  }

  &__reload {
    align-self: flex-start;
  }

  &__cards {
    @include flex-cards(260px, 1.25rem);
  }

  &__card {
    @include card;
    @include flex(column, stretch, flex-start, 0.9rem);
    padding: 1rem;
    min-height: 340px;
  }

  &__real {
    @include flex(column, flex-start, flex-start, 0.9rem);

    p {
      font-size: $text-sm;
      color: $ink-soft;
    }
  }

  &__img {
    width: 100%;
    height: 160px;
    border-radius: 14px;
    background: linear-gradient(135deg, $accent-soft, $sand);
  }
}
</style>
