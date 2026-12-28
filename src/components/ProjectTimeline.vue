<script setup lang="ts">
const projects = [
  {
    name: 'TelcoRain',
    id: 'SS06020416',
    start: '2023-04',
    end: '2025-12',
    colour: 'var(--rain)',
    summary:
      'Rain weakens microwave signals. We measure the signal loss along each link to map where rain falls and how much reaches the ground.',
  },
  {
    name: 'TelcoTemp',
    id: 'SS07020434',
    start: '2024-04',
    end: '2026-06',
    colour: 'var(--temp)',
    summary:
      'We train models to estimate air temperature from sensors inside microwave radios, filling gaps between weather stations.',
  },
  {
    name: 'MultiGIS4Rivers',
    id: 'TQ14000002',
    start: '2025-06',
    end: '2028-05',
    colour: 'var(--accent)',
    summary:
      'In this international CHIST-ERA project, we combine satellite imagery and field measurements to study river ecosystems in Brazil, Spain and along the Czech–Polish border.',
  },
  {
    name: 'Disturbance monitoring',
    id: 'SQ02010256',
    start: '2026-03-01',
    end: '2029-02-28',
    colour: 'var(--visited)',
    summary:
      'We’re developing an autonomous multisensor system to track when and where noise and artificial light from human activity reach the quiet zones of Krkonoše National Park.',
  },
]
const first = Math.min(...projects.map((p) => Number(p.start.slice(0, 4))))
const last = Math.max(...projects.map((p) => Number(p.end.slice(0, 4))))
const years = Array.from({ length: last - first + 1 }, (_, index) => first + index)
function month(date: string) {
  return (Number(date.slice(0, 4)) - first) * 12 + Number(date.slice(5, 7))
}
const label = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
function format(date: string) {
  return label.format(new Date(date))
}
</script>
<template>
  <section class="section container" id="projects" :style="{ '--years': years.length }">
    <div class="timeline-heading">
      <h2>Research projects</h2>
      <div class="years mono" aria-hidden="true">
        <span v-for="year in years" :key="year">{{ year }}</span>
      </div>
    </div>
    <ol>
      <li v-for="project in projects" :key="project.id" :style="{ '--project': project.colour }">
        <div class="details">
          <h3>
            <a
              :href="'https://starfos.tacr.cz/en/projekty/' + project.id"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ project.name }}<span class="mono">{{ project.id }}</span>
            </a>
          </h3>
          <p class="muted">{{ project.summary }}</p>
        </div>
        <div class="schedule" :style="{ '--start': month(project.start) - 1 }">
          <div class="years mono" aria-hidden="true">
            <span v-for="year in years" :key="year">{{ year }}</span>
          </div>
          <div class="track">
            <div
              class="bar"
              :style="{
                gridColumnStart: month(project.start),
                gridColumnEnd: month(project.end) + 1,
              }"
            ></div>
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
  align-items: end;
}
.timeline-heading {
  margin-bottom: var(--s5);
}
.years {
  display: grid;
  grid-template-columns: repeat(var(--years), 1fr);
  font-size: var(--ui-size);
  text-align: center;
  color: var(--muted);
}
li {
  align-items: stretch;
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
.details p {
  margin-top: var(--s2);
  font-size: var(--ui-size);
}
.schedule {
  position: relative;
  display: grid;
  align-content: center;
  background: linear-gradient(to right, var(--border) 1px, transparent 1px) left top /
    calc(100% / var(--years)) 100%;
  box-shadow: inset -1px 0 var(--border);
}
.schedule .years {
  display: none;
}
.track {
  display: grid;
  grid-template-columns: repeat(calc(var(--years) * 12), minmax(0, 1fr));
}
.bar {
  height: var(--s4);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--project) 48%, var(--surface)),
    var(--project)
  );
}
.dates {
  position: absolute;
  top: calc(50% + var(--s4));
  left: min(calc(var(--start) * 100% / (var(--years) * 12)), 100% - 20ch);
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
  .dates {
    position: relative;
    top: auto;
    width: fit-content;
    padding-top: var(--s2);
  }
  .details {
    padding-block: var(--s4);
  }
}
</style>
