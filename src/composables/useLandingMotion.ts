import { computed } from 'vue'
import { useRoute } from 'vue-router'

// Match the public Meteo dashboard in every build.
export function useLandingMotion() {
  const route = useRoute()
  return computed(() => route.query.motion !== 'off')
}
