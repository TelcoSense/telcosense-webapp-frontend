<script setup lang="ts">
import { cs, t } from '@/locale'
import { computed } from 'vue'
import { useNow } from '@vueuse/core'
import { useLandingMotion } from '@/composables/useLandingMotion'

const motion = useLandingMotion()

const projects = [
  {
    name: 'TelcoRain',
    id: 'SS06020416',
    start: '2023-04',
    end: '2025-12',
    colour: 'var(--rain)',
    summary: (completed: boolean) =>
      cs.value
        ? `${completed ? 'Mapovali jsme' : 'Mapujeme'} intenzitu srážek ze změn síly signálu na komerčních mikrovlnných spojích.`
        : `We ${completed ? 'mapped' : 'map'} rainfall intensity from changes in signal strength along commercial microwave links.`,
  },
  {
    name: 'TelcoTemp',
    id: 'SS07020434',
    start: '2024-04',
    end: '2026-06',
    colour: 'var(--temp)',
    summary: (completed: boolean) =>
      cs.value
        ? `${completed ? 'Trénovali jsme' : 'Trénujeme'} modely, které z údajů senzorů uvnitř mikrovlnných rádiových jednotek odhadují teplotu vzduchu mezi meteostanicemi.`
        : `We ${completed ? 'trained' : 'train'} models to estimate air temperature from sensors inside microwave radios, filling gaps between weather stations.`,
  },
  {
    name: 'MultiGIS4Rivers',
    id: 'TQ14000002',
    start: '2025-06',
    end: '2028-05',
    colour: 'var(--accent)',
    summary: (completed: boolean) =>
      cs.value
        ? `Mezinárodní projekt CHIST-ERA ${completed ? 'zkoumal' : 'zkoumá'} říční ekosystémy v Brazílii, ve Španělsku a na česko-polském pomezí. ${completed ? 'Kombinovali jsme' : 'Kombinujeme'} družicové snímky s daty z mikrovlnných spojů a měřeními z vlastních záznamníků.`
        : `This international CHIST-ERA project ${completed ? 'studied' : 'studies'} river ecosystems in Brazil, Spain and along the Czech–Polish border. We ${completed ? 'combined' : 'combine'} satellite imagery with CML data and readings from our custom-built loggers.`,
  },
  {
    name: 'Disturbance monitoring',
    id: 'SQ02010256',
    start: '2026-03-01',
    end: '2029-02-28',
    colour: 'var(--visited)',
    summary: (completed: boolean) =>
      cs.value
        ? `${completed ? 'Pracovali jsme na vývoji autonomního multisenzorového systému' : 'Vyvíjíme autonomní multisenzorový systém'} pro sledování toho, kdy a kam do klidových území Krkonošského národního parku proniká hluk a umělé světlo způsobené lidskou činností.`
        : `${completed ? 'We worked on' : 'We’re developing'} an autonomous multisensor system to track when and where noise and artificial light from human activity reach the quiet zones of Krkonoše National Park.`,
  },
]
const first = Math.min(...projects.map((p) => Number(p.start.slice(0, 4))))
const last = Math.max(...projects.map((p) => Number(p.end.slice(0, 4))))
const years = Array.from({ length: last - first + 1 }, (_, index) => first + index)
function month(date: string) {
  return (Number(date.slice(0, 4)) - first) * 12 + Number(date.slice(5, 7))
}
const label = computed(
  () =>
    new Intl.DateTimeFormat(cs.value ? 'cs-CZ' : 'en-GB', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
)
function format(date: string) {
  return label.value.format(new Date(date))
}

// Month-only end dates include the whole month. Full dates include the last day in Brno.
const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Prague',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const now = useNow({ interval: 60_000 })
const today = computed(() => calendar.format(now.value))
function status(project: (typeof projects)[number]) {
  if (today.value.slice(0, project.start.length) < project.start) return 'Upcoming'
  if (today.value.slice(0, project.end.length) > project.end) return 'Completed'
  return 'Ongoing'
}

const timeline = computed(() =>
  projects.map((project) => {
    const state = status(project)
    return { ...project, status: state, summary: project.summary(state === 'Completed') }
  }),
)

const marker = computed(() => {
  const [year, m, day] = today.value.split('-').map(Number)
  if (year < first || year > last) return
  const daysInMonth = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const position = month(today.value) - 1 + (day - 0.5) / daysInMonth
  return (position / (years.length * 12)) * 100 + '%'
})
</script>
<template>
  <section
    class="section container"
    id="projects"
    :style="{ '--years': years.length, '--today': marker }"
  >
    <div class="timeline-heading">
      <h2>{{ t('Research projects') }}</h2>
      <div class="years mono" aria-hidden="true">
        <span v-for="year in years" :key="year">{{ year }}</span>
        <span v-if="marker" class="today-label">{{ t('Today') }}</span>
      </div>
    </div>
    <ol>
      <li
        v-for="project in timeline"
        :key="project.id"
        :data-status="project.status"
        :style="{ '--project': project.colour }"
      >
        <div class="details">
          <h3>
            <a
              :href="'https://starfos.tacr.cz/en/projekty/' + project.id"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t(project.name) }}<span class="mono">{{ project.id }}</span>
            </a>
          </h3>
          <span
            class="status mono"
            :data-project-pulse="motion && project.status === t('Ongoing') ? '' : undefined"
            >{{ t(project.status) }}</span
          >
          <p class="muted">{{ project.summary }}</p>
        </div>
        <div
          class="schedule"
          :style="{ '--start': month(project.start), '--end': month(project.end) + 1 }"
        >
          <div class="years mono" aria-hidden="true">
            <span v-for="year in years" :key="year">{{ year }}</span>
          </div>
          <div class="track" aria-hidden="true">
            <div class="bar"></div>
            <div v-if="marker" class="today-line"></div>
          </div>
          <p class="dates mono">
            <time :datetime="project.start">{{ format(project.start) }}</time> –
            <time :datetime="project.end">{{ format(project.end) }}</time>
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>
<style scoped>
section {
  scroll-margin-top: var(--header);
}
.timeline-heading,
li {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: var(--s7);
}
.timeline-heading {
  align-items: start;
}
.timeline-heading .years {
  position: relative;
  padding-block: var(--s2) var(--s6);
}
.today-label {
  position: absolute;
  bottom: var(--s1);
  left: clamp(3ch, var(--today), 100% - 3ch);
  transform: translateX(-50%);
  color: var(--accent);
  font-size: var(--caption-size);
}
.years {
  display: grid;
  grid-template-columns: repeat(var(--years), 1fr);
  font-size: var(--ui-size);
  text-align: center;
  color: var(--muted);
}
li {
  border-top: 1px solid var(--border);
}
.details {
  container-type: inline-size;
  padding-block: var(--s5);
}
a {
  display: grid;
  grid-template-columns: minmax(0, 1fr) max-content;
  align-items: center;
  gap: var(--s3);
  color: var(--project);
}
@container (max-width: 21rem) {
  h3 {
    font-size: var(--h4-size);
  }
}
a span {
  font-size: var(--caption-size);
  font-weight: 400;
  letter-spacing: normal;
  color: var(--muted);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
a:hover span {
  color: inherit;
}
.status {
  display: flex;
  margin-top: var(--s2);
  font-size: var(--caption-size);
  color: var(--muted);
}
[data-status='Ongoing'] .status {
  color: var(--accent);
}
[data-project-pulse] {
  width: fit-content;
  animation: status-glow 3.2s ease-in-out infinite;
}
@keyframes status-glow {
  50% {
    filter: drop-shadow(0 0 5px var(--accent));
  }
}
[data-status='Completed'] .status {
  color: var(--info);
}
[data-status='Completed'] .status::before {
  content: none;
}
.details p {
  margin-top: var(--s2);
  font-size: var(--ui-size);
}
.schedule {
  position: relative;
  display: grid;
  grid-template-columns: repeat(calc(var(--years) * 12), minmax(0, 1fr));
  background: linear-gradient(to right, var(--border) 1px, transparent 1px) left top /
    calc(100% / var(--years)) 100%;
  box-shadow: inset -1px 0 var(--border);
}
.schedule .years,
.track {
  grid-column: 1 / -1;
}
.schedule .years {
  display: none;
}
.today-line {
  position: absolute;
  inset-block: 0;
  left: calc(var(--today) - 0.5px);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1px;
  background: color-mix(in srgb, var(--accent) 70%, transparent);
}
[data-status='Ongoing'] .today-line::after {
  content: '';
  flex: none;
  width: var(--s3);
  height: var(--s3);
  background: var(--project);
  border: 2px solid var(--bg);
  border-radius: 50%;
}
.track {
  position: relative;
  display: grid;
  align-items: center;
  grid-template-columns: subgrid;
}
.bar,
.dates {
  grid-column: var(--start) / var(--end);
}
.bar {
  height: var(--s4);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--project) 48%, var(--surface)),
    var(--project)
  );
}
[data-status='Completed'] .bar {
  height: var(--s2);
  background: color-mix(in srgb, var(--project) 42%, var(--border));
}
.dates {
  position: absolute;
  top: calc(50% + var(--s4));
  justify-self: center;
  width: max-content;
  font-size: var(--caption-size);
  color: var(--text);
  white-space: nowrap;
  background: var(--bg);
}
@media (max-width: 840px) {
  .timeline-heading,
  li {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .timeline-heading {
    margin-bottom: var(--s4);
  }
  .timeline-heading .years {
    display: none;
  }
  .schedule .years {
    display: grid;
    font-size: var(--caption-size);
    background: var(--bg);
    padding-bottom: var(--s2);
  }
  .schedule {
    margin-bottom: var(--s5);
  }
  .track {
    height: var(--s5);
  }
  /* Separate timelines only need the dot on an ongoing project. */
  .today-line {
    background: none;
  }
  .dates {
    position: relative;
    top: auto;
    margin-top: var(--s1);
  }
  .details {
    padding-block: var(--s4);
  }
}
</style>
