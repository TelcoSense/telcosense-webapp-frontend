<script setup lang="ts">
import { cs, t } from '@/locale'
import { useLinksStore } from '@/stores/links'
import { isFullLink } from '@/stores/links'
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'

const store = useLinksStore()
const { links, filteredLinks } = storeToRefs(store)

const filteredLinkIds = computed(() => new Set(filteredLinks.value.map((link) => link.id)))
const searchQuery = ref('')
const debouncedQuery = ref('')
let debounceTimeout: number | null = null

watch(searchQuery, (newQuery) => {
  if (debounceTimeout) clearTimeout(debounceTimeout)
  debounceTimeout = setTimeout(() => {
    debouncedQuery.value = newQuery
  }, 250)
})

const filteredAndSearchedLinks = computed(() => {
  const fullLinks = links.value.filter(isFullLink)
  if (!debouncedQuery.value.trim()) return fullLinks
  const q = debouncedQuery.value.toLowerCase()
  return fullLinks.filter((link) => {
    const allValues = [
      link.id,
      link.site_A.name,
      link.site_B.name,
      link.ip_address_A,
      link.ip_address_B,
      //   link.frequency_A,
      //   link.frequency_B,
      //   link.length,
      //   link.polarization,
      //   link.technology,
    ]
      .join(' ')
      .toLowerCase()
    return allValues.includes(q)
  })
})

function cellClass(id: number, truncate = false) {
  return [
    'border-b border-line px-3 py-2 whitespace-nowrap',
    truncate && 'max-w-[160px] truncate overflow-hidden text-ellipsis',
    !filteredLinkIds.value.has(id) && 'text-secondary',
  ]
}
</script>

<template>
  <div class="link-table absolute w-full max-w-screen-xl  bg-panel p-2 text-ink">
    <div class="mb-2 flex flex-row items-center justify-between gap-x-2">
      <input v-model="searchQuery" type="text" :aria-label="t('Find link')" :placeholder="t('Find link by ID, site, or IP address...')"
        class="w-[75%]  bg-field p-1 text-sm text-ink  " />

      <div class="flex items-center gap-x-2">
        <div class="text-sm text-nowrap">
          {{ t('Found') }}
          <span class="font-chivo text-notice">{{ filteredAndSearchedLinks.length }}</span> {{ cs ? '' : 'links' }}
        </div>

        <button id="table-button-close" @click="store.showLinkTable = false" :class="[
          'cursor-pointer   px-3 py-1 text-ink  text-sm bg-field  enabled:hover:bg-highlight']">
          {{ t('Close') }}
        </button>
      </div>
    </div>

    <div class="max-h-[50vh] overflow-y-scroll" style="scrollbar-gutter: stable; will-change: transform">
      <table class="min-w-full border-separate border-spacing-0 text-left text-sm">
        <thead class="sticky top-0 z-10 bg-panel">
          <tr>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">ID</th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">{{ t('Site A') }}</th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">{{ t('Site B') }}</th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">IP A</th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">IP B</th>

            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">
              {{ t('Freq A (GHz)') }}
            </th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">
              {{ t('Freq B (GHz)') }}
            </th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">
              {{ t('Length (m)') }}
            </th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">Pol.</th>
            <th class="truncate border-b border-line px-3 py-2 font-normal whitespace-nowrap">
              {{ t('Tech') }}
            </th>
            <th class="border-b border-line px-3 py-2 font-normal whitespace-nowrap">{{ t('Hide') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="link in filteredAndSearchedLinks" :key="link.id" class="bg-panel hover:bg-highlight">
            <td :class="cellClass(link.id)">{{ link.id }}</td>
            <td :class="cellClass(link.id, true)" :title="link.site_A.name">
              {{ link.site_A.name }}
            </td>
            <td :class="cellClass(link.id, true)" :title="link.site_B.name">
              {{ link.site_B.name }}
            </td>
            <td :class="cellClass(link.id)">{{ link.ip_address_A }}</td>
            <td :class="cellClass(link.id)">{{ link.ip_address_B }}</td>
            <td :class="cellClass(link.id)">{{ (link.frequency_A / 1000).toFixed(3) }}</td>
            <td :class="cellClass(link.id)">{{ (link.frequency_B / 1000).toFixed(3) }}</td>
            <td :class="cellClass(link.id)">{{ link.length }}</td>
            <td :class="cellClass(link.id)">{{ link.polarization }}</td>
            <td :class="cellClass(link.id, true)" :title="link.technology">
              {{ link.technology }}
            </td>

            <td class="border-b border-line px-3 py-2">
              <input type="checkbox" :checked="store.manuallyDisabledLinkIds.includes(link.id)"
                @change="store.toggleManualLinkDisable(link.id)" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
