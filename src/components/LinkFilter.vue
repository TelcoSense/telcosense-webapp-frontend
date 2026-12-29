<script setup lang="ts">
import { cs, t } from '@/locale'
import { useConfigStore } from '@/stores/config'
import { isFullLink, useLinksStore } from '@/stores/links'
import { ref, watch } from 'vue'

const links = useLinksStore()
const config = useConfigStore()

function getTechnologiesForGroup(group: string): string[] {
  return [
    ...new Set(
      links.links
        .filter(isFullLink)
        .filter((link) => link.influx_mapping === group)
        .map((link) => link.technology),
    ),
  ]
}

function isGroupChecked(group: string): boolean {
  const techs = getTechnologiesForGroup(group)
  return techs.every((tech) => links.selectedTechnologies.includes(tech))
}

function isGroupIndeterminate(group: string): boolean {
  const techs = getTechnologiesForGroup(group)
  const selectedTechs = techs.filter((tech) => links.selectedTechnologies.includes(tech))
  return selectedTechs.length > 0 && selectedTechs.length < techs.length
}

function toggleGroup(event: Event, group: string) {
  const target = event.target as HTMLInputElement
  const willBeChecked = target.checked
  const techs = getTechnologiesForGroup(group)

  if (willBeChecked) {
    links.selectedTechnologies = [...new Set([...links.selectedTechnologies, ...techs])]
  } else {
    links.selectedTechnologies = links.selectedTechnologies.filter(
      (tech: string) => !techs.includes(tech),
    )
  }
}

function toggleTech(group: string, tech: string) {
  const isSelected = links.selectedTechnologies.includes(tech)

  if (isSelected) {
    links.selectedTechnologies = links.selectedTechnologies.filter((t: string) => t !== tech)
  } else {
    links.selectedTechnologies.push(tech)
  }

  const techsInGroup = Object.keys(links.groupedLinksByMappingAndTechnology[group] || [])
  const anyTechSelected = techsInGroup.some((t: string) => links.selectedTechnologies.includes(t))

  if (anyTechSelected) {
    if (!links.selectedGroups.includes(group)) {
      links.selectedGroups.push(group)
    }
  } else {
    links.selectedGroups = links.selectedGroups.filter((g: string) => g !== group)
  }
}

// track collapsed state per group
const collapsedGroups = ref<Record<string, boolean>>({})

// initialize collapsed state for all groups (collapsed by default)
watch(
  () => links.groupedLinksByMappingAndTechnology,
  (grouped) => {
    for (const group in grouped) {
      if (!(group in collapsedGroups.value)) {
        collapsedGroups.value[group] = true
      }
    }
  },
  { immediate: true },
)

const FILTER_KEY = 'linkFilters'

watch(
  () => ({
    hideAll: links.hideAll,
    selectedGroups: links.selectedGroups,
    selectedTechnologies: links.selectedTechnologies,
    selectedPolarizations: links.selectedPolarizations,
    manuallyDisabledLinkIds: links.manuallyDisabledLinkIds,
    minDistance: links.minDistance,
    maxDistance: links.maxDistance,
    minFrequency: links.minFrequency,
    maxFrequency: links.maxFrequency,
  }),
  (val) => {
    localStorage.setItem(FILTER_KEY, JSON.stringify(val))
  },
  { deep: true },
)


</script>

<template>
  <div v-if="!links.loading && links.hasLinks"
    class="link-filter absolute z-20 flex flex-col  text-xs text-ink md:text-sm" :class="{
      ' border border-line bg-panel p-2  ':
        config.linkFilterVisible,
    }">
    <div v-if="config.linkFilterVisible">
      <div class="w-full border-b border-line pb-1.5 text-ink">{{ t('Link filter') }}</div>
      <!-- length filter -->
      <div class="py-2">
        <div class="flex justify-between">
          <label class="text-ink">{{ t('Length (m)') }}</label>
          <button @click="links.resetLengthFilter" class="cursor-pointer text-error hover:underline">
            {{ t('Reset') }}
          </button>
        </div>
        <div class="mt-1 flex justify-between">
          <div class="flex py-1">
            <span class="mr-1 py-1 text-ink">Min</span>
            <input type="number" v-model.number="links.minDistance"
              class="w-16  bg-field p-1 text-ink " min="0" />
          </div>
          <div class="flex py-1">
            <span class="mr-1 py-1 text-ink">Max</span>
            <input type="number" v-model.number="links.maxDistance"
              class="w-16  bg-field p-1 text-ink " min="0" />
          </div>
        </div>
      </div>
      <!-- freq filter-->
      <div class="py-2">
        <div class="flex justify-between">
          <label class="text-ink">{{ t('Frequency (GHz)') }}</label>
          <button @click="links.resetFrequencyFilter" class="cursor-pointer text-error hover:underline">
            {{ t('Reset') }}
          </button>
        </div>
        <div class="mt-1 flex justify-between">
          <div class="flex py-1">
            <span class="mr-1 py-1 text-ink">Min</span>
            <input type="number" :value="links.minFrequency / 1000" @input="
              (e) =>
                (links.minFrequency = parseFloat((e.target as HTMLInputElement).value) * 1000)
            " class="w-16  bg-field p-1 text-ink " min="0" />
          </div>
          <div class="flex py-1">
            <span class="mr-1 py-1 text-ink">Max</span>
            <input type="number" :value="links.maxFrequency / 1000" @input="
              (e) =>
                (links.maxFrequency = parseFloat((e.target as HTMLInputElement).value) * 1000)
            " class="w-16  bg-field p-1 text-ink " min="0" />
          </div>
        </div>
      </div>
      <!-- polarization -->
      <div class="py-2">
        <span>{{ t('Polarization:') }} </span>
        <label v-for="p in ['V', 'H', 'X']" :key="p" class="mr-3">
          <input type="checkbox" :value="p" v-model="links.selectedPolarizations" class="mr-1" />
          {{ p }}
        </label>
      </div>
      <!-- by IDs -->
      <div class="hidden py-2 md:block">
        <div class="flex justify-between">
          <label class="text-ink">{{ t('Filter by link IDs') }}</label>
          <button @click="links.resetManualIdFilter" class="cursor-pointer text-error hover:underline">
            {{ t('Reset') }}
          </button>
        </div>
        <input type="text" v-model="links.manualIdFilterInput"
          @change="links.applyManualIdFilter(links.manualIdFilterInput)" :placeholder="t('e.g. 101, 204, 350')"
          class="mt-1 w-full  bg-field p-1 text-ink " />
      </div>
      <!-- by IDs end -->

      <!-- actual groups and techs -->
      <div class="mb-2 flex h-[200px] flex-col gap-3 overflow-y-auto  border border-line p-2 md:h-[306px]"
        style="scrollbar-gutter: stable; will-change: transform">
        <div v-for="(techs, group) in links.groupedLinksByMappingAndTechnology" :key="group"
          class=" border border-line bg-field p-2">
          <div class="flex items-center justify-between">
            <label class="flex cursor-pointer items-center">
              <input type="checkbox" class="mr-2" :checked="isGroupChecked(group)"
                :indeterminate="isGroupIndeterminate(group)" @click="toggleGroup($event, group)" />
              {{ group }}
            </label>

            <button type="button" @click="collapsedGroups[group] = !collapsedGroups[group]"
              class="cursor-pointer text-ink select-none hover:text-ink" :title="t('Toggle group')">
              ({{ Object.values(techs).flat().length }})
              <span v-if="collapsedGroups[group]">▼</span>
              <span v-else>▲</span>
            </button>
          </div>
          <div v-show="!collapsedGroups[group]" class="mt-2 ml-4 flex flex-col gap-1">
            <label v-for="tech in Object.keys(techs)" :key="tech" class="flex cursor-pointer items-center select-none">
              <input type="checkbox" class="mr-2" :checked="links.selectedTechnologies.includes(tech)"
                @change="toggleTech(group, tech)" />
              {{ tech }} ({{ techs[tech].length }})
            </label>
          </div>
        </div>
      </div>
      <!-- link table toggle -->
      <div class="4 mb-2 hidden flex-col gap-3 md:flex">
        <button @click="links.showLinkTable = !links.showLinkTable" :class="[
          'cursor-pointer   px-3 py-1 text-ink  hover:opacity-100',
          links.showLinkTable
            ? 'button primary  enabled:hover:bg-highlight'
            : 'bg-field  enabled:hover:bg-highlight',
        ]">
          {{ t('Show link table') }}
        </button>
      </div>
      <div>
        {{ t('Showing') }}
        <span class="font-chivo text-notice">{{ links.filteredLinks.length }} {{ t('of') }} {{ links.links.length }}</span>
        {{ cs ? '' : 'links' }}
      </div>
      <button @click="links.resetAllFilters" class="cursor-pointer text-error hover:underline">
        {{ t('Reset all filters') }}
      </button>
    </div>
  </div>
</template>
