<script setup lang="ts">
// Escena de ejemplo para el hero. Cárgala diferida para que three no entre al bundle principal:
//   const HeroScene = defineAsyncComponent(() => import('@/components/three/HeroScene.vue'))
import { ref } from 'vue'
import { useThreeScene, THREE } from '@/composables/useThreeScene'

const canvas = ref<HTMLCanvasElement | null>(null)

useThreeScene(canvas, ({ scene, camera }) => {
  const acento = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e6285c'

  const forma = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: acento, flatShading: true, roughness: 0.4 }),
  )
  const luz = new THREE.DirectionalLight(0xffffff, 2.2)
  luz.position.set(2, 3, 4)
  scene.add(forma, luz, new THREE.AmbientLight(0xffffff, 0.6))
  camera.position.z = 3.2

  return (dt, total) => {
    forma.rotation.x += dt * 0.25
    forma.rotation.y += dt * 0.4
    forma.position.y = Math.sin(total * 0.8) * 0.08
  }
})
</script>

<template>
  <canvas ref="canvas" class="hero-scene" aria-hidden="true"></canvas>
</template>

<style scoped lang="scss">
.hero-scene {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 280px;
}
</style>
