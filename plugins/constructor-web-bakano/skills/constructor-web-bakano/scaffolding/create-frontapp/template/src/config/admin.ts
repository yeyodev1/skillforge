/**
 * Navegación del panel de administración. Cada módulo nuevo (productos, órdenes,
 * alumnos…) se agrega aquí y en las rutas hijas de /admin en el router.
 */
export interface AdminNavItem {
  label: string
  to: string
  icon: string
}

export const adminNav: Array<{ grupo: string; items: AdminNavItem[] }> = [
  {
    grupo: 'General',
    items: [{ label: 'Resumen', to: '/admin', icon: 'fa-solid fa-chart-simple' }],
  },
]
