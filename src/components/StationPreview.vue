<script setup lang="ts">
import { cs, t } from '@/locale'
import { computed, useTemplateRef } from 'vue'
import { useElementVisibility } from '@vueuse/core'
import { useStation } from '@/composables/useStation'
import MeteoSky from './MeteoSky.vue'

const preview = useTemplateRef('preview')
const nearby = useElementVisibility(preview, { rootMargin: '240px' })
const { scene, reading, history, clockTime, status } = useStation(nearby)
const station = 'https://meteo.telcosense.cz'
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Prague',
  hour: '2-digit',
  minute: '2-digit',
})
const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Prague',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})
const date = computed(
  () =>
    new Intl.DateTimeFormat(cs.value ? 'cs-CZ' : 'en-GB', {
      timeZone: 'Europe/Prague',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }),
)
function decimal(n: number, digits: number) {
  return n.toFixed(digits).replace('.', cs.value ? ',' : '.')
}
function value(number: unknown, digits: number, unit: string) {
  return typeof number === 'number' && Number.isFinite(number)
    ? decimal(number, digits) + ' ' + unit
    : t('No data')
}
const plots = computed(() => {
  const graph = history.value
  const current = reading.value
  if (!graph || !current) return []
  return [
    {
      label: 'Temperature',
      trend: graph.temp,
      color: 'var(--temp)',
      current: current.temp,
      unit: '°C',
      digits: 1,
    },
    {
      label: 'Humidity',
      trend: graph.humi,
      color: 'var(--accent)',
      current: current.humi,
      unit: '%',
      digits: 0,
    },
    {
      label: 'Rain rate',
      trend: graph.rain,
      color: 'var(--rain)',
      current: graph.rain?.latest,
      unit: 'mm/h',
      digits: 2,
    },
    {
      label: 'Wind speed',
      trend: graph.windSpeed,
      color: 'var(--text)',
      current: current.windSpeed,
      unit: 'm/s',
      digits: 1,
    },
  ]
})
</script>
<template>
  <div ref="preview" class="station">
    <a
      :href="station"
      target="_blank"
      rel="noopener noreferrer"
      :aria-label="t('Open TelcoSense Meteo for Technická 12 in Brno')"
    >
      <div class="weather">
        <div class="horizon">
          <MeteoSky :scene="scene" />
          <div class="conditions">
            <div class="location">
              <strong>Technická 12, Brno</strong>
              <span>{{ date.format(clockTime) }}</span>
              <time>{{ localTime.format(clockTime) }}</time>
            </div>
            <div v-if="reading" class="current">
              <div class="temperature">
                <img
                  v-if="scene.icon"
                  :src="'/sky/conditions/' + scene.icon + '.svg'"
                  alt=""
                  width="40"
                  height="40"
                />
                <span>{{ value(reading.temp, 1, '°C') }}</span>
              </div>
              <span v-if="scene.description">{{ t(scene.description) }}</span>
              <span v-if="history && Number.isFinite(reading.rainSum)" class="rain-total">
                {{ value(reading.rainSum, 1, 'mm') }} {{ t('of rain in 24 h') }}
              </span>
            </div>
          </div>
        </div>
        <div
          v-if="history"
          class="plots"
          role="group"
          :aria-label="t('Weather over the past 12 hours')"
        >
          <div v-for="plot in plots" :key="plot.label" class="plot">
            <div class="measurement">
              <span>{{ t(plot.label) }}</span>
              <span class="numeric">{{ value(plot.current, plot.digits, plot.unit) }}</span>
            </div>
            <template v-if="plot.trend">
              <svg viewBox="0 0 720 32" preserveAspectRatio="none" aria-hidden="true">
                <path class="grid-lines" d="M0 0H720V32H0Z" />
                <g class="grid-lines">
                  <path
                    v-for="tick in history.ticks"
                    :key="tick.time"
                    class="tick"
                    :d="'M' + tick.x + ' 0V32'"
                  />
                </g>
                <path class="trace" :d="plot.trend.path" :stroke="plot.color" />
              </svg>
              <div class="limits">
                <span
                  >Max <span class="numeric">{{ decimal(plot.trend.max, plot.digits) }}</span></span
                >
                <span
                  >Min <span class="numeric">{{ decimal(plot.trend.min, plot.digits) }}</span></span
                >
              </div>
            </template>
            <span v-else class="caption">{{ t('History unavailable') }}</span>
          </div>
          <div class="time-axis mono">
            <span
              v-for="tick in history.ticks"
              :key="tick.time"
              class="tick"
              :style="{ left: (tick.x / 720) * 100 + '%' }"
              >{{ clock.format(tick.time) }}</span
            >
          </div>
        </div>
        <dl v-else-if="reading">
          <div>
            <dt>{{ t('Humidity') }}</dt>
            <dd>{{ value(reading.humi, 0, '%') }}</dd>
          </div>
          <div>
            <dt>{{ t('Wind') }}</dt>
            <dd>{{ value(reading.windSpeed, 1, 'm/s') }}</dd>
          </div>
          <div>
            <dt>{{ t('Rain in 24 h') }}</dt>
            <dd>{{ value(reading.rainSum, 1, 'mm') }}</dd>
          </div>
        </dl>
        <dl v-else>
          <div>
            <dt>{{ t('Sunrise') }}</dt>
            <dd>{{ clock.format(scene.sunrise) }}</dd>
          </div>
          <div>
            <dt>{{ t('Sunset') }}</dt>
            <dd>{{ clock.format(scene.sunset) }}</dd>
          </div>
          <div class="station-status">
            <dt class="sr-only">{{ t('Station status') }}</dt>
            <dd>{{ t(status) }}</dd>
          </div>
        </dl>
      </div>
      <div class="station-link row between">
        <h3>TelcoSense Meteo</h3>
        <span>{{ t('Open station') }}</span>
      </div>
    </a>
  </div>
</template>
<style scoped>
.station {
  position: relative;
  container-type: inline-size;
}
.station a {
  color: var(--text);
  display: flex;
  flex-direction: column;
  height: 100%;
}
.weather {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: clamp(280px, 51cqw, 332px);
  background: var(--surface);
}
.horizon {
  min-height: clamp(200px, 36cqw, 250px);
  display: flex;
  flex: 1;
  isolation: isolate;
  position: relative;
  padding: var(--s3);
}
.conditions {
  display: flex;
  position: relative;
  flex: 1;
  justify-content: space-between;
  gap: var(--s2);
}
.location,
.current {
  display: grid;
  min-width: 0;
  gap: var(--s1);
  align-self: flex-start;
  background: linear-gradient(130deg, #142740bd, #203149b5);
  padding: var(--s3) var(--s4);
  font-size: var(--ui-size);
  border: 1px solid #ffffff30;
}
.location strong {
  font-weight: 550;
}
.location time,
.temperature {
  font-size: clamp(1.375rem, 6.6cqw, 2rem);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  letter-spacing: -0.03em;
}
.current {
  align-self: flex-end;
  text-align: right;
  max-width: 49%;
}
.temperature {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--s2);
  white-space: nowrap;
}
.temperature img {
  width: 1.1em;
  height: 1.1em;
  flex: none;
}
dl {
  position: relative;
  display: flex;
  justify-content: space-around;
  align-items: center;
  text-align: center;
  padding: var(--s3) var(--s2);
  background: var(--surface);
  font-size: var(--ui-size);
  gap: var(--s2);
}
dd {
  font-size: var(--h4-size);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.rain-total {
  font-size: var(--caption-size);
}
.plots {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr) max-content;
  align-items: center;
  column-gap: var(--s5);
  row-gap: var(--s3);
  padding: var(--s4) var(--s5) var(--s3);
  font-size: var(--caption-size);
  color: var(--muted);
}
.plot {
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
  align-items: center;
}
.measurement,
.limits {
  display: grid;
  gap: var(--s1);
}
.plots .numeric {
  color: var(--text);
  text-align: left;
}
.measurement .numeric {
  font-size: var(--ui-size);
  font-weight: 500;
}
.limits > span {
  display: flex;
  justify-content: space-between;
  gap: var(--s2);
}
.plots svg {
  display: block;
  width: 100%;
  height: 32px;
  overflow: visible;
  fill: none;
}
.plots path {
  vector-effect: non-scaling-stroke;
}
.grid-lines {
  stroke: var(--border);
}
.trace {
  stroke-width: 1.5;
  stroke-linejoin: round;
}
.time-axis {
  grid-column: 2;
  position: relative;
  height: 1.5em;
  margin-top: calc(-1 * var(--s2));
}
.time-axis .tick {
  position: absolute;
  transform: translateX(-50%);
}
@container (max-width: 460px) {
  .plots {
    column-gap: var(--s3);
    padding: var(--s3);
  }
}
@container (355px < width <= 520px) {
  .tick:nth-child(odd) {
    display: none;
  }
}
@container (max-width: 355px) {
  .tick:not(:nth-child(3n)) {
    display: none;
  }
}
.station-status {
  max-width: 13ch;
  text-align: center;
}
.station-status dd {
  font-size: inherit;
  font-weight: 400;
}
.station-link {
  padding: var(--s4) var(--s5);
  font-size: var(--ui-size);
  background: var(--gradient-sea-glass);
}
h3 {
  font-size: var(--h4-size);
}
.station a:hover .station-link span {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
@container (max-width: 440px) {
  .location,
  .current {
    padding: var(--s2);
    font-size: var(--caption-size);
  }
  dl,
  .station-link {
    font-size: var(--caption-size);
  }
  dd {
    font-size: var(--ui-size);
  }
  .horizon {
    padding: var(--s2);
  }
  .station-link {
    padding: var(--s3);
  }
  .station-status {
    max-width: 12ch;
  }
  h3 {
    font-size: var(--body-size);
  }
  .conditions {
    flex-direction: column;
  }
  .current {
    max-width: 76%;
  }
}
</style>
