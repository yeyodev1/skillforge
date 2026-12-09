<script setup lang="ts">
// Bloque de carga con brillo. Se arma con la forma exacta del contenido real
// (mismo alto, ancho y radio) para que nada salte cuando llegan los datos.
//   <BaseSkeleton variant="rect" height="180px" />
//   <BaseSkeleton variant="text" :lines="3" />
//   <BaseSkeleton variant="circle" width="48px" />
withDefaults(
  defineProps<{
    variant?: 'text' | 'rect' | 'circle'
    width?: string
    height?: string
    radius?: string
    lines?: number
  }>(),
  { variant: 'rect', width: '100%', height: undefined, radius: undefined, lines: 1 },
)
</script>

<template>
  <span v-if="variant === 'text'" class="skeleton-text" aria-hidden="true">
    <span
      v-for="n in lines"
      :key="n"
      class="skeleton"
      :style="{ width: n === lines && lines > 1 ? '62%' : width, height: height ?? '0.9em', borderRadius: radius ?? '6px' }"
    ></span>
  </span>
  <span
    v-else
    class="skeleton"
    aria-hidden="true"
    :style="{
      width,
      height: variant === 'circle' ? width : (height ?? '1rem'),
      borderRadius: variant === 'circle' ? '50%' : (radius ?? '14px'),
    }"
  ></span>
</template>

<style scoped lang="scss">
.skeleton {
  display: block;
  flex-shrink: 0;
  background: linear-gradient(100deg, $sand 30%, lighten($sand, 4%) 50%, $sand 70%);
  background-size: 300% 100%;
  animation: brillo 1.4s ease-in-out infinite;

  @include reduced-motion {
    animation: none;
  }
}

.skeleton-text {
  @include flex(column, stretch, flex-start, 0.55em);
  width: 100%;
}

@keyframes brillo {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0 0;
  }
}
</style>
