import { onMounted, onUnmounted, type Ref } from 'vue'
import * as THREE from 'three'

/**
 * Escena de three.js montada en un <canvas> del componente.
 *
 * Se encarga de lo que siempre se olvida:
 * - el tamaño sigue al contenedor (ResizeObserver), no a la ventana;
 * - el pixel ratio se topa en 2: un iPhone a 3x renderiza 2,25 veces más
 *   píxeles para una diferencia que no se ve;
 * - el loop se pausa cuando el canvas sale de pantalla o la pestaña se oculta;
 * - con "reducir movimiento" se dibuja un solo cuadro, sin loop;
 * - al desmontar se liberan geometrías, materiales, texturas y el contexto WebGL
 *   (el navegador permite pocos contextos vivos a la vez).
 *
 * Importa el componente que use esto con defineAsyncComponent: three pesa
 * ~150 KB gzip y no debe ir en el bundle principal.
 *
 * Uso:
 *   const canvas = ref<HTMLCanvasElement | null>(null)
 *   useThreeScene(canvas, ({ scene, camera }) => {
 *     const cubo = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())
 *     scene.add(cubo, new THREE.AmbientLight(0xffffff, 1))
 *     camera.position.z = 3
 *     return (dt) => { cubo.rotation.y += dt * 0.6 }
 *   })
 */

export interface ThreeContexto {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
}

/** Recibe los segundos desde el cuadro anterior y el tiempo total. */
export type Tick = (dt: number, total: number) => void

export function useThreeScene(
  canvas: Ref<HTMLCanvasElement | null>,
  setup: (ctx: ThreeContexto) => Tick | void,
) {
  let renderer: THREE.WebGLRenderer | null = null
  let scene: THREE.Scene | null = null
  let resize: ResizeObserver | null = null
  let visible: IntersectionObserver | null = null
  let enPantalla = true
  let alCambiarPestana: (() => void) | null = null
  const reloj = new THREE.Clock()

  function liberar(obj: THREE.Object3D) {
    obj.traverse((hijo) => {
      const malla = hijo as THREE.Mesh
      malla.geometry?.dispose()
      const materiales = Array.isArray(malla.material) ? malla.material : [malla.material]
      for (const material of materiales) {
        if (!material) continue
        for (const valor of Object.values(material)) {
          if (valor instanceof THREE.Texture) valor.dispose()
        }
        material.dispose()
      }
    })
  }

  onMounted(() => {
    const el = canvas.value
    if (!el) return

    renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace

    scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    const tick = setup({ scene, camera, renderer }) || null

    const dibujar = () => renderer!.render(scene!, camera)

    const ajustar = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer!.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      dibujar()
    }
    resize = new ResizeObserver(ajustar)
    resize.observe(el)
    ajustar()

    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!tick || quieto) return

    const actualizarLoop = () => {
      const correr = enPantalla && !document.hidden
      if (correr) reloj.getDelta() // que el primer dt no acumule el tiempo en pausa
      renderer!.setAnimationLoop(
        correr
          ? () => {
              tick(reloj.getDelta(), reloj.elapsedTime)
              dibujar()
            }
          : null,
      )
    }
    visible = new IntersectionObserver(([entrada]) => {
      enPantalla = entrada?.isIntersecting ?? true
      actualizarLoop()
    })
    visible.observe(el)
    alCambiarPestana = actualizarLoop
    document.addEventListener('visibilitychange', alCambiarPestana)
  })

  onUnmounted(() => {
    resize?.disconnect()
    visible?.disconnect()
    if (alCambiarPestana) document.removeEventListener('visibilitychange', alCambiarPestana)
    renderer?.setAnimationLoop(null)
    if (scene) liberar(scene)
    renderer?.dispose()
    renderer?.forceContextLoss()
    renderer = null
    scene = null
  })
}

export { THREE }
