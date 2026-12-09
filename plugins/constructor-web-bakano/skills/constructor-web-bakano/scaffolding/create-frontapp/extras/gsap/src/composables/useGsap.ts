import { onMounted, onUnmounted, type Ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Animaciones GSAP atadas al ciclo de vida del componente.
 *
 * Todo lo que se cree dentro de `setup` (tweens, timelines, ScrollTriggers)
 * queda en un `gsap.matchMedia` limitado al elemento raíz: los selectores
 * ('.card', '.hero__title') solo encuentran hijos de ese elemento, y al
 * desmontar se revierte todo — sin ScrollTriggers huérfanos al cambiar de ruta.
 *
 * Si la persona pidió menos movimiento en su sistema, `setup` no corre y la
 * página queda en su estado final: nunca escondas contenido con CSS esperando
 * que GSAP lo muestre, anima con `from` / `fromTo`.
 *
 * Uso:
 *   const raiz = ref<HTMLElement | null>(null)
 *   useGsap(raiz, () => {
 *     gsap.from('.hero__title', { y: 40, opacity: 0, duration: 0.8 })
 *     gsap.from('.feature', {
 *       y: 30, opacity: 0, stagger: 0.12,
 *       scrollTrigger: { trigger: '.features', start: 'top 80%' },
 *     })
 *   })
 */

gsap.registerPlugin(ScrollTrigger)

export function useGsap(raiz: Ref<HTMLElement | null>, setup: () => void) {
  let mm: gsap.MatchMedia | null = null

  onMounted(() => {
    if (!raiz.value) return
    mm = gsap.matchMedia(raiz.value)
    mm.add('(prefers-reduced-motion: no-preference)', setup)
  })

  onUnmounted(() => {
    mm?.revert()
    mm = null
  })
}

export { gsap, ScrollTrigger }
