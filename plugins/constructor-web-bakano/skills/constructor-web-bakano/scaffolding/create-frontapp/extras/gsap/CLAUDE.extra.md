
## Animación con GSAP

- Siempre con `useGsap(raiz, () => { … })` de `src/composables/useGsap.ts`: limita los selectores
  al componente, registra ScrollTrigger y lo revierte todo al desmontar. Nunca `gsap.to` suelto en
  `onMounted` sin limpieza: deja ScrollTriggers vivos al cambiar de ruta.
- Con "reducir movimiento" el `setup` no corre. Por eso se anima con `from` / `fromTo` y el CSS deja
  el contenido visible: nada de `opacity: 0` en SCSS esperando a GSAP.
- Anima `transform` y `opacity` (`x`, `y`, `scale`, `rotate`, `autoAlpha`); nunca `top`, `width` ni
  `height`, que fuerzan layout en cada cuadro.
- Todos los plugins de GSAP son gratis desde la 3.13 (SplitText, ScrollSmoother, MorphSVG, Flip…):
  `import { SplitText } from 'gsap/SplitText'` y `gsap.registerPlugin(SplitText)` dentro del composable.
- Con contenido que carga async, llama `ScrollTrigger.refresh()` cuando termine de pintarse.
- Una entrada en el hero y uno o dos momentos con scroll por página. Más que eso cansa y pesa en móvil.
