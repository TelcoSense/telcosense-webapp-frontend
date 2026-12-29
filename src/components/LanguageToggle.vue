<script setup lang="ts">
import { cs } from '@/locale'
</script>
<template>
  <button
    type="button"
    class="button language-toggle mono"
    :aria-label="cs ? 'Switch to English' : 'Přepnout do češtiny'"
    :title="cs ? 'Switch to English' : 'Přepnout do češtiny'"
    :lang="cs ? 'en' : 'cs'"
    @click="cs = !cs"
  >
    <span :class="{ active: !cs }">EN</span><span aria-hidden="true">/</span
    ><span :class="{ active: cs }">CZ</span>
  </button>
</template>
<style scoped>
.button.language-toggle {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--s1);
  font-size: var(--caption-size);
  padding: var(--s1) var(--s2);
  color: var(--muted);
  background: var(--surface);
  border: 1px solid var(--border-control);
  border-radius: var(--radius-sm);
}
.language-toggle:hover {
  border-color: var(--accent);
}
.active {
  color: var(--accent);
  font-weight: 650;
}
@media (max-width: 740px) {
  .button.language-toggle {
    padding-inline: var(--s1);
    gap: 2px;
  }
}
</style>
