import { useRoute } from 'vue-router'

// RouterLink ignora el hash al marcar el enlace activo, así que en la portada
// "/", "/#nosotros" y "/#contacto" salían activos los tres a la vez. Aquí el
// hash sí cuenta: "/" solo está activo sin hash y "/#x" solo con ese hash.
export function useEnlaceActivo() {
  const route = useRoute()

  function esActivo(to: string) {
    const [ruta = '/', hash = ''] = to.split('#')
    if (route.path !== ruta) return false
    return hash ? route.hash === `#${hash}` : !route.hash
  }

  return { esActivo }
}
