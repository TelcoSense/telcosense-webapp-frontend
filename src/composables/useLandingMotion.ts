import { computed } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'

// An explicit local preview can show both effects without changing OS settings.
export const previewMotion = import.meta.env.DEV && import.meta.env.VITE_PREVIEW_MOTION === 'true'

export function useLandingMotion() {
  const preference = usePreferredReducedMotion()
  return computed(() => previewMotion || preference.value !== 'reduce')
}
