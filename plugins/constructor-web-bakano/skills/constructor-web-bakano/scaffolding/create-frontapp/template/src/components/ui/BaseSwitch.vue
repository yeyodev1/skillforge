<script setup lang="ts">
// Interruptor on/off. Igual que BaseCheckbox, conserva el input nativo oculto.
const model = defineModel<boolean>({ default: false })
defineProps<{ disabled?: boolean }>()
</script>

<template>
  <label class="switch" :class="{ 'switch--off': disabled }">
    <span class="switch__label"><slot /></span>
    <input v-model="model" type="checkbox" role="switch" class="visually-hidden" :disabled="disabled" />
    <span class="switch__track" aria-hidden="true"><span class="switch__thumb"></span></span>
  </label>
</template>

<style scoped lang="scss">
.switch {
  @include flex(row, center, space-between, 1rem);
  min-height: 2.75rem;
  margin: 0;
  font-size: $text-base;
  font-weight: 400;
  color: $ink;
  cursor: pointer;

  &--off {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &__track {
    position: relative;
    flex-shrink: 0;
    width: 3rem;
    height: 1.75rem;
    border-radius: $radius-pill;
    background: $line;
    transition: background 0.25s ease;
  }

  &__thumb {
    position: absolute;
    top: 0.2rem;
    left: 0.2rem;
    width: 1.35rem;
    height: 1.35rem;
    border-radius: 50%;
    background: $surface;
    box-shadow: $shadow-sm;
    transition: transform 0.3s $ease;
  }

  &:active &__thumb {
    width: 1.6rem;
  }

  input:checked + &__track {
    background: $accent;

    .switch__thumb {
      transform: translateX(1.25rem);
    }
  }

  input:checked + &__track:active .switch__thumb,
  &:active input:checked + .switch__track .switch__thumb {
    transform: translateX(1rem);
  }

  input:focus-visible + &__track {
    outline: 2px solid $accent;
    outline-offset: 2px;
  }
}
</style>
