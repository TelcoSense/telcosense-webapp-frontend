<script setup lang="ts">
import { api } from '@/api'
import { cs, t } from '@/locale'
import { productPath } from '@/mapProducts'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, ref, shallowRef, watch } from 'vue'

interface Availability {
  expected: number
  days: Record<string, number>
}

const props = defineProps<{ layer: string; selected: string; initial: string }>()
const emit = defineEmits<{ pick: [date: string] }>()
const coverage = shallowRef<Availability>()
const failed = ref(false)
const retry = ref(0)
const hover = ref('')
const today = new Date().toISOString().slice(0, 10)
const thisMonth = today.slice(0, 7)
const month = ref(
  props.initial >= '2025-01' && props.initial <= thisMonth ? props.initial : thisMonth,
)
const locale = computed(() => (cs.value ? 'cs-CZ' : 'en-GB'))
const names = computed(() =>
  Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2025, 0, 6 + i)).toLocaleDateString(locale.value, {
      weekday: 'short',
      timeZone: 'UTC',
    }),
  ),
)

function formatter(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale.value, { ...options, timeZone: 'UTC' })
}

const labels = computed(() => ({
  month: formatter({ month: 'long', year: 'numeric' }),
  short: formatter({ month: 'short' }),
  narrow: formatter({ month: 'narrow' }),
  day: formatter({ day: 'numeric', month: 'short', year: 'numeric' }),
}))

watch(
  [() => props.layer, retry],
  async (_, __, cleanup) => {
    const request = new AbortController()
    cleanup(() => request.abort())
    failed.value = false
    coverage.value = undefined
    hover.value = ''
    try {
      const { data } = await api.get<Availability>(productPath(props.layer) + '/availability', {
        signal: request.signal,
      })
      if (!request.signal.aborted) coverage.value = data
    } catch {
      if (!request.signal.aborted) failed.value = true
    }
  },
  { immediate: true },
)

function daysIn(year: number, index: number) {
  const start = Date.UTC(year, index, 1)
  const length = new Date(Date.UTC(year, index + 1, 0)).getUTCDate()
  return Array.from({ length }, (_, i) => new Date(start + i * 86400000).toISOString().slice(0, 10))
}

const years = Array.from({ length: Number(today.slice(0, 4)) - 2024 }, (_, i) => ({
  year: 2025 + i,
  months: Array.from({ length: 12 }, (_, m) => {
    const days = daysIn(2025 + i, m)
    return { key: days[0].slice(0, 7), days }
  }),
}))
const current = computed(() => years.flatMap((y) => y.months).find((m) => m.key === month.value)!)
const offset = computed(() => (new Date(month.value).getUTCDay() + 6) % 7)
const latest = computed(() =>
  Object.keys(coverage.value?.days ?? {})
    .filter((d) => d <= today && d >= '2025-01-01')
    .sort()
    .pop(),
)
const detail = computed(
  () => hover.value || (props.selected.startsWith(month.value) ? props.selected : ''),
)
function move(delta: number) {
  const date = new Date(month.value)
  date.setUTCMonth(date.getUTCMonth() + delta)
  month.value = date.toISOString().slice(0, 7)
}
function state(day: string) {
  if (day > today) return 'future'
  const n = coverage.value?.days[day]
  return !n ? 'empty' : n === coverage.value?.expected ? 'complete' : 'partial'
}
function describe(day: string) {
  const n = coverage.value?.days[day] ?? 0
  return (
    labels.value.day.format(new Date(day)) +
    ', ' +
    n +
    ' ' +
    t('of') +
    ' ' +
    coverage.value?.expected +
    ' ' +
    t('time slots')
  )
}
function pick(day: string) {
  hover.value = ''
  month.value = day.slice(0, 7)
  emit('pick', day)
}
</script>

<template>
  <section class="coverage" aria-labelledby="coverage-title">
    <div class="row between">
      <h3 id="coverage-title">{{ t('Daily availability') }} (UTC)</h3>
      <button v-if="latest" type="button" class="text-link" @click="pick(latest)">
        {{ t('Latest day') }}
      </button>
    </div>
    <div v-if="failed" class="row" role="status">
      {{ t('Could not load availability.') }}
      <button type="button" class="button" @click="retry++">{{ t('Retry') }}</button>
    </div>
    <p v-else-if="!coverage" role="status">{{ t('Loading…') }}</p>
    <p v-else-if="!latest" role="status">{{ t('No images since 2025') }}</p>
    <template v-else>
      <div class="row key caption">
        <span class="complete">{{ t('Complete') }}</span>
        <span class="partial">{{ t('Partial') }}</span>
        <span class="empty">{{ t('No data') }}</span>
      </div>
      <div class="year caption" aria-hidden="true">
        <span></span>
        <span v-for="m in years[0].months" :key="m.key">
          <span class="long">{{ labels.short.format(new Date(m.key)).slice(0, 3) }}</span>
          <span class="short">{{ labels.narrow.format(new Date(m.key)) }}</span>
        </span>
      </div>
      <div v-for="year in years" :key="year.year" class="year mono">
        <span>{{ year.year }}</span>
        <button
          v-for="m in year.months"
          :key="m.key"
          type="button"
          :aria-label="labels.month.format(new Date(m.key))"
          :title="labels.month.format(new Date(m.key))"
          :aria-pressed="m.key === month"
          :disabled="m.key > thisMonth"
          @click="month = m.key"
        >
          <svg
            :viewBox="'0 0 ' + m.days.length + ' 1'"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect
              v-for="(day, i) in m.days"
              :key="day"
              :x="i"
              width="1"
              height="1"
              :class="state(day)"
            />
          </svg>
        </button>
      </div>
      <div class="row between month">
        <button
          type="button"
          class="button"
          :aria-label="t('Previous month')"
          :disabled="month <= '2025-01'"
          @click="move(-1)"
        >
          <ChevronLeft :size="16" />
        </button>
        <strong>{{ labels.month.format(new Date(month)) }}</strong>
        <button
          type="button"
          class="button"
          :aria-label="t('Next month')"
          :disabled="month >= thisMonth"
          @click="move(1)"
        >
          <ChevronRight :size="16" />
        </button>
      </div>
      <div class="calendar" @mouseleave="hover = ''" @focusout="hover = ''">
        <span v-for="name in names" :key="name" class="caption">{{ name }}</span>
        <span v-for="n in offset" :key="n" />
        <button
          v-for="day in current.days"
          :key="day"
          type="button"
          class="mono"
          :class="state(day)"
          :disabled="day > today"
          :aria-pressed="day === selected"
          :aria-label="describe(day)"
          :title="describe(day)"
          @mouseenter="hover = day"
          @mouseleave="hover = ''"
          @focus="hover = day"
          @click="pick(day)"
        >
          {{ Number(day.slice(-2)) }}
        </button>
      </div>
      <p class="caption detail" role="status">
        {{ detail ? describe(detail) : t('Choose a day to set the time range.') }}
      </p>
    </template>
  </section>
</template>

<style scoped>
.coverage {
  --day-size: 1.875rem;
  container-type: inline-size;
  min-width: 0;
  font-size: var(--ui-size);
}
h3 {
  font-weight: 550;
  font-size: var(--ui-size);
}
.key {
  margin-block: var(--s1);
  gap: var(--s3);
}
.key span::before,
.year svg {
  border-radius: calc(var(--radius-sm) / 2);
}
.key span::before {
  content: '';
  display: inline-block;
  background: var(--coverage);
  width: 0.75em;
  height: 0.75em;
  margin-right: var(--s1);
}
.complete {
  --coverage: var(--accent);
}
.partial {
  --coverage: var(--warning);
}
.empty {
  --coverage: var(--border);
}
.future {
  --coverage: transparent;
}
.year {
  display: grid;
  grid-template-columns: 4.5ch repeat(12, minmax(0, 1fr));
  align-items: center;
  text-align: center;
  gap: 2px;
  font-size: var(--caption-size);
}
.short {
  display: none;
}
@container (max-width: 23rem) {
  .long {
    display: none;
  }
  .short {
    display: inline;
  }
}
.year button {
  padding: var(--s1) 0;
  border: 0;
  background: transparent;
}
.year svg {
  overflow: hidden;
  width: 100%;
  height: 0.75rem;
}
.year rect {
  fill: var(--coverage);
}
.year button:is([aria-pressed='true'], :hover:not(:disabled)) svg {
  outline: 1px solid var(--text);
  outline-offset: 1px;
}
.month {
  margin-block: var(--s1);
}
.month .button {
  padding: var(--s1);
  min-width: var(--day-size);
  min-height: var(--day-size);
}
.calendar {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
  text-align: center;
}
.calendar button {
  min-height: var(--day-size);
  background: var(--surface-inset);
  border: none;
  border-bottom: 3px solid var(--coverage);
}
.calendar button.empty {
  color: var(--muted);
}
.calendar button:hover:not(:disabled),
.calendar button[aria-pressed='true'] {
  background: var(--selected);
  color: var(--text);
  outline: 1px solid var(--accent);
}
.calendar button:disabled {
  visibility: hidden;
}
.detail {
  margin-top: var(--s1);
  font-variant-numeric: tabular-nums;
}
@media (pointer: coarse) {
  .coverage {
    --day-size: 2.25rem;
  }
  .year button {
    min-height: var(--s5);
  }
}
</style>
