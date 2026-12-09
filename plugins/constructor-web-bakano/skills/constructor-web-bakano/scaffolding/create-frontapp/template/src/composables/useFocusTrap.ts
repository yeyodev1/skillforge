import { onUnmounted, watch, type Ref } from 'vue'

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Mientras `activo` sea true, Tab y Shift+Tab giran solo dentro de los
 * contenedores dados (menú, modal, hoja inferior) y Escape llama a `alEscapar`.
 * Al activarse, el foco va al primer elemento; al desactivarse vuelve al que
 * lo tenía antes de abrir.
 */
export function useFocusTrap(
  activo: Ref<boolean>,
  contenedores: () => Array<HTMLElement | null | undefined>,
  alEscapar?: () => void,
) {
  let previo: HTMLElement | null = null

  const enfocables = () =>
    contenedores()
      .filter((el): el is HTMLElement => !!el)
      .flatMap((el) => Array.from(el.querySelectorAll<HTMLElement>(ENFOCABLES)))
      .filter((el) => el.offsetParent !== null || el === document.activeElement)

  function alTeclear(e: KeyboardEvent) {
    if (e.key === 'Escape' && alEscapar) {
      e.preventDefault()
      alEscapar()
      return
    }
    if (e.key !== 'Tab') return
    const lista = enfocables()
    if (!lista.length) return
    const primero = lista[0]!
    const ultimo = lista[lista.length - 1]!
    const actual = document.activeElement as HTMLElement | null
    const dentro = actual ? lista.includes(actual) : false
    if (e.shiftKey && (actual === primero || !dentro)) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && (actual === ultimo || !dentro)) {
      e.preventDefault()
      primero.focus()
    }
  }

  function soltar() {
    document.removeEventListener('keydown', alTeclear)
  }

  watch(activo, (abierto) => {
    if (abierto) {
      previo = document.activeElement as HTMLElement | null
      document.addEventListener('keydown', alTeclear)
      // Espera a que el contenido exista (Teleport + Transition) antes de enfocar.
      requestAnimationFrame(() => requestAnimationFrame(() => enfocables()[0]?.focus()))
    } else {
      soltar()
      previo?.focus?.()
      previo = null
    }
  })

  onUnmounted(soltar)
}
