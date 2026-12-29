<script setup lang="ts">
import { t } from '@/locale'
import { useConfigStore } from '@/stores/config'
import { datetimeFormat, parseMapTime } from '@/utils'
import { computed, ref } from 'vue'

const config = useConfigStore()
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

function apply() {
  if (error.value || from.value === null || to.value === null) return
  config.setToHistoric(new Date(from.value).toISOString(), new Date(to.value).toISOString())
  calendar.value?.close()
}
</script>

<template>
  <div class="map-time">
    <div class="map-period" role="group" :aria-label="t('Time mode')">
      <button :aria-pressed="config.realtime" @click="config.setToRealtime()">{{ t('Realtime') }}</button>
      <button :aria-pressed="!config.realtime" aria-haspopup="dialog" @click="chooseRange">
        {{ t('Historic') }}
      </button>
    </div>
    <button class="bounds" :title="t('Choose time range')" aria-haspopup="dialog" @click="chooseRange">
      <span>{{ t('Start') }}</span>
      <time :datetime="config.start ?? undefined">{{ format(config.start) }}</time>
      <span>{{ t('End') }}</span>
      <time :datetime="config.end ?? undefined">{{ format(config.end) }}</time>
    </button>
    <dialog ref="calendar" class="panel" aria-labelledby="range-title" @keydown.esc.stop>
      <form class="stack" @submit.prevent="apply">
        <h2 id="range-title">{{ t('Historic time range') }}</h2>
        <p class="caption">
          {{ t('Choose up to 31 days in') }}
          {{ config.datetimeFormat === 'UTC' ? 'UTC' : t('Prague local time') }}.
        </p>
        <label class="field"
          >{{ t('Start') }}<input type="datetime-local" class="input" v-model="start" :max="latest" required
        /></label>
        <label class="field"
          >{{ t('End') }}<input type="datetime-local" class="input" v-model="end" :max="latest" required
        /></label>
        <p v-if="error" class="field-error" role="alert">{{ t(error) }}</p>
        <div class="row">
          <button type="button" class="button" @click="calendar?.close()">{{ t('Cancel') }}</button>
          <button type="submit" class="button primary" :disabled="!!error">{{ t('Apply range') }}</button>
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
  margin: auto;
  width: min(94vw, 22rem);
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
.caption {
  margin-top: calc(-1 * var(--s2));
}
.input {
  min-width: 0;
}
.row {
  justify-content: flex-end;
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
