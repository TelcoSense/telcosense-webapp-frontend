<script setup lang="ts">
import { t } from '@/locale'
import { computed, ref, shallowRef, useTemplateRef, watch, watchEffect } from 'vue'
import { useDocumentVisibility, useElementVisibility, useNetwork } from '@vueuse/core'
import { useLandingMotion } from '@/composables/useLandingMotion'
import type { BoardScene } from '@/board/scene.js'
import overhead from '@/assets/boards/environmental-station.webp'

const board = useTemplateRef('board')
const canvas = useTemplateRef('canvas')
const nearby = useElementVisibility(board, { rootMargin: '560px 0px' })
const visible = useElementVisibility(board)
const tab = useDocumentVisibility()
const motion = useLandingMotion()
const { saveData } = useNetwork()
const entered = ref(false)
const failed = ref(false)
const ready = ref(false)
const scene = shallowRef<BoardScene>()
const enabled = computed(() => entered.value && motion.value && !saveData.value && !failed.value)

watch(nearby, (near) => {
  if (near) entered.value = true
})

// Keep the static KiCad render available throughout loading and on context loss.
watch(canvas, async (el, _, cleanup) => {
  if (!el) return
  const context = el.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) {
    failed.value = true
    return
  }
  const controller = new AbortController()
  el.addEventListener(
    'webglcontextlost',
    () => {
      failed.value = true
    },
    { signal: controller.signal },
  )
  cleanup(() => {
    ready.value = false
    scene.value = undefined
    controller.abort()
    context.getExtension('WEBGL_lose_context')?.loseContext()
  })
  try {
    const { createBoard } = await import('@/board/scene.js')
    if (controller.signal.aborted) return
    const model = await createBoard(context, controller.signal)
    if (controller.signal.aborted) return
    scene.value = model
  } catch {
    if (!controller.signal.aborted) failed.value = true
  }
})

let pitch = -0.63
let yaw = 0.65
watchEffect((cleanup) => {
  const el = board.value
  const model = scene.value
  if (!el || !model || !visible.value || tab.value !== 'visible') return

  let frame = 0
  let previous = 0
  let pointerX = 0
  let pointerY = 0
  let targetPitch = pitch
  let targetYaw = yaw
  const render = () => {
    try {
      model.render(pitch, yaw)
      return true
    } catch {
      failed.value = true
      return false
    }
  }
  const draw = (now: number) => {
    frame = 0
    const dt = previous ? Math.min(64, now - previous) : 16
    previous = now
    const ease = 1 - Math.exp(-dt / 145)
    pitch += (targetPitch - pitch) * ease
    yaw += (targetYaw - yaw) * ease
    if (!render()) return
    if (Math.abs(targetPitch - pitch) + Math.abs(targetYaw - yaw) > 0.001) {
      frame = requestAnimationFrame(draw)
    } else {
      previous = 0
    }
  }

  // Let scrolling turn the model through a shallow arc, with a small pointer tilt.
  const update = () => {
    const rect = el.getBoundingClientRect()
    const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height)
    const arc = -Math.cos(Math.PI * progress)
    targetPitch = -0.26 + arc * 0.37 + pointerY * 0.17
    targetYaw = 0.06 - arc * 0.59 + pointerX * 0.22
    if (!frame) frame = requestAnimationFrame(draw)
  }
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const rect = el.getBoundingClientRect()
    pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    update()
  }
  const reset = () => {
    pointerX = pointerY = 0
    update()
  }
  const start = () => {
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', reset)
    update()
  }
  const firstView = !ready.value
  if (!render()) return
  ready.value = true
  const delay = window.setTimeout(start, firstView ? 300 : 0)
  cleanup(() => {
    clearTimeout(delay)
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerleave', reset)
  })
})
</script>
<template>
  <div ref="board" class="board">
    <img
      :src="overhead"
      :alt="t('Environmental station board with sensor connectors at the top, power inputs below and the SIM holder at bottom right')"
      width="1280"
      height="1152"
      loading="lazy"
      :style="{ opacity: ready ? 0 : 1 }"
    />
    <canvas v-if="enabled" ref="canvas" aria-hidden="true"></canvas>
  </div>
</template>
<style scoped>
.board {
  position: relative;
}
img,
canvas {
  display: block;
  width: 100%;
}
img {
  height: auto;
}
canvas {
  position: absolute;
  inset: 0;
  height: 100%;
  pointer-events: none;
}
</style>
