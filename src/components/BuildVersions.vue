<script setup lang="ts">
import { t } from '@/locale'
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import { frontendVersion } from '@/version'

defineProps<{ compact?: boolean }>()
const backendVersion = ref('…')

onMounted(async () => {
  try {
    const { data } = await api.get('/version', { timeout: 5000 })
    backendVersion.value = data?.version || 'unavailable'
  } catch {
    backendVersion.value = 'unavailable'
  }
})
</script>

<template>
  <div class="build-versions" :class="{ compact }">
    <span title="Frontend">{{ compact ? 'FE' : 'Frontend' }} {{ frontendVersion }}</span>
    <span title="Backend">{{ compact ? 'BE' : 'Backend' }} {{ t(backendVersion) }}</span>
  </div>
</template>

<style scoped>
.build-versions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s1) var(--s4);
  margin-top: var(--s5);
  color: var(--muted);
  font: var(--caption-size) / 1.4 var(--font-mono);
}
.build-versions.compact {
  position: absolute;
  z-index: 1;
  right: max(var(--s2), env(safe-area-inset-right));
  bottom: env(safe-area-inset-bottom);
  align-items: flex-end;
  gap: 0 var(--s3);
  margin: 0;
  color: #000;
  font-size: 0.6875rem;
  -webkit-text-stroke: 2px #fff;
  paint-order: stroke fill;
  pointer-events: none;
}
@media (max-width: 470px) {
  .compact {
    flex-direction: column;
  }
}
</style>
