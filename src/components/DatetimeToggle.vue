<script setup lang="ts">
import { t } from '@/locale'
import { useConfigStore } from '@/stores/config'

const config = useConfigStore()
</script>

<template>
  <label class="choice timezone" :title="t('Switch between UTC and local time in Prague')">
    <span :class="{ active: config.datetimeFormat === 'UTC' }">UTC</span>
    <input
      type="checkbox"
      role="switch"
      :aria-label="t('Use local time in Prague')"
      :checked="config.datetimeFormat === 'Europe/Prague'"
      @change="config.toggleDatetimeFormat"
    />
    <span :class="{ active: config.datetimeFormat === 'Europe/Prague' }">{{ t('Local') }}</span>
  </label>
</template>

<style scoped>
.timezone {
  padding-inline: var(--s2);
  background: var(--surface);
  border: 1px solid var(--border-control);
  font-size: var(--caption-size);
  color: var(--muted);
  user-select: none;
}
.active {
  color: var(--text);
}
.timezone input {
  cursor: pointer;
}
.timezone input:checked {
  background: var(--text);
  border-color: var(--text);
}
.timezone input:checked::after {
  background: var(--surface-inset);
}
.timezone input::after {
  transition: transform 150ms ease;
}
.timezone input[role='switch']:checked::after {
  left: 2px;
  right: auto;
  transform: translateX(calc(var(--s6) - var(--s4)));
}
</style>
