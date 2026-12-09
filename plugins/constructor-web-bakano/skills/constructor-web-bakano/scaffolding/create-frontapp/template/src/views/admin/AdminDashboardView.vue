<script setup lang="ts">
// Resumen del panel. Patrón de toda vista con datos: skeleton mientras carga,
// estado de error con reintentar, y el contenido real con la misma forma.
import { onMounted, ref } from 'vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

interface Metrica {
  label: string
  valor: string
  icono: string
}

const cargando = ref(true)
const error = ref('')
const metricas = ref<Metrica[]>([])

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    // Reemplazar por el servicio real, ej: metricas.value = await adminService.resumen()
    await new Promise((r) => setTimeout(r, 900))
    metricas.value = [
      { label: 'Ventas del mes', valor: '$0', icono: 'fa-solid fa-sack-dollar' },
      { label: 'Órdenes', valor: '0', icono: 'fa-solid fa-receipt' },
      { label: 'Alumnos activos', valor: '0', icono: 'fa-solid fa-user-graduate' },
      { label: 'Productos', valor: '0', icono: 'fa-solid fa-box' },
    ]
  } catch (e) {
    error.value = (e as { message?: string }).message || 'No se pudo cargar el resumen'
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
</script>

<template>
  <section class="dash">
    <div v-if="error" class="dash__error">
      <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
      <p>{{ error }}</p>
      <button class="btn btn--ghost" @click="cargar">Reintentar</button>
    </div>

    <div v-else class="dash__stats">
      <template v-if="cargando">
        <article v-for="n in 4" :key="n" class="stat">
          <BaseSkeleton variant="circle" width="2.75rem" />
          <BaseSkeleton width="55%" height="0.8rem" />
          <BaseSkeleton width="35%" height="1.8rem" />
        </article>
      </template>
      <TransitionGroup v-else name="rise" appear>
        <article v-for="(m, i) in metricas" :key="m.label" class="stat" :style="{ transitionDelay: `${i * 60}ms` }">
          <span class="stat__icon"><i :class="m.icono" aria-hidden="true"></i></span>
          <p class="stat__label">{{ m.label }}</p>
          <p class="stat__valor">{{ m.valor }}</p>
        </article>
      </TransitionGroup>
    </div>
  </section>
</template>

<style scoped lang="scss">
.dash {
  &__stats {
    @include flex-cards(220px, 1rem);
  }

  &__error {
    @include card;
    @include flex(column, center, center, 0.75rem);
    padding: 2.5rem 1.5rem;
    text-align: center;
    color: $ink-soft;

    i {
      font-size: 1.6rem;
      color: $danger;
    }
  }
}

.stat {
  @include card;
  @include flex(column, flex-start, flex-start, 0.6rem);
  min-height: 9.5rem;
  padding: 1.25rem;

  &__icon {
    @include flex(row, center, center);
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 50%;
    background: $accent-soft;
    color: $accent-deep;
  }

  &__label {
    font-size: $text-sm;
    color: $ink-soft;
  }

  &__valor {
    @include display($display-sm, 600);
    font-variant-numeric: tabular-nums;
  }
}
</style>
