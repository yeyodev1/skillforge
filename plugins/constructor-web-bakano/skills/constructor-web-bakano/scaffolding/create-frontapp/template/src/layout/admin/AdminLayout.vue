<script setup lang="ts">
// Esqueleto de todo el panel de administración: sidebar + barra superior + contenido.
// Escritorio: sidebar fijo, plegable a iconos (se recuerda la preferencia).
// Móvil: barra superior con hamburguesa que abre el sidebar a pantalla completa.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminSidebar from '@/layout/admin/AdminSidebar.vue'
import { useBodyScroll } from '@/composables/useBodyScroll'
import { useFocusTrap } from '@/composables/useFocusTrap'

const CLAVE = 'admin_sidebar_plegada'
const route = useRoute()
const plegada = ref(localStorage.getItem(CLAVE) === '1')
const abierto = ref(false)
const panel = ref<HTMLElement | null>(null)
const titulo = computed(() => (route.meta.title as string) || 'Panel')

function plegar() {
  plegada.value = !plegada.value
  localStorage.setItem(CLAVE, plegada.value ? '1' : '0')
}

const cerrar = () => (abierto.value = false)
useBodyScroll(abierto)
useFocusTrap(abierto, () => [panel.value], cerrar)
watch(() => route.fullPath, cerrar)
</script>

<template>
  <div class="admin" :class="{ 'admin--plegada': plegada }">
    <div class="admin__side">
      <AdminSidebar :plegada="plegada" @plegar="plegar" />
    </div>

    <div class="admin__body">
      <header class="admin__top">
        <button class="admin__burger" aria-label="Abrir menú" :aria-expanded="abierto" @click="abierto = true">
          <i class="fa-solid fa-bars" aria-hidden="true"></i>
        </button>
        <Transition name="fade" mode="out-in">
          <h1 :key="titulo" class="admin__title">{{ titulo }}</h1>
        </Transition>
        <div id="admin-acciones" class="admin__actions"></div>
      </header>

      <main class="admin__main">
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </main>
    </div>

    <Teleport to="body">
      <Transition name="drawer">
        <div v-if="abierto" ref="panel" class="drawer" role="dialog" aria-modal="true" aria-label="Menú del panel">
          <button class="drawer__close" aria-label="Cerrar menú" @click="cerrar">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
          <AdminSidebar movil @navegar="cerrar" />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
$ancho: 264px;
$ancho-plegada: 80px;

.admin {
  min-height: 100dvh;
  background: $paper;

  &__side {
    display: none;

    @include from('lg') {
      display: block;
      position: fixed;
      inset: 0 auto 0 0;
      width: $ancho;
      z-index: 50;
      transition: width 0.35s $ease;
    }
  }

  &__body {
    @include flex(column, stretch, flex-start);
    min-height: 100dvh;
    min-width: 0;

    @include from('lg') {
      margin-left: $ancho;
      transition: margin-left 0.35s $ease;
    }
  }

  &--plegada &__side {
    width: $ancho-plegada;
  }

  &--plegada &__body {
    @include from('lg') {
      margin-left: $ancho-plegada;
    }
  }

  &__top {
    @include flex(row, center, flex-start, 0.75rem);
    position: sticky;
    top: 0;
    z-index: 40;
    min-height: 4rem;
    padding: 0.5rem 1rem;
    background: rgba($paper, 0.9);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid $line;

    @include from('md') {
      padding-inline: 2rem;
    }
  }

  &__burger {
    @include flex(row, center, center);
    width: 2.75rem;
    height: 2.75rem;
    margin-left: -0.5rem;
    border-radius: $radius-sm;
    font-size: 1.15rem;

    &:active {
      background: $sand;
    }

    @include from('lg') {
      display: none;
    }
  }

  &__title {
    @include display($text-xl, 600);
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__actions {
    @include flex(row, center, flex-end, 0.5rem);
  }

  &__main {
    flex: 1;
    width: 100%;
    max-width: 1280px;
    margin-inline: auto;
    padding: 1.25rem 1rem 3rem;

    @include from('md') {
      padding: 2rem 2rem 4rem;
    }
  }
}

.drawer {
  position: fixed;
  inset: 0;
  z-index: 250;
  height: 100dvh;

  &__close {
    @include flex(row, center, center);
    position: absolute;
    top: 1.1rem;
    right: 1rem;
    z-index: 1;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: $radius-pill;
    color: $paper;
    font-size: 1.25rem;
    background: rgba($paper, 0.08);
  }
}

.drawer-enter-active {
  transition: transform 0.5s $ease;

  :deep(.side__link) {
    transition:
      opacity 0.4s ease,
      transform 0.5s $ease;
    transition-delay: calc(0.15s + var(--i, 0) * 0.05s);
  }
}

.drawer-leave-active {
  transition: transform 0.3s cubic-bezier(0.7, 0, 0.84, 0);
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(-100%);
}

.drawer-enter-from :deep(.side__link) {
  opacity: 0;
  transform: translateX(-1rem);
}
</style>
