
## 3D con three.js

- Siempre con `useThreeScene(canvas, ({ scene, camera, renderer }) => tick)` de
  `src/composables/useThreeScene.ts`: ajusta tamaño al contenedor, topa el pixel ratio en 2, pausa el
  loop fuera de pantalla y libera GPU al desmontar. `src/components/three/HeroScene.vue` es el ejemplo.
- **Carga diferida obligatoria**: `defineAsyncComponent(() => import('@/components/three/HeroScene.vue'))`.
  three pesa ~150 KB gzip y no puede entrar al bundle principal.
- El canvas es decoración (`aria-hidden`): el texto y los CTA van en HTML encima o al lado, nunca dentro
  de la escena.
- Móvil primero: pocas luces (ambiente + una direccional), sin sombras en tiempo real, geometrías con
  pocos polígonos, texturas de 1024 px como máximo y en `.webp`. Modelos en `.glb` comprimidos con Draco
  o Meshopt (`GLTFLoader` de `three/addons/loaders/GLTFLoader.js`).
- Todo lo que crees fuera de la escena (render targets, texturas cargadas aparte) se libera a mano con
  `.dispose()` en `onUnmounted`.
- Si además está GSAP, se puede animar la escena con él (`gsap.to(malla.rotation, { y: … })`) dentro de
  `useGsap`; el loop de three solo renderiza.
