import { onMounted, onUnmounted, ref } from 'vue'

/**
 * `true` mientras la media query se cumpla. Sirve para decidir en JS lo que CSS
 * no puede: por ejemplo, abrir un panel como hoja inferior en móvil y como
 * popover anclado en escritorio.
 *
 *   const esMovil = useMediaQuery('(max-width: 767px)')
 */
export function useMediaQuery(query: string) {
  const coincide = ref(typeof window !== 'undefined' && window.matchMedia(query).matches)
  let mql: MediaQueryList | null = null
  const actualizar = (e: MediaQueryListEvent) => (coincide.value = e.matches)

  onMounted(() => {
    mql = window.matchMedia(query)
    coincide.value = mql.matches
    mql.addEventListener('change', actualizar)
  })

  onUnmounted(() => mql?.removeEventListener('change', actualizar))

  return coincide
}
