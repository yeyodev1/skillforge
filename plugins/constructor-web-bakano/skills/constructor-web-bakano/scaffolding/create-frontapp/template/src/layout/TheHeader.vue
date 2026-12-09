<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { site } from '@/config/site'
import { useUserStore } from '@/stores/user'
import { useBodyScroll } from '@/composables/useBodyScroll'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { useEnlaceActivo } from '@/composables/useEnlaceActivo'
import TheMenu from '@/layout/TheMenu.vue'

const route = useRoute()
const { esActivo } = useEnlaceActivo()
const userStore = useUserStore()
const menuOpen = ref(false)
const burger = ref<HTMLButtonElement | null>(null)

// Con más de 5 enlaces la barra horizontal se satura: el menú completo se usa también en escritorio.
const siempreMenu = site.nav.length > 5

function cerrar() {
  menuOpen.value = false
}

useBodyScroll(menuOpen)
useFocusTrap(menuOpen, () => [document.getElementById('menu-principal'), burger.value], cerrar)
watch(() => route.fullPath, cerrar)
</script>

<template>
  <header class="header" :class="{ 'header--menu': menuOpen }">
    <div class="header__inner">
      <RouterLink to="/" class="header__logo" @click="cerrar">{{ site.name }}</RouterLink>

      <nav v-if="!siempreMenu" class="header__nav" aria-label="Principal">
        <RouterLink
          v-for="link in site.nav"
          :key="link.to"
          :to="link.to"
          class="header__link"
          :class="{ 'is-active': esActivo(link.to) }"
          active-class=""
          exact-active-class=""
          :aria-current="esActivo(link.to) ? 'page' : undefined"
        >
          {{ link.label }}
        </RouterLink>
        <RouterLink v-if="userStore.isAdmin" to="/admin" class="header__link">Panel</RouterLink>
        <RouterLink v-if="userStore.isAuthenticated" to="/cuenta" class="header__link">Mi cuenta</RouterLink>
        <RouterLink v-else to="/login" class="btn btn--primary header__cta">Ingresar</RouterLink>
      </nav>

      <button
        ref="burger"
        class="header__burger"
        :class="{ 'header__burger--open': menuOpen, 'header__burger--siempre': siempreMenu }"
        :aria-label="menuOpen ? 'Cerrar menú' : 'Abrir menú'"
        :aria-expanded="menuOpen"
        aria-controls="menu-principal"
        @click="menuOpen = !menuOpen"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>
    </div>
  </header>

  <TheMenu :open="menuOpen" @close="cerrar" />
</template>

<style scoped lang="scss">
.header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba($paper, 0.9);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid $line;
  transition:
    background 0.4s ease,
    border-color 0.4s ease;

  // Con el menú abierto la barra queda encima del overlay, transparente y en claro.
  &--menu {
    z-index: 200;
    background: transparent;
    border-color: transparent;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;

    .header__logo {
      color: $paper;
    }
  }

  &__inner {
    @include container;
    @include flex(row, center, space-between, 1rem);
    min-height: 4rem;
  }

  &__logo {
    @include display($text-xl, 600);
    color: $ink;
    transition: color 0.4s ease;
  }

  &__nav {
    display: none;

    @include from('md') {
      @include flex(row, center, flex-end, 1.75rem);
    }
  }

  &__link {
    @include eyebrow;
    position: relative;
    color: $ink-soft;
    padding-block: 0.6rem;
    @include transition(color);

    // Subrayado que crece desde la izquierda.
    &::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0.2rem;
      height: 1.5px;
      background: $accent;
      transform: scaleX(0);
      transform-origin: left;
      transition: transform 0.35s $ease;
    }

    &.router-link-exact-active,
    &.is-active {
      color: $accent-deep;

      &::after {
        transform: scaleX(1);
      }
    }

    @media (hover: hover) {
      &:hover {
        color: $accent-deep;

        &::after {
          transform: scaleX(1);
        }
      }
    }
  }

  &__cta {
    padding: 0.6rem 1.3rem;
    font-size: $text-xs;
  }

  // Hamburguesa: tres líneas que se cruzan en X.
  &__burger {
    position: relative;
    width: 2.75rem;
    height: 2.75rem;
    margin-right: -0.5rem;
    color: $ink;
    transition: color 0.4s ease;

    @include from('md') {
      display: none;

      &--siempre {
        display: block;
      }
    }

    span {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 1.4rem;
      height: 2px;
      border-radius: 2px;
      background: currentColor;
      transition:
        transform 0.45s $ease,
        opacity 0.25s ease;

      &:nth-child(1) {
        transform: translate(-50%, calc(-50% - 7px));
      }

      &:nth-child(2) {
        transform: translate(-50%, -50%);
      }

      &:nth-child(3) {
        transform: translate(-50%, calc(-50% + 7px));
      }
    }

    &--open {
      color: $paper;

      span:nth-child(1) {
        transform: translate(-50%, -50%) rotate(45deg);
      }

      span:nth-child(2) {
        opacity: 0;
        transform: translate(-50%, -50%) scaleX(0.3);
      }

      span:nth-child(3) {
        transform: translate(-50%, -50%) rotate(-45deg);
      }
    }
  }
}
</style>
