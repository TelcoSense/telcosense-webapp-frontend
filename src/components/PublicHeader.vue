<script setup lang="ts">
import { t } from '@/locale'
import LanguageToggle from '@/components/LanguageToggle.vue'
import { onMounted, ref, useTemplateRef } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import logo from '@/assets/telcosense-logo-v3.svg'

const { heroLogoId } = defineProps<{ heroLogoId?: string }>()

const links = [
  { id: 'weather', label: 'Weather maps' },
  { id: 'station', label: 'Station' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'team', label: 'Team' },
  { id: 'projects', label: 'Projects' },
]
const header = useTemplateRef('header')
const current = ref<string>()
const hideBrand = ref(Boolean(heroLogoId))
const open = ref(false)
const toggle = ref<HTMLButtonElement>()

onMounted(() => {
  const bar = header.value
  const heroLogo = heroLogoId ? document.getElementById(heroLogoId) : null
  const sections = links.map(({ id }) => document.getElementById(id)).filter((el) => el !== null)
  if (!bar || !sections.length) return

  const updateCurrent = () => {
    const bottom = bar.getBoundingClientRect().bottom
    hideBrand.value = !!heroLogo && heroLogo.getBoundingClientRect().bottom > bottom

    // Match the section boundary used in the TelcoSense Design preview.
    const line = bottom + 12
    const atBottom =
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
    let active
    for (const section of sections) {
      if (!atBottom && section.getBoundingClientRect().top > line) break
      active = section.id
    }
    current.value = active
  }

  useEventListener(window, 'scroll', updateCurrent, { passive: true })
  useResizeObserver([bar, heroLogo, ...sections], updateCurrent)
  updateCurrent()
})

function close() {
  open.value = false
  toggle.value?.focus()
}
</script>
<template>
  <header
    ref="header"
    class="site-header"
    :class="{ landing: heroLogoId, 'over-intro': heroLogoId && !current }"
    data-disclosure
    @keydown.esc="close"
  >
    <div class="inner container">
      <RouterLink
        class="brand"
        :class="{ 'brand-hidden': hideBrand }"
        :to="{ path: '/', query: $route.query }"
        :aria-label="t('TelcoSense home')"
        @click="open = false"
      >
        <img :src="logo" alt="TelcoSense" />
      </RouterLink>
      <button
        class="nav-toggle"
        ref="toggle"
        aria-controls="navigation"
        :aria-expanded="open"
        @click="open = !open"
        :aria-label="open ? t('Close menu') : t('Open menu')"
      >
        {{ open ? t('Close') : 'Menu' }}
      </button>
      <nav class="nav" id="navigation" :aria-label="t('Main')" @click="open = false">
        <a
          v-for="{ id, label } in links"
          :key="id"
          :href="'#' + id"
          :aria-current="current === id ? 'location' : undefined"
          >{{ t(label) }}</a
        >
      </nav>
      <LanguageToggle />
    </div>
  </header>
</template>

<style scoped>
.site-header .inner {
  gap: var(--s2);
}
.site-header .nav {
  margin-left: auto;
}
@container telcosense-header (width <= 52rem) {
  .site-header .nav {
    gap: var(--s2);
  }
  .site-header .brand img {
    width: min(36vw, 8rem);
  }
}
@container telcosense-header (width <= 44rem) {
  .nav-toggle {
    order: 1;
    width: auto;
    min-width: var(--s7);
  }
  .language-toggle {
    margin-left: auto;
  }
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 4;
}
.landing {
  transition:
    background-color 280ms ease,
    border-color 280ms ease;
}
.over-intro {
  background-color: transparent;
  border-bottom-color: transparent;
}
.landing .brand {
  transition:
    opacity 260ms ease,
    visibility 260ms;
}
.brand-hidden {
  visibility: hidden;
  pointer-events: none;
  opacity: 0;
}
.site-header .nav a {
  position: relative;
  isolation: isolate;
}
.site-header .nav a::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  inset-inline: calc(-1 * var(--s1));
  background: radial-gradient(
    ellipse 56% 90% at 50% 100%,
    color-mix(in srgb, var(--accent) 24%, transparent),
    transparent
  );
}
@container telcosense-header (width > 44rem) {
  .language-toggle {
    margin-inline-start: var(--s4);
  }
  .over-intro .nav a:is(:hover, :focus-visible) {
    color: var(--focus);
  }
  .over-intro .nav a::before {
    border-bottom: 2px solid var(--focus);
    background: radial-gradient(
      ellipse 70% 110% at 50% 100%,
      color-mix(in srgb, var(--surface-inset) 75%, transparent),
      transparent
    );
  }
}
.site-header .nav a:focus-visible::before {
  opacity: 1;
}
@media (hover: hover) and (pointer: fine) {
  .site-header .nav a:hover::before {
    opacity: 1;
  }
}
</style>
