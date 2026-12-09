import { computed, ref, type Ref } from 'vue'

/**
 * Lógica del calendario de BaseDatePicker, sin nada de UI.
 * Las fechas viajan como texto `YYYY-MM-DD` en hora local: así lo que se ve es
 * lo que se guarda, sin corrimientos de un día por zona horaria.
 */

export interface DiaCalendario {
  iso: string
  dia: number
  delMes: boolean
  hoy: boolean
  bloqueado: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

export function aIso(fecha: Date): string {
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`
}

export function desdeIso(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null
}

export function sumarDias(iso: string, dias: number): string {
  const f = desdeIso(iso) ?? new Date()
  f.setDate(f.getDate() + dias)
  return aIso(f)
}

const fmtMes = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' })
const fmtLargo = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtDia = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export const formatearFecha = (iso: string) => {
  const f = desdeIso(iso)
  return f ? fmtLargo.format(f) : ''
}
export const fechaLarga = (iso: string) => {
  const f = desdeIso(iso)
  return f ? fmtDia.format(f) : ''
}

// Semana que empieza en lunes.
export const diasSemana = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export function useCalendar(opts: {
  min: Ref<string | undefined>
  max: Ref<string | undefined>
  bloquear: Ref<((iso: string) => boolean) | undefined>
}) {
  const vista = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))

  const titulo = computed(() => {
    const t = fmtMes.format(vista.value)
    return t.charAt(0).toUpperCase() + t.slice(1)
  })

  function bloqueado(iso: string) {
    if (opts.min.value && iso < opts.min.value) return true
    if (opts.max.value && iso > opts.max.value) return true
    return opts.bloquear.value?.(iso) ?? false
  }

  // 6 semanas fijas: el panel no cambia de alto al pasar de mes.
  const semanas = computed<DiaCalendario[][]>(() => {
    const y = vista.value.getFullYear()
    const m = vista.value.getMonth()
    const desfase = (new Date(y, m, 1).getDay() + 6) % 7
    const hoy = aIso(new Date())
    const filas: DiaCalendario[][] = []
    for (let s = 0; s < 6; s++) {
      const fila: DiaCalendario[] = []
      for (let d = 0; d < 7; d++) {
        const fecha = new Date(y, m, 1 - desfase + s * 7 + d)
        const iso = aIso(fecha)
        fila.push({ iso, dia: fecha.getDate(), delMes: fecha.getMonth() === m, hoy: iso === hoy, bloqueado: bloqueado(iso) })
      }
      filas.push(fila)
    }
    return filas
  })

  function irA(iso: string) {
    const f = desdeIso(iso) ?? new Date()
    vista.value = new Date(f.getFullYear(), f.getMonth(), 1)
  }

  function mes(paso: number) {
    vista.value = new Date(vista.value.getFullYear(), vista.value.getMonth() + paso, 1)
  }

  const puedeAtras = computed(() => {
    if (!opts.min.value) return true
    return aIso(new Date(vista.value.getFullYear(), vista.value.getMonth(), 0)) >= opts.min.value
  })
  const puedeAdelante = computed(() => {
    if (!opts.max.value) return true
    return aIso(new Date(vista.value.getFullYear(), vista.value.getMonth() + 1, 1)) <= opts.max.value
  })

  return { vista, titulo, semanas, irA, mes, puedeAtras, puedeAdelante, bloqueado }
}
