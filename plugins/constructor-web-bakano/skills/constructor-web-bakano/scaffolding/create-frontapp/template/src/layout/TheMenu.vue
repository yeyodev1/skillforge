<script setup lang="ts">
// Menú a pantalla completa. Entra con un círculo que se expande desde la
// hamburguesa y los enlaces suben escalonados; sale en orden inverso y más rápido.
// Todo con CSS: funciona igual con o sin GSAP, y respeta "reducir movimiento".
import { site } from '@/config/site'
import { useUserStore } from '@/stores/user'
import { useEnlaceActivo } from '@/composables/useEnlaceActivo'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const userStore = useUserStore()
const { esActivo } = useEnlaceActivo()

const redes = Object.entries(site.social).filter(([, url]) => url) as Array<[string, string]>
const iconoRed: Record<string, string> = {
  instagram: 'fa-brands fa-instagram',
  facebook: 'fa-brands fa-facebook-f',
  tiktok: 'fa-brands fa-tiktok',
}
</script>

<template>
  <Teleport to="body">
    <Transition name="menu">
      <div v-if="open" id="menu-principal" class="menu" role="dialog" aria-modal="true" aria-label="Menú">
        <nav class="menu__nav">
          <RouterLink
            v-for="(link, i) in site.nav"
            :key="link.to"
            :to="link.to"
            class="menu__link"
            :class="{ 'is-active': esActivo(link.to) }"
            active-class=""
            exact-active-class=""
            :aria-current="esActivo(link.to) ? 'page' : undefined"
            :style="{ '--i': i }"
            @click="emit('close')"
          >
            <span class="menu__index">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="menu__label">{{ link.label }}</span>
          </RouterLink>
        </nav>

        <div class="menu__footer" :style="{ '--i': site.nav.length }">
          <RouterLink
            :to="userStore.isAuthenticated ? '/cuenta' : '/login'"
            class="btn btn--primary menu__cta"
            @click="emit('close')"
          >
            {{ userStore.isAuthenticated ? 'Mi cuenta' : 'Ingresar' }}
          </RouterLink>
          <a :href="`mailto:${site.email}`" class="menu__mail">{{ site.email }}</a>
          <div v-if="redes.length" class="menu__social">
            <a
              v-for="[red, url] in redes"
              :key="red"
              :href="url"
              target="_blank"
              rel="noopener"
              :aria-label="red"
            >
              <i :class="iconoRed[red]" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.menu {
  position: fixed;
  inset: 0;
  z-index: 190;
  height: 100dvh;
  background: $ink;
  color: $paper;
  @include flex(column, stretch, space-between, $space-lg);
  padding: 6.5rem 1.5rem calc(2rem + env(safe-area-inset-bottom));
  overflow-y: auto;
  // El círculo nace donde está la hamburguesa (arriba a la derecha).
  clip-path: circle(150% at calc(100% - 2.6rem) 2.2rem);

  @include from('md') {
    padding-inline: 3rem;
  }

  &__nav {
    @include flex(column, flex-start, flex-start, 0.25rem);
  }

  &__link {
    @include flex(row, baseline, flex-start, 1rem);
    padding-block: 0.35rem;
    color: rgba($paper, 0.92);
    @include transition(color);

    &.is-active {
      color: $accent;
    }

    @media (hover: hover) {
      &:hover {
        color: $accent;

        .menu__label {
          transform: translateX(0.4rem);
        }
      }
    }
  }

  &__index {
    font-size: $text-xs;
    letter-spacing: 0.2em;
    color: rgba($paper, 0.45);
  }

  &__label {
    @include display($display-md, 500);
    display: inline-block;
    transition: transform 0.35s $ease;
  }

  &__footer {
    @include flex(column, flex-start, flex-start, 1rem);
    padding-top: $space-md;
    border-top: 1px solid rgba($paper, 0.14);
  }

  &__cta {
    width: 100%;
    min-height: 3rem;

    @include from('sm') {
      width: auto;
    }
  }

  &__mail {
    font-size: $text-sm;
    color: rgba($paper, 0.7);
  }

  &__social {
    @include flex(row, center, flex-start, 0.6rem);

    a {
      @include flex(row, center, center);
      width: 2.75rem;
      height: 2.75rem;
      border-radius: $radius-pill;
      border: 1px solid rgba($paper, 0.2);
      @include transition;

      @media (hover: hover) {
        &:hover {
          background: $accent;
          border-color: $accent;
        }
      }
    }
  }
}

// Entrada: círculo que se expande + enlaces escalonados.
.menu-enter-active {
  transition: clip-path 0.7s $ease;

  .menu__link,
  .menu__footer {
    transition:
      opacity 0.5s ease,
      transform 0.6s $ease;
    transition-delay: calc(0.18s + var(--i) * 0.06s);
  }
}

// Salida: más corta, todo a la vez.
.menu-leave-active {
  transition: clip-path 0.45s cubic-bezier(0.7, 0, 0.84, 0);

  .menu__link,
  .menu__footer {
    transition:
      opacity 0.2s ease,
      transform 0.3s ease;
  }
}

.menu-enter-from,
.menu-leave-to {
  clip-path: circle(0% at calc(100% - 2.6rem) 2.2rem);

  .menu__link,
  .menu__footer {
    opacity: 0;
    transform: translateY(1.5rem);
  }
}

@include reduced-motion {
  .menu-enter-from,
  .menu-leave-to {
    clip-path: circle(150% at calc(100% - 2.6rem) 2.2rem);
    opacity: 0;
  }
}
</style>
