<script setup lang="ts">
import { t } from '@/locale'
import { token } from '@/theme'
import { datetimeFormat, escapeText } from '@/utils'
import { useDeviceStore } from '@/stores/device'
import type {
  EChartsOption,
  LineSeriesOption,
  SeriesOption,
  XAXisComponentOption,
  YAXisComponentOption,
} from 'echarts'
import { LineChart } from 'echarts/charts'
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
} from 'echarts/components'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { computed, onMounted, ref, watch } from 'vue'
import ECharts from 'vue-echarts'
import { useRoute } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { useConfigStore } from '@/stores/config'

use([
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
  MarkLineComponent,
])

type SeriesInput = {
  name: string
  data: { time: string; value: number | null }[]
  subplotIndex: number // 0, 1, 2
  yAxisSide: 'left' | 'right'
}

const auth = useAuthStore()
const route = useRoute()
const cfgStore = useConfigStore()

const props = defineProps<{
  seriesData: SeriesInput[]
  xMin?: string
  xMax?: string
  cursorTime?: string
  topLeftAxisName?: string
  topRightAxisName?: string
  bottomLeftAxisName?: string
  bottomRightAxisName?: string
  thirdLeftAxisName?: string
  thirdRightAxisName?: string
}>()

const chartOptions = ref<EChartsOption>({})
const chartRef = ref<InstanceType<typeof ECharts> | null>(null)
const device = useDeviceStore()

const visibleSubplots = computed<number[]>(() => {
  const allowed = auth.hasFullLinkAccess ? [0, 1, 2] : auth.hasBasicLinkAccess ? [0, 1] : [0]
  return allowed.filter((index) =>
    props.seriesData.some((s) => s.subplotIndex === index && s.data.length),
  )
})

function isSubplotVisible(index: number): boolean {
  return visibleSubplots.value.includes(index)
}

const measurements: Record<string, { label: string; unit: string; color: string }> = {
  'Weather station rainfall': { label: 'Rainfall', unit: 'mm', color: '#67ccff' },
  'Weather station temp': { label: 'Temperature', unit: '°C', color: '#ffad73' },
  'TRSL A': { label: 'TRSL A', unit: 'dB', color: '#c4b5fd' },
  'TRSL B': { label: 'TRSL B', unit: 'dB', color: '#ed99df' },
  'HW temp A': { label: 'Radio A', unit: '°C', color: '#63e8b4' },
  'HW temp B': { label: 'Radio B', unit: '°C', color: '#b8da5b' },
  'Rain intensity': { label: 'Rain rate', unit: 'mm/h', color: '#61e3dc' },
  'Pred temp A': { label: 'Estimate A', unit: '°C', color: '#fadb69' },
  'Pred temp B': { label: 'Estimate B', unit: '°C', color: '#ff90ac' },
}

function measurement(name: string) {
  const item = measurements[name]
 return item ? {...item,label:t(item.label)} : { label: name, unit: '', color: token('text') }
}

const seriesNames = computed(() =>
  props.seriesData.filter((s) => isSubplotVisible(s.subplotIndex)).map((s) => s.name),
)

function computeDefaultLegendSelected(): Record<string, boolean> {
  const hiddenByDefault: Record<number, string[]> =
    route.name === 'rain' ? { 1: ['temp'] } : { 1: ['trsl'] }

  const selected: Record<string, boolean> = {}

  for (const s of props.seriesData) {
    if (!isSubplotVisible(s.subplotIndex)) continue

    const hiddenList = hiddenByDefault[s.subplotIndex] ?? []
    selected[s.name] = !hiddenList.some((h) => s.name.toLowerCase().includes(h.toLowerCase()))
  }

  // A station or link may report only one of the normally hidden series.
  for (const index of visibleSubplots.value) {
    const group = props.seriesData.filter((series) => series.subplotIndex === index)
    if (!group.some((series) => selected[series.name])) {
      group.forEach((series) => {
        selected[series.name] = true
      })
    }
  }
  return selected
}

// live legend state
const legendSelectedState = ref<Record<string, boolean>>({})

function isSeriesVisible(name: string) {
  return legendSelectedState.value[name] !== false
}

function hasVisibleSeriesForAxis(subplot: number, side: 'left' | 'right') {
  if (!isSubplotVisible(subplot)) return false

  return props.seriesData.some((s) => {
    if (s.subplotIndex !== subplot) return false
    if (s.yAxisSide !== side) return false
    if (!s.data.length) return false
    return isSeriesVisible(s.name)
  })
}

function createYAxisConfig(
  name: string,
  gridIndex: number,
  position: 'left' | 'right',
): YAXisComponentOption {
  const temperature = name.toLowerCase().includes('temp')
  const matching = props.seriesData.filter(
    (s) =>
      s.subplotIndex === visibleSubplots.value[gridIndex] &&
      s.yAxisSide === position &&
      isSeriesVisible(s.name),
  )
  const showAxis = matching.length > 0
  const color = matching.length === 1 ? measurement(matching[0].name).color : token('text')
  const axis: YAXisComponentOption = {
    type: 'value',
    gridIndex,
    position,
    show: showAxis,
    scale: true,
    minInterval: temperature ? 1 : 0.1,
    splitNumber: device.isMobile ? 3 : 4,
    axisTick: { show: false },
    axisLine: { show: true, lineStyle: { color: token('border-control') } },
    splitLine: { show: false },
    axisLabel: {
      color,
      fontSize: 11,
      fontFamily: token('font-mono'),
      margin: 5,
      hideOverlap: true,
      formatter: (value: number) =>
        Number.isFinite(value) ? String(+value.toFixed(temperature ? 0 : 1)) : '',
    },
  }
  if (showAxis && !device.isMobile) {
    axis.name = visibleSubplots.value.length > 1 ? measurement(matching[0].name).unit : name
    axis.nameRotate = 90
    axis.nameLocation = 'middle'
    axis.nameGap = 44
    axis.nameTextStyle = {
      fontSize: 11,
      color: token('text'),
      fontFamily: token('font-sans'),
    }
  }
  return axis
}

function createCursorMarkline(
  id: string,
  xAxisIndex: number,
  yAxisIndex: number,
): LineSeriesOption {
  return {
    id,
    type: 'line',
    data: [],
    xAxisIndex,
    yAxisIndex,
    silent: true,
    showSymbol: false,
    lineStyle: { width: 0 },
    markLine: {
      symbol: 'none',
      label: { show: false },
      lineStyle: { type: 'solid', color: token('danger'), width: 2 },
      data: props.cursorTime ? [{ xAxis: props.cursorTime }] : [],
    },
  }
}

function buildGrids(subplotCount: number) {
  const sideMargin = device.isMobile ? 36 : 62
  const gap = subplotCount > 1 ? 8 : 0
  const height = (100 - gap * (subplotCount - 1)) / subplotCount
  return Array.from({ length: subplotCount }, (_, index) => ({
    left: sideMargin,
    right: sideMargin,
    top: subplotCount === 1 ? 10 : `${5 + index * (height + gap) * 0.84}%`,
    ...(subplotCount === 1 ? { bottom: 26 } : { height: `${height * 0.84}%` }),
  }))
}

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
function tooltipFormatter(params) {
  const items = Array.isArray(params) ? params : [params]
  if (!items.length) return ''

  const header = datetimeFormat(items[0].axisValue, cfgStore.datetimeFormat)
  const desiredOrder = props.seriesData
    .filter((s) => isSubplotVisible(s.subplotIndex))
    .map((s) => s.name)

  const map = new Map(items.map((p) => [p.seriesName, p]))
  const sorted = desiredOrder.map((n) => map.get(n)).filter(Boolean)

  const lines = sorted.map((p) => {
    const v = p?.data?.[1]
    const { label, unit } = measurement(p.seriesName)
    const valText = Number.isFinite(v) ? String(+v.toFixed(2)) + ' ' + unit : t('No sample')
    return `${p.marker}${escapeText(label)}  ${valText}`
  })
  return [
    escapeText(header) + ' ' + (cfgStore.datetimeFormat === 'UTC' ? 'UTC' : t('Prague')),
    ...lines,
  ].join('<br/>')
}

// ----------------------------
// build options
// ----------------------------

function buildOptions() {
  const series: SeriesOption[] = []

  for (const seriesItem of props.seriesData) {
    if (!isSubplotVisible(seriesItem.subplotIndex)) continue

    const convertedData: [string, number | null][] = seriesItem.data.map((d) => [d.time, d.value])
    const color = measurement(seriesItem.name).color

    const subplotIndex = seriesItem.subplotIndex
    const gridIndex = visibleSubplots.value.indexOf(subplotIndex)
    const ySide = seriesItem.yAxisSide
    const yAxisOffset = ySide === 'left' ? 0 : 1
    const yAxisIndex = gridIndex * 2 + yAxisOffset

    series.push({
      name: seriesItem.name,
      type: 'line',
      data: convertedData,
      showSymbol: false,
      sampling: 'lttb',
      itemStyle: { color },
      lineStyle: { width: 1.5, color },
      xAxisIndex: gridIndex,
      yAxisIndex,
    })
  }

  const activeXAxisIndices = visibleSubplots.value.map((subplot, gridIndex) => {
    const yIndex = gridIndex * 2 + (hasVisibleSeriesForAxis(subplot, 'left') ? 0 : 1)
    series.push(createCursorMarkline('cursor-' + subplot, gridIndex, yIndex))
    return gridIndex
  })

  const subplotCount = visibleSubplots.value.length

  const grids = buildGrids(subplotCount)

  const dayView =
    props.xMin && props.xMax && Date.parse(props.xMax) - Date.parse(props.xMin) <= 86400000
  const tickLabel = new Intl.DateTimeFormat('en-GB', {
    timeZone: cfgStore.datetimeFormat,
    ...(dayView ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }),
  })
  const xAxes: XAXisComponentOption[] = visibleSubplots.value.map((_, gridIndex) => {
    const isLastVisible = gridIndex === visibleSubplots.value.length - 1
    const DAY_MS = 1000 * 60 * 60 * 24

    return {
      type: 'time',
      gridIndex,
      min: props.xMin,
      max: props.xMax,
      minInterval: dayView ? 3600000 : DAY_MS,
      splitNumber: device.isMobile ? 4 : 7,
      axisLabel: {
        show: isLastVisible,
        fontSize: 11,
        formatter: (time: number) => tickLabel.format(time),
        color: token('text'),
        fontFamily: token('font-mono'),
        hideOverlap: true,
      },
      axisLine: { lineStyle: { color: token('border-control') } },
      splitLine: { show: true, lineStyle: { color: token('border') } },
      axisPointer: { label: { show: false } },
    }
  })

  const axisNamesBySubplot: Record<number, { left: string; right: string }> = {
    0: {
      left: props.topLeftAxisName ?? 'Top left',
      right: props.topRightAxisName ?? 'Top right',
    },
    1: {
      left: props.bottomLeftAxisName ?? 'Bottom left',
      right: props.bottomRightAxisName ?? 'Bottom right',
    },
    2: {
      left: props.thirdLeftAxisName ?? 'Third left',
      right: props.thirdRightAxisName ?? 'Third right',
    },
  }

  const yAxes: YAXisComponentOption[] = visibleSubplots.value.flatMap((subplotIndex, gridIndex) => [
    createYAxisConfig(axisNamesBySubplot[subplotIndex].left, gridIndex, 'left'),
    createYAxisConfig(axisNamesBySubplot[subplotIndex].right, gridIndex, 'right'),
  ])

  chartOptions.value = {
    useUTC: cfgStore.datetimeFormat === 'UTC',
    backgroundColor: token('surface'),
    animation: false,
    textStyle: { fontFamily: token('font-sans'), color: token('text') },

    axisPointer: {
      animation: false,
      link: [{ xAxisIndex: activeXAxisIndices }],
      label: {
        backgroundColor: token('border-control'),
        color: token('text'),
        fontFamily: token('font-mono'),
      },
      triggerTooltip: true,
      snap: true,
    },

    tooltip: {
      trigger: 'axis',
      confine: true,
      transitionDuration: 0,
      enterable: false,
      formatter: tooltipFormatter,
      axisPointer: {
        type: 'line',
        label: {
          backgroundColor: token('border-control'),
          color: token('text'),
          fontSize: 12,
          fontFamily: token('font-mono'),
        },
      },
      textStyle: {
        color: token('text'),
        fontSize: 12,
        fontFamily: token('font-mono'),
      },
      backgroundColor: token('surface-inset'),
      borderColor: token('border'),
      borderWidth: 1,
      padding: device.isMobile ? 4 : 8,
    },

    legend: {
      show: false,
      data: seriesNames.value,
      selected: { ...legendSelectedState.value },
    },

    grid: grids,
    xAxis: xAxes,
    yAxis: yAxes,
    series,

    dataZoom: [
      {
        type: 'inside',
        xAxisIndex: activeXAxisIndices,
        filterMode: 'none',
        zoomOnMouseWheel: false,
        moveOnMouseMove: true,
        moveOnMouseWheel: false,
      },
    ],
  }
}

let rebuildQueued = false
function scheduleRebuild() {
  if (rebuildQueued) return
  rebuildQueued = true
  requestAnimationFrame(() => {
    rebuildQueued = false
    // A touch tooltip can otherwise keep showing a sample from the previous range.
    chartRef.value?.dispatchAction({ type: 'hideTip' })
    buildOptions()
  })
}

function toggleSeries(name: string) {
  if (isSeriesVisible(name) && seriesNames.value.filter(isSeriesVisible).length === 1) return
  legendSelectedState.value[name] = !isSeriesVisible(name)
  scheduleRebuild()
}

onMounted(async () => {
  await document.fonts.ready
  legendSelectedState.value = computeDefaultLegendSelected()
  buildOptions()
})

// Keep series choices when the time range or station changes.
watch(
  [
    () => props.seriesData,
    () => props.xMin,
    () => props.xMax,
    () => device.isMobile,
    () => cfgStore.datetimeFormat,
  ],
  scheduleRebuild,
  { flush: 'post' },
)

watch(
  () => props.cursorTime,
  (cursor) => {
    const series: LineSeriesOption[] = visibleSubplots.value.map((subplot) => ({
      id: 'cursor-' + subplot,
      markLine: { data: cursor ? [{ xAxis: cursor }] : [] },
    }))
    // The Vue wrapper owns the full option. Patch only the frame markers on ECharts.
    chartRef.value?.chart?.setOption({ series })
  },
)
</script>

<template>
  <div class="series-chart">
    <div class="series-keys" role="group" :aria-label="t('Visible series')">
      <button
        v-for="name in seriesNames"
        :key="name"
        class="series-key"
        :aria-pressed="isSeriesVisible(name)"
        @click="toggleSeries(name)"
      >
        <span :style="{ backgroundColor: measurement(name).color }"></span>
        {{ measurement(name).label }} ({{ measurement(name).unit }})
      </button>
    </div>
    <ECharts ref="chartRef" :option="chartOptions" autoresize class="graph" />
  </div>
</template>
<style scoped>
.series-chart {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.series-keys {
  display: flex;
  justify-content: center;
  gap: var(--s1) var(--s3);
  flex-wrap: wrap;
}
.series-key {
  display: flex;
  align-items: center;
  gap: var(--s1);
  font-size: var(--caption-size);
  color: var(--text);
  min-height: var(--s5);
}
.series-key span {
  width: 12px;
  height: 3px;
  border-radius: 2px;
}
.series-key[aria-pressed='false'] {
  color: var(--muted);
  text-decoration: line-through;
}
.series-key[aria-pressed='false'] span {
  opacity: 0.4;
}
.graph {
  flex: 1;
  min-height: 0;
  width: 100%;
}
</style>
