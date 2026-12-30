<script setup lang="ts">
import type L from 'leaflet'
import MapAvailability from '@/components/MapAvailability.vue'
import { useActiveLayer } from '@/composables/useActiveLayer'
import { useImageLayer } from '@/composables/useImageLayer'
import { useMap } from '@/composables/useMap'
import { mapProducts } from '@/mapProducts'
import { useRoute } from 'vue-router'
import { t } from '@/locale'
import { useConfigStore } from '@/stores/config'
import { datetimeFormat, parseMapTime } from '@/utils'
import { computed, ref } from 'vue'

const config = useConfigStore()
const route = useRoute()
const { primaryMap } = useMap()
const { activeLayerMain, setMainLayer } = useActiveLayer()
const products = computed(() => mapProducts[route.name === 'rain' ? 'rain' : 'temp'])
const preview = ref('')
const showProduct = ref(false)
const selected = computed(() => {
  if (from.value === null || to.value === null) return ''
  const day = new Date(from.value).toISOString().slice(0, 10)
  return new Date(to.value).toISOString().startsWith(day) ? day : ''
})
const visible = ref(false)
const initialMonth = ref('')
const target = computed(() => products.value.find((p) => p.id === preview.value))
const calendar = ref<HTMLDialogElement>()
const start = ref('')
const end = ref('')
const latest = ref('')

function format(value: string | null) {
  return value ? datetimeFormat(value, config.datetimeFormat) : ''
}

function chooseRange() {
  start.value = format(config.start).replace(' ', 'T')
  end.value = format(config.end).replace(' ', 'T')
  latest.value = format(new Date().toISOString()).replace(' ', 'T')
  preview.value = activeLayerMain.value?.id ?? products.value[0].id
  showProduct.value = false
  initialMonth.value = config.end?.slice(0, 7) ?? ''
  visible.value = true
  calendar.value?.showModal()
}

const from = computed(() => parseMapTime(start.value, config.datetimeFormat))
const to = computed(() => parseMapTime(end.value, config.datetimeFormat))
const error = computed(() => {
  if (!start.value || !end.value) return 'Choose both dates and times.'
  if (from.value === null || to.value === null) return 'Choose a valid time in this time zone.'
  if (to.value <= from.value) return 'End must be after start.'
  if (to.value > Date.now()) return 'Choose an end time in the past.'
  if (to.value - from.value > 31 * 86400000) return 'Choose a range of up to 31 days.'
  return ''
})

function pick(day: string) {
  // The upstream counters represent UTC days, even in Prague display mode.
  showProduct.value = true
  start.value = format(day + 'T00:00:00Z').replace(' ', 'T')
  const now = new Date()
  latest.value = format(now.toISOString()).replace(' ', 'T')
  const last = Math.min(Date.parse(day + 'T23:59:00Z'), now.getTime())
  end.value = format(new Date(last).toISOString()).replace(' ', 'T')
}

function apply() {
  if (error.value || from.value === null || to.value === null) return
  const first = new Date(from.value).toISOString()
  const last = new Date(to.value).toISOString()
  const product = target.value
  // Editing only the time fields leaves station and link charts independent of overlays.
  if (showProduct.value && product && primaryMap.value) {
    const layer = useImageLayer('main', product.id)
    config.layerControlsVisible = true
    config.barVisible = true
    const sameRange = !config.realtime && config.start === first && config.end === last
    const switching = product.id !== activeLayerMain.value?.id
    if (switching || sameRange) layer.clear()
    if (switching) {
      layer.setMap(primaryMap.value as L.Map)
      void setMainLayer(layer, product.id, product.label)
    }
    // An unchanged interval does not trigger the shared range watcher.
    if (sameRange) {
      void layer.fetchList(first, last).then(() => {
        if (
          config.start === first &&
          config.end === last &&
          activeLayerMain.value?.id === product.id &&
          layer.frames.value.length
        )
          void layer.showFrame(layer.frames.value.length - 1)
      })
    }
  }
  config.setToHistoric(first, last)
  calendar.value?.close()
}
</script>

<template>
  <div class="map-time">
    <div class="map-period" role="group" :aria-label="t('Time mode')">
      <button :aria-pressed="config.realtime" @click="config.setToRealtime()">
        {{ t('Realtime') }}
      </button>
      <button :aria-pressed="!config.realtime" aria-haspopup="dialog" @click="chooseRange">
        {{ t('Historic') }}
      </button>
    </div>
    <button
      class="bounds"
      :title="t('Choose time range')"
      aria-haspopup="dialog"
      @click="chooseRange"
    >
      <span>{{ t('Start') }}</span>
      <time :datetime="config.start ?? undefined">{{ format(config.start) }}</time>
      <span>{{ t('End') }}</span>
      <time :datetime="config.end ?? undefined">{{ format(config.end) }}</time>
    </button>
    <dialog
      ref="calendar"
      class="panel"
      aria-labelledby="range-title"
      @close="visible = false"
      @keydown.esc.stop
    >
      <form class="range-layout" @submit.prevent="apply">
        <h2 id="range-title">{{ t('Historic time range') }}</h2>
        <div class="stack options">
          <label class="field"
            >{{ t('Browse layer') }}
            <select v-model="preview" class="input" @change="showProduct = true">
              <option v-for="product in products" :key="product.id" :value="product.id">
                {{ t(product.label) }}
              </option>
            </select>
          </label>
          <p class="caption">
            {{ t('Choose up to 31 days in') }}
            {{ config.datetimeFormat === 'UTC' ? 'UTC' : t('Prague local time') }}.
          </p>
          <label class="field"
            >{{ t('Start')
            }}<input type="datetime-local" class="input" v-model="start" :max="latest" required
          /></label>
          <label class="field"
            >{{ t('End')
            }}<input type="datetime-local" class="input" v-model="end" :max="latest" required
          /></label>
          <p v-if="error" class="field-error" role="alert">{{ t(error) }}</p>
          <p v-if="showProduct && target" class="caption source">
            {{ t('Primary map') }} <strong>{{ t(target.label) }}</strong>
          </p>
        </div>
        <MapAvailability
          v-if="visible"
          :layer="preview"
          :selected="selected"
          :initial="initialMonth"
          @pick="pick"
        />
        <div class="row actions">
          <button type="button" class="button" @click="calendar?.close()">{{ t('Cancel') }}</button>
          <button type="submit" class="button primary" :disabled="!!error">
            {{ t('Apply range') }}
          </button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
.map-time {
  display: flex;
  gap: var(--s2);
  align-items: stretch;
}
.bounds {
  display: grid;
  grid-template-columns: auto auto;
  align-content: center;
  align-items: baseline;
  column-gap: var(--s2);
  text-align: left;
  background: var(--surface);
  color: var(--muted);
  border: 1px solid var(--border-control);
  padding: 0 var(--s2);
  font-size: var(--caption-size);
  line-height: 1.25;
}
time {
  font-family: var(--font-mono);
  color: var(--text);
  white-space: nowrap;
}
dialog {
  --muted: color-mix(in srgb, var(--text) 80%, var(--surface));
  --hover: color-mix(in srgb, var(--surface) 88%, var(--text));
  margin: auto;
  width: min(96vw, 43rem);
  max-width: 96vw;
  padding: var(--s3);
  overflow: auto;
  max-height: 94dvh;
  color: var(--text);
}
dialog::backdrop {
  background: color-mix(in srgb, var(--surface-inset) 60%, transparent);
}
h2 {
  font-size: var(--h4-size);
  letter-spacing: -0.02em;
}
.range-layout {
  display: grid;
  grid-template-columns: minmax(0, 16.5rem) minmax(0, 1fr);
  grid-template-rows: auto 1fr auto;
  gap: var(--s3) var(--s5);
}
.coverage {
  grid-column: 2;
  grid-row: 1 / 4;
}
.actions {
  justify-content: flex-end;
}
.options {
  min-width: 0;
  gap: var(--s3);
}
@media (max-width: 42rem) {
  .range-layout {
    display: flex;
    flex-direction: column;
    gap: var(--s2);
  }
  .options {
    container-type: inline-size;
    gap: var(--s2);
  }
  .options .field {
    display: grid;
    grid-template-columns: 4.5em minmax(0, 1fr);
    align-items: center;
  }
  .options .source {
    display: none;
  }
  .options .field:first-child {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .input {
    padding: var(--s1) var(--s2);
  }
  .actions {
    position: sticky;
    bottom: calc(-1 * var(--s3));
    background: var(--surface);
    padding-block: var(--s1);
  }
}
.options .caption {
  margin-top: calc(-1 * var(--s1));
}
.source strong {
  display: block;
  color: var(--text);
  font-size: var(--ui-size);
  font-weight: 500;
}
.input {
  min-width: 0;
}
@container (max-width: 21rem) {
  .options .field,
  .options .field:first-child {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--s1);
  }
}
@media (pointer: coarse) {
  .input {
    font-size: var(--body-size);
  }
}
@media (max-width: 700px) {
  .map-time {
    gap: var(--s1);
  }
  .bounds {
    padding-inline: var(--s1);
    column-gap: var(--s1);
  }
  .map-time .map-period button {
    padding-inline: var(--s2);
    font-size: var(--caption-size);
  }
}
@media (max-width: 740px) {
  .map-time {
    position: absolute;
    top: calc(100% - 44px);
    left: var(--s2);
    right: var(--s2);
    justify-content: space-between;
  }
}
</style>
