<script setup lang="ts">
// Barra lateral del panel. En escritorio es fija y se puede plegar a solo iconos;
// en móvil la abre AdminLayout a pantalla completa con la misma navegación.
import { useRouter } from 'vue-router'
import { adminNav } from '@/config/admin'
import { site } from '@/config/site'
import { useUserStore } from '@/stores/user'

defineProps<{ plegada?: boolean; movil?: boolean }>()
const emit = defineEmits<{ navegar: []; plegar: [] }>()

const router = useRouter()
const userStore = useUserStore()

function salir() {
  userStore.clear()
  router.replace('/login')
}
</script>

<template>
  <aside class="side" :class="{ 'side--plegada': plegada, 'side--movil': movil }">
    <div class="side__brand">
      <span class="side__logo">{{ site.name.charAt(0) }}</span>
      <span class="side__name">{{ site.name }}</span>
      <button v-if="!movil" class="side__toggle" :aria-label="plegada ? 'Expandir menú' : 'Plegar menú'" @click="emit('plegar')">
        <i class="fa-solid fa-angles-left" aria-hidden="true"></i>
      </button>
    </div>

    <nav class="side__nav" aria-label="Administración">
      <div v-for="(bloque, b) in adminNav" :key="bloque.grupo" class="side__group">
        <p class="side__grupo">{{ bloque.grupo }}</p>
        <RouterLink
          v-for="(item, i) in bloque.items"
          :key="item.to"
          :to="item.to"
          class="side__link"
          :style="{ '--i': b * 4 + i }"
          :title="plegada ? item.label : undefined"
          exact-active-class="side__link--activo"
          @click="emit('navegar')"
        >
          <i :class="item.icon" aria-hidden="true"></i>
          <span>{{ item.label }}</span>
        </RouterLink>
      </div>
    </nav>

    <div class="side__foot">
      <RouterLink to="/" class="side__link" :title="plegada ? 'Ver sitio' : undefined">
        <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span>Ver sitio</span>
      </RouterLink>
      <div class="side__user">
        <span class="side__avatar">{{ (userStore.user?.name || userStore.user?.email || '?').charAt(0).toUpperCase() }}</span>
        <span class="side__who">
          <strong>{{ userStore.user?.name || 'Administrador' }}</strong>
          <small>{{ userStore.user?.email }}</small>
        </span>
        <button class="side__out" aria-label="Cerrar sesión" title="Cerrar sesión" @click="salir">
          <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.side {
  @include flex(column, stretch, flex-start);
  width: 100%;
  height: 100%;
  background: $ink;
  color: rgba($paper, 0.8);
  padding: 1rem 0.75rem;
  overflow: hidden auto;

  &__brand {
    @include flex(row, center, flex-start, 0.75rem);
    min-height: 3rem;
    padding: 0 0.4rem 1rem;
    border-bottom: 1px solid rgba($paper, 0.1);
  }

  &__logo {
    @include flex(row, center, center);
    flex-shrink: 0;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: $radius-sm;
    background: $accent;
    color: $surface;
    @include display($text-lg, 600);
  }

  &__name {
    @include display($text-lg, 600);
    color: $paper;
    white-space: nowrap;
    flex: 1;
  }

  &__toggle {
    @include flex(row, center, center);
    width: 2.25rem;
    height: 2.25rem;
    border-radius: $radius-sm;
    color: rgba($paper, 0.5);
    transition: transform 0.35s $ease, background 0.2s ease;

    @media (hover: hover) {
      &:hover {
        background: rgba($paper, 0.08);
        color: $paper;
      }
    }
  }

  &__nav {
    flex: 1;
    padding-top: 1rem;
  }

  &__group + &__group {
    margin-top: 1.25rem;
  }

  &__grupo {
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: rgba($paper, 0.4);
    padding: 0 0.85rem 0.5rem;
    white-space: nowrap;
  }

  &__link {
    @include flex(row, center, flex-start, 0.85rem);
    position: relative;
    min-height: 2.9rem;
    padding: 0 0.85rem;
    border-radius: $radius-sm;
    white-space: nowrap;
    transition: background 0.2s ease, color 0.2s ease;

    i {
      width: 1.25rem;
      text-align: center;
      flex-shrink: 0;
    }

    @media (hover: hover) {
      &:hover {
        background: rgba($paper, 0.06);
        color: $paper;
      }
    }

    &--activo {
      background: rgba($accent, 0.16);
      color: $paper;

      &::before {
        content: '';
        position: absolute;
        left: -0.75rem;
        top: 0.6rem;
        bottom: 0.6rem;
        width: 3px;
        border-radius: 0 3px 3px 0;
        background: $accent;
      }

      i {
        color: $accent;
      }
    }
  }

  &__foot {
    @include flex(column, stretch, flex-start, 0.5rem);
    padding-top: 1rem;
    border-top: 1px solid rgba($paper, 0.1);
  }

  &__user {
    @include flex(row, center, flex-start, 0.7rem);
    padding: 0.4rem;
  }

  &__avatar {
    @include flex(row, center, center);
    flex-shrink: 0;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 50%;
    background: rgba($paper, 0.12);
    color: $paper;
    font-weight: 600;
  }

  &__who {
    @include flex(column, flex-start, center);
    flex: 1;
    min-width: 0;
    line-height: 1.3;

    strong {
      color: $paper;
      font-size: $text-sm;
    }

    small {
      font-size: $text-xs;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__out {
    @include flex(row, center, center);
    width: 2.75rem;
    height: 2.75rem;
    border-radius: $radius-sm;
    color: rgba($paper, 0.6);

    &:active {
      background: rgba($paper, 0.1);
    }
  }

  // Plegada: solo iconos.
  &--plegada {
    .side__name,
    .side__grupo,
    .side__link span,
    .side__who,
    .side__out {
      display: none;
    }

    .side__brand {
      @include flex(column, center, flex-start, 0.75rem);
    }

    .side__toggle {
      transform: rotate(180deg);
    }

    .side__link {
      justify-content: center;
      padding: 0;
    }

    .side__user {
      justify-content: center;
    }
  }

  // Móvil: enlaces grandes que entran escalonados.
  &--movil {
    padding: 1.25rem 1.25rem calc(1.25rem + env(safe-area-inset-bottom));

    .side__link {
      min-height: 3.4rem;
      font-size: $text-lg;
    }
  }
}
</style>
