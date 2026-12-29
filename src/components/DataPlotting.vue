<script setup lang="ts">
import { cs, t } from '@/locale'
import { useAuthStore } from '@/stores/auth'
import { useCmlDataStore } from '@/stores/cmlData'
import { useConfigStore } from '@/stores/config'
import { useWeatherDataStore } from '@/stores/weatherData'
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { Maximize2, Minimize2, X } from 'lucide-vue-next'
import { useWeatherStationsStore } from '@/stores/weatherStations'
import { useDeviceStore } from '@/stores/device'

import { useActiveLayer } from '@/composables/useActiveLayer'
import { useRoute } from 'vue-router'

const MultiPlot = defineAsyncComponent(() => import('@/components/MultiPlot.vue'))

const props = defineProps<{
  start: string | null
  end: string | null
}>()

const stations = useWeatherStationsStore()
const device = useDeviceStore()
const weatherData = useWeatherDataStore()
const cmlData = useCmlDataStore()
const config = useConfigStore()
const auth = useAuthStore()
const { activeLayerMain } = useActiveLayer()
const route = useRoute()

const isRainRoute = computed(() => route.path.includes('rain'))
const isTempRoute = computed(() => route.path.includes('temp'))

const currentCursorTime = computed(() => activeLayerMain.value?.currentTimestamp ?? undefined)

const selectedCml = computed(() => {
  if (!cmlData.selectedCmlId) return null
  return cmlData.cmls.get(cmlData.selectedCmlId) ?? null
})

const seriesData = computed(() => {
  const data: Array<{
    name: string
    data: { time: string; value: number | null }[]
    subplotIndex: number
    yAxisSide: 'left' | 'right'
  }> = [
    {
      name: 'Weather station rainfall',
      data: weatherData.currentPrecipitation,
      subplotIndex: 0,
      yAxisSide: 'left',
    },
    {
      name: 'Weather station temp',
      data: weatherData.currentTemperature,
      subplotIndex: 0,
      yAxisSide: 'right',
    },
  ]

  // Logged-in users: full internal plots
  if (auth.hasFullLinkAccess) {
    data.push(
      {
        name: 'TRSL A',
        data: selectedCml.value?.trslA ?? [],
        subplotIndex: 1,
        yAxisSide: 'left',
      },
      {
        name: 'TRSL B',
        data: selectedCml.value?.trslB ?? [],
        subplotIndex: 1,
        yAxisSide: 'left',
      },
      {
        name: 'HW temp A',
        data: selectedCml.value?.temperatureA ?? [],
        subplotIndex: 1,
        yAxisSide: 'right',
      },
      {
        name: 'HW temp B',
        data: selectedCml.value?.temperatureB ?? [],
        subplotIndex: 1,
        yAxisSide: 'right',
      },
    )
  }

  if (auth.hasFullLinkAccess || auth.hasBasicLinkAccess) {
    const subplotIndex = auth.hasFullLinkAccess ? 2 : 1
    if (isRainRoute.value) {
      data.push({
        name: 'Rain intensity',
        data: selectedCml.value?.rainIntensity ?? [],
        subplotIndex,
        yAxisSide: 'left',
      })
    } else if (isTempRoute.value) {
      data.push(
        {
          name: 'Pred temp A',
          data: selectedCml.value?.tempPredA ?? [],
          subplotIndex,
          yAxisSide: 'left',
        },
        {
          name: 'Pred temp B',
          data: selectedCml.value?.tempPredB ?? [],
          subplotIndex,
          yAxisSide: 'left',
        },
      )
    }
  }

  return data
})

const days = ref(7)
const expanded = ref(false)
const activeGroup = ref(0)
const loading = computed(() => weatherData.loading || cmlData.loading)
const failed = computed(() => Boolean(weatherData.error || cmlData.error))
const hasSelection = computed(() => Boolean(weatherData.selectedStationId || cmlData.selectedCmlId))
const groups = computed(() => [
  ...new Set(
    seriesData.value.filter((series) => series.data.length).map((series) => series.subplotIndex),
  ),
])
const selectedGroup = computed(() =>
  groups.value.includes(activeGroup.value) ? activeGroup.value : groups.value[0],
)
const firstTime = computed(() => Date.parse(props.start ?? ''))
const duration = computed(() => days.value * 86400000)
const endTime = computed(() => {
  const latest = Date.parse(props.end ?? '')
  if (!config.realtime || !currentCursorTime.value || days.value === 7) return latest

  // Keep the time axis still until playback crosses into another period.
  const age = latest - Date.parse(currentCursorTime.value)
  const periodsBack = Math.max(0, Math.floor(age / duration.value))
  const end = latest - periodsBack * duration.value
  return Math.min(latest, Math.max(firstTime.value + duration.value, end))
})
const startTime = computed(() =>
  config.realtime ? Math.max(firstTime.value, endTime.value - duration.value) : firstTime.value,
)
const visibleSeries = computed(() =>
  seriesData.value
    .filter((series) => !device.isMobile || series.subplotIndex === selectedGroup.value)
    .map((series) => ({
      ...series,
      data: series.data.filter((point) => {
        const time = Date.parse(point.time)
        return time >= startTime.value && time <= endTime.value
      }),
    }))
    .filter((series) => series.data.some((point) => Number.isFinite(point.value))),
)
const plotCount = computed(() => new Set(visibleSeries.value.map((s) => s.subplotIndex)).size)
const estimateAxis = computed(() =>
  isRainRoute.value ? t('Rain intensity (mm/h)') : t('Temperature (°C)'),
)
const stationNames = computed(() => new Map(stations.stations.map((s) => [s.gh_id, s.full_name])))
const sources = computed(() =>
  [
    {
      label: 'Station',
      ids: weatherData.stationIds,
      selected: weatherData.selectedStationId,
      select: weatherData.selectStation,
      remove: weatherData.removeStation,
      clear: weatherData.clear,
    },
    {
      label: 'Link',
      ids: cmlData.cmlIds,
      selected: cmlData.selectedCmlId,
      select: cmlData.selectCml,
      remove: cmlData.removeCml,
      clear: cmlData.clear,
    },
  ].filter((source) => {
    if (!source.ids.length) return false
    // On a phone the measurement tabs also select which source to show.
    if (!device.isMobile || groups.value.length < 2 || !groups.value.includes(0)) return true
    return source.label === (selectedGroup.value === 0 ? 'Station' : 'Link')
  }),
)

function sourceName(label: string, id: string | null) {
  const name = label === 'Station' && id ? stationNames.value.get(id) : undefined
  return name ? name + ' (' + id + ')' : id
}

function groupName(index: number) {
  if (index === 0) return 'Station'
  if (index === 1 && auth.hasFullLinkAccess) return 'Link'
  return isRainRoute.value ? 'Rain estimate' : 'Temperature estimate'
}

function close() {
  config.dataPlottingVisible = false
  expanded.value = false
}

watch(
  () => weatherData.selectedStationId,
  (id) => {
    if (id) activeGroup.value = 0
  },
)
watch(
  () => cmlData.selectedCmlId,
  (id) => {
    if (id) activeGroup.value = 1
  },
)
watch(hasSelection, (selected) => {
  if (!selected && !loading.value) close()
})
watch(
  () => config.dataPlottingVisible,
  (visible) => {
    if (!visible) expanded.value = false
  },
)
</script>
<template>
  <section
    v-if="start && end && (hasSelection || loading || failed)"
    class="map-plots"
    :class="{ enlarged: expanded }"
    :style="{ '--plots': Math.max(1, plotCount) }"
    :aria-label="t('Time series')"
    @keydown.esc="close"
  >
    <div class="plot-header">
      <strong>{{ t('Time series') }}</strong>
      <div v-if="config.realtime" class="periods" role="group" :aria-label="t('Time series range')">
        <button v-for="n in [1, 3, 7]" :key="n" :aria-pressed="days === n" @click="days = n">
          {{ n === 1 ? '24 h' : n + (cs ? n === 3 ? ' dny' : ' dní' : ' days') }}
        </button>
      </div>
      <span class="zone">{{ config.datetimeFormat === 'UTC' ? 'UTC' : t('Local') }}</span>
      <button
        class="plot-action"
        :aria-label="expanded ? t('Restore charts') : t('Expand charts')"
        :title="expanded ? t('Restore charts') : t('Expand charts')"
        @click="expanded = !expanded"
      >
        <Minimize2 v-if="expanded" :size="17" /><Maximize2 v-else :size="17" />
      </button>
      <button class="plot-action" :aria-label="t('Close charts')" :title="t('Close charts')" @click="close">
        <X :size="19" />
      </button>
    </div>
    <div class="sources" v-if="hasSelection">
      <div v-for="source in sources" :key="source.label" class="source">
        <span>{{ t(source.label) }}</span>
        <select
          v-if="source.ids.length > 1"
          :aria-label="cs ? (source.label === 'Station' ? 'Vybraná stanice' : 'Vybraný spoj') : 'Selected ' + source.label.toLowerCase()"
          :value="source.selected"
          @change="source.select(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="id in source.ids" :key="id" :value="id">
            {{ sourceName(source.label, id) }}
          </option>
        </select>
        <strong v-else class="source-name">
          {{ sourceName(source.label, source.selected) }}
        </strong>
        <button
          v-if="source.ids.length > 1"
          @click="source.remove(source.selected!)"
          :aria-label="cs ? 'Odebrat z výběru' : 'Remove selected ' + source.label.toLowerCase()"
        >
          {{ t('Remove') }}
        </button>
        <button
          :aria-label="cs ? 'Zrušit výběr' : 'Clear ' + source.label.toLowerCase() + ' selection'"
          @click="source.clear()"
        >
          {{ source.ids.length > 1 ? t('Clear all') : (cs ? 'Zrušit' : 'Clear') }}
        </button>
      </div>
    </div>
    <div
      v-if="device.isMobile && groups.length > 1"
      class="periods"
      role="group"
      :aria-label="t('Measurements')"
    >
      <button
        v-for="group in groups"
        :key="group"
        :aria-pressed="selectedGroup === group"
        @click="activeGroup = group"
      >
        {{ t(groupName(group)) }}
      </button>
    </div>
    <span v-if="loading" class="plot-status" role="status">{{ t('Loading measurements…') }}</span>
    <span v-else-if="failed && !hasSelection" class="plot-status" role="alert"
      >{{ t('Could not load measurements.') }}</span
    >
    <span v-else-if="!visibleSeries.length" class="plot-status" role="status"
      >{{ t('No measurements in this period.') }}</span
    >
    <div v-else class="chart-body">
      <MultiPlot
        :key="visibleSeries.map((s) => s.name).join('-')"
        :seriesData="visibleSeries"
        :xMin="new Date(startTime).toISOString()"
        :xMax="new Date(endTime).toISOString()"
        :cursorTime="currentCursorTime"
        :topLeftAxisName="t('Rainfall (mm)')"
        :topRightAxisName="t('Temperature (°C)')"
        :bottomLeftAxisName="auth.hasFullLinkAccess ? 'TRSL (dB)' : estimateAxis"
        :bottomRightAxisName="auth.hasFullLinkAccess ? t('Temperature (°C)') : ''"
        :thirdLeftAxisName="estimateAxis"
      />
    </div>
  </section>
</template>
<style scoped>
.plot-header,
.periods,
.sources,
.source {
  display: flex;
  align-items: center;
  gap: var(--s2);
}
.plot-header strong {
  margin-right: auto;
}
.plot-header strong,
.source-name {
  font-weight: 550;
}
.zone {
  color: var(--muted);
  margin-right: auto;
}
.source {
  flex: 1;
  min-width: 0;
  width: 100%;
  color: var(--muted);
}
.source-name,
select {
  flex: 1;
  min-width: 0;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.source select {
  border: 1px solid var(--border-control);
  background: var(--surface-inset);
  padding: var(--s1);
}
.plot-header button,
.source button,
.source select,
.periods button {
  min-height: var(--s6);
}
.periods {
  gap: var(--s1);
}
.plot-action,
.periods button,
.source button {
  display: grid;
  place-items: center;
  background: var(--surface-inset);
  padding-inline: var(--s2);
  color: var(--text);
  white-space: nowrap;
}
.plot-action {
  min-width: var(--control);
}
.source button {
  color: var(--muted);
}
.plot-status {
  margin: auto;
}
.chart-body {
  flex: 1 0 auto;
  height: calc(54px + 104px * var(--plots));
  min-width: 0;
}
@media (max-width: 767px), (max-height: 519px) {
  .sources {
    flex-direction: column;
    gap: var(--s1);
  }
  .plot-header,
  .source {
    gap: var(--s1);
  }
  .plot-header button,
  .source button,
  .periods button {
    min-height: var(--control);
  }
  .plot-header strong {
    display: none;
  }
  .chart-body {
    height: 142px;
  }
}
@media (max-height: 440px) and (min-width: 540px) {
  .chart-body {
    height: 120px;
  }
}
</style>
