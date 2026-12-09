<script setup lang="ts">
// Checkbox con los estilos de la marca. El <input> nativo sigue ahí (oculto a la
// vista, no al lector de pantalla), así que teclado y formularios funcionan igual.
const model = defineModel<boolean>({ default: false })
defineProps<{ disabled?: boolean }>()
</script>

<template>
  <label class="check" :class="{ 'check--off': disabled }">
    <input v-model="model" type="checkbox" class="visually-hidden" :disabled="disabled" />
    <span class="check__box" aria-hidden="true">
      <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
    </span>
    <span class="check__label"><slot /></span>
  </label>
</template>

<style scoped lang="scss">
.check {
  @include flex(row, flex-start, flex-start, 0.75rem);
  min-height: 2.75rem;
  padding-block: 0.55rem;
  margin: 0;
  font-size: $text-base;
  font-weight: 400;
  color: $ink;
  cursor: pointer;

  &--off {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &__box {
    @include flex(row, center, center);
    flex-shrink: 0;
    width: 1.35rem;
    height: 1.35rem;
    margin-top: 0.1rem;
    border: 1.5px solid $ink-muted;
    border-radius: 6px;
    background: $surface;
    transition:
      background 0.2s ease,
      border-color 0.2s ease,
      transform 0.15s ease;

    svg {
      width: 0.95rem;
      fill: none;
      stroke: $surface;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 16;
      stroke-dashoffset: 16;
      transition: stroke-dashoffset 0.3s $ease;
    }
  }

  &:active &__box {
    transform: scale(0.9);
  }

  input:checked + &__box {
    background: $accent;
    border-color: $accent;

    svg {
      stroke-dashoffset: 0;
    }
  }

  input:focus-visible + &__box {
    outline: 2px solid $accent;
    outline-offset: 2px;
  }
}
</style>
