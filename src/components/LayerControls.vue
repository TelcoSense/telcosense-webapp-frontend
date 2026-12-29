<script setup lang="ts">
import { t } from '@/locale'
import { useActiveLayer } from '@/composables/useActiveLayer'
import { useConfigStore } from '@/stores/config'
import { rainColors } from '@/rain'
import { chmiStops, telcoStops } from '@/temperature'
import { datetimeFormat } from '@/utils'
import { computed, ref, watch } from 'vue'

import { SkipBack, SkipForward, Lock, Play, Pause, Loader } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    mapTarget?: 'main' | 'secondary'
  }>(),
  {
    mapTarget: 'main',
  },
)

const { activeLayerMain, activeLayerSecondary } = useActiveLayer()

function setOpacityMain(e: Event) {
  const v = parseFloat((e.target as HTMLInputElement).value)
  activeLayerMain.value?.setOpacity(v)

  // sync secondary ONLY when locked
  if (config.followPrimary) {
    activeLayerSecondary.value?.setOpacity(v)
  }
}

function setOpacitySecondary(e: Event) {
  const v = parseFloat((e.target as HTMLInputElement).value)
  activeLayerSecondary.value?.setOpacity(v)
}

function findClosestFrameIndex(frames: { timestamp: string }[], targetTs: number) {
  let bestIdx = 0
  let bestDiff = Infinity
  for (let i = 0; i < frames.length; i++) {
    const diff = Math.abs(new Date(frames[i].timestamp).getTime() - targetTs)
    if (diff < bestDiff) {
      bestDiff = diff
      bestIdx = i
    }
  }
  return bestIdx
}

const activeLayer = computed(() =>
  props.mapTarget === 'secondary' ? activeLayerSecondary.value : activeLayerMain.value,
)

const config = useConfigStore()

function colorFromTemp(temp: number) {
  const stops = activeLayer.value?.id === 'tempchmi' ? chmiStops : telcoStops
  for (let i = stops.length - 1; i >= 0; i--) {
    if (temp >= stops[i].value) return stops[i].color
  }
  return stops[0].color
}

const isTemperatureLayer = computed(() => {
  const id = activeLayer.value?.id
  return id === 'tempcz' || id === 'tempchmi'
})

const isFollowingPrimaryOnSecondary = computed(() => {
  return props.mapTarget === 'secondary' && config.followPrimary
})

const disablePrev = computed(
  () => !activeLayer.value || activeLayer.value.currentIndex <= 0 || activeLayer.value.isPlaying,
)
const disableNext = computed(
  () =>
    !activeLayer.value ||
    activeLayer.value.currentIndex >= activeLayer.value.frames.length - 1 ||
    activeLayer.value.isPlaying,
)

function togglePlayback() {
  activeLayer.value?.toggle()
}

function onSliderChanged(event: Event) {
  const index = parseInt((event.target as HTMLInputElement).value)
  activeLayer.value?.showFrame(index)
}

const sliderIndex = ref(0)

watch(
  () => activeLayer.value?.currentIndex,
  (index) => {
    if (index != null) sliderIndex.value = index
  },
  { immediate: true },
)

watch(
  () => activeLayerMain.value?.currentTimestamp ?? null,
  async (ts) => {
    if (props.mapTarget !== 'main') return
    if (!ts) return

    const secondary = activeLayerSecondary.value
    if (!secondary || secondary.isPlaying) return
    if (!secondary.frames.length) return
    if (!config.followPrimary) return

    const now = new Date()
    if (config.layerSwitchedTime && now.getTime() - config.layerSwitchedTime.getTime() < 100) {
      return
    }

    const targetTs = +new Date(ts)
    const idx = findClosestFrameIndex(secondary.frames, targetTs)

    if (idx !== secondary.currentIndex) {
      secondary.showFrame(idx)
    }
  },
  { flush: 'post' },
)

const sliderLabel = computed(() =>
  activeLayer.value && activeLayer.value.frames.length
    ? `${sliderIndex.value + 1} ${t('of')} ${activeLayer.value.frames.length}`
    : '—',
)

const frameColors = computed(() => {
  if (!activeLayer.value) return []

  return activeLayer.value.frames.map((frame) => {
    const v = frame.median_temperature_c ?? frame.rain_score
    if (v == null) return 'rgba(0,0,0,0)'

    if (isTemperatureLayer.value) {
      return colorFromTemp(v)
    }

    // normal rain layer behavior
    const idx = Math.floor(v * rainColors.length)
    return rainColors[Math.min(rainColors.length - 1, Math.max(0, idx))]
  })
})

const sliderGradient = computed(() => {
  const colors = frameColors.value
  const n = colors.length

  const base = 'linear-gradient(to right, var(--border-control) 0%, var(--border-control) 100%)' // gray-600
  if (!n) return base

  const overlay = `linear-gradient(to right, ${colors
    .map((c, i) => {
      const a = (i / n) * 100
      const b = ((i + 1) / n) * 100
      // keep transparent segments transparent; they'll reveal the base gray layer
      return `${c} ${a}% ${b}%`
    })
    .join(', ')})`

  // overlay on top of gray base
  return `${overlay}, ${base}`
})

const currentTime = computed(() => {
  const frame = activeLayer.value?.frames[sliderIndex.value]
  return frame ? datetimeFormat(frame.timestamp, config.datetimeFormat) : '—'
})

function setSpeed(event: Event) {
  activeLayer.value?.setAnimationSpeed(1000 / (event.target as HTMLInputElement).valueAsNumber)
}
</script>
<template>
  <div
    v-if="activeLayer && !config.chartsCoverMap"
    class="playback"
    :class="{
      expanded: config.layerControlsVisible && activeLayer.frames.length,
      secondary: mapTarget === 'secondary',
    }"
  >
    <div v-if="!activeLayer.frames.length" class="frame-summary" role="status">
      {{
        activeLayer.loading
          ? t('Loading frames…')
          : activeLayer.error
            ? t('Frames unavailable')
            : t('No frames in this range')
      }}
    </div>
    <template v-else-if="config.layerControlsVisible">
      <div class="transport">
        <span>{{ t(activeLayer.name) }}</span>
        <div v-if="!isFollowingPrimaryOnSecondary" class="step-controls">
          <button
            @click="activeLayer.changeFrame(-1)"
            :disabled="disablePrev"
            :aria-label="t('Previous frame')"
            :title="t('Previous frame')"
          >
            <SkipBack :size="18" />
          </button>
          <button
            @click="togglePlayback"
            class="play"
            :aria-label="activeLayer.isPlaying ? t('Pause playback') : t('Play playback')"
            :title="activeLayer.isPlaying ? t('Pause playback') : t('Play playback')"
          >
            <Pause v-if="activeLayer.isPlaying" :size="18" /><Play v-else :size="18" />
          </button>
          <button
            @click="activeLayer.changeFrame(1)"
            :disabled="disableNext"
            :aria-label="t('Next frame')"
            :title="t('Next frame')"
          >
            <SkipForward :size="18" />
          </button>
        </div>
        <Lock v-else :size="18" :aria-label="t('Synchronized with primary map')" />
      </div>
      <div class="frame-meta mono">
        <span><span class="sr-only">{{ t('Current frame') }} </span>{{ currentTime }}</span>
        <Loader v-if="activeLayer.frameLoading" :size="16" :aria-label="t('Loading frame')" />
        <span>{{ sliderLabel }}</span>
      </div>
      <input
        v-if="activeLayer.frames.length"
        type="range"
        :aria-label="t('Current frame')"
        min="0"
        :max="activeLayer.frames.length - 1"
        :aria-valuetext="currentTime"
        v-model.number="sliderIndex"
        @change="onSliderChanged"
        :disabled="
          activeLayer.isPlaying || activeLayer.frameLoading || isFollowingPrimaryOnSecondary
        "
        :key="activeLayer.id"
        class="timeline-range"
        :style="{ '--track-bg': sliderGradient }"
      />
      <div v-if="activeLayer.frames.length" class="frame-meta mono muted">
        <span>{{ datetimeFormat(activeLayer.frames[0].timestamp, config.datetimeFormat) }}</span>
        <span>{{
          datetimeFormat(
            activeLayer.frames[activeLayer.frames.length - 1].timestamp,
            config.datetimeFormat,
          )
        }}</span>
      </div>
      <div v-if="!isFollowingPrimaryOnSecondary" class="adjustments">
        <label
          >{{ t('Opacity') }}
          <input
            type="range"
            :aria-label="t('Opacity')"
            min="0"
            max="1"
            step="0.01"
            :value="activeLayer.opacity"
            @input="mapTarget === 'main' ? setOpacityMain($event) : setOpacitySecondary($event)"
          />
        </label>
        <label
          >{{ t('Speed') }}
          <input
            type="range"
            :aria-label="t('Speed')"
            min="0.1"
            max="10"
            step="0.1"
            :value="1000 / activeLayer.animationSpeed"
            @input="setSpeed"
          />
          <span class="mono">{{ (1000 / activeLayer.animationSpeed).toFixed(1) }} fps</span>
        </label>
      </div>
    </template>
    <button
      v-else
      class="frame-summary"
      :title="t('Show playback controls')"
      @click="config.layerControlsVisible = true"
    >
      {{ t('Current frame') }} <span class="mono">{{ currentTime }}</span>
    </button>
  </div>
</template>
<style scoped>
.transport,
.frame-meta,
.step-controls,
.adjustments label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s1);
}
.transport {
  font-weight: 500;
  margin-bottom: var(--s1);
}
.step-controls button {
  display: grid;
  place-items: center;
  min-width: var(--row);
  min-height: var(--control);
  background: var(--surface-inset);
}
.step-controls .play {
  color: var(--accent);
  background: var(--selected);
}
.step-controls button:disabled {
  opacity: 0.46;
}
.frame-meta,
.adjustments {
  font-size: var(--caption-size);
  white-space: nowrap;
}
.adjustments {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
  gap: var(--s4);
  margin-top: var(--s1);
}
.adjustments label {
  gap: var(--s2);
}
input[type='range'] {
  display: block;
  width: 100%;
  min-width: 0;
  height: 28px;
  cursor: pointer;
  touch-action: pan-y;
}
input:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.timeline-range {
  appearance: none;
  background: transparent;
}
.timeline-range::-webkit-slider-runnable-track {
  height: 8px;
  border-radius: var(--radius-sm);
  background: var(--track-bg);
}
.timeline-range::-moz-range-track {
  height: 8px;
  border-radius: var(--radius-sm);
  background: var(--track-bg);
}
.timeline-range::-webkit-slider-thumb {
  appearance: none;
  width: 18px;
  height: 18px;
  margin-top: -5px;
  border: 2px solid var(--surface-inset);
  border-radius: 50%;
  background: var(--text);
}
.timeline-range::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border: 2px solid var(--surface-inset);
  border-radius: 50%;
  background: var(--text);
}
.frame-summary {
  min-height: var(--row);
  padding: var(--s2) var(--s3);
}
@media (max-width: 440px), (max-height: 520px) {
  .adjustments {
    gap: var(--s3);
  }
  .adjustments label {
    gap: var(--s1);
  }
}
@media (pointer: coarse) {
  .step-controls button {
    min-height: var(--row);
  }
  input[type='range'] {
    height: 32px;
  }
}
</style>
