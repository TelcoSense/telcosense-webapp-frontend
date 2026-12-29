<script setup lang="ts">
import StationBoard from './StationBoard.vue'

const devices = [
  {
    name: 'Environmental station',
    text: 'Our station collects readings from rain gauges, temperature probes and other field sensors. Its Quectel modem will send the data over NB-IoT.',
  },
  {
    name: 'Illuminance logger',
    text: 'Four sensor heads measure light from different directions in Krkonoše National Park. The logger stores the readings locally and sends them in batches over NB-IoT.',
  },
  {
    name: 'Acoustic logger',
    text: 'We’re building a recorder with two replaceable MEMS microphones. A Quectel EG800K-EU modem will upload the synchronized recordings over LTE.',
  },
  {
    name: 'Acoustic rain gauge',
    text: 'We plan to develop a gauge that estimates rainfall intensity from the sound of raindrops striking a surface.',
  },
]
</script>
<template>
  <section id="hardware" class="section container">
    <div class="hardware-intro">
      <h2>Hardware</h2>
      <p class="muted">
        We build monitoring stations and data loggers for environmental research. Our team designs
        the electronics and writes the firmware that controls how each instrument collects, stores
        and transmits data.
      </p>
    </div>
    <StationBoard class="station-board" />
    <div class="devices">
      <article v-for="device in devices" :key="device.name">
        <h3>{{ device.name }}</h3>
        <p class="muted">{{ device.text }}</p>
      </article>
    </div>
  </section>
</template>
<style scoped>
section {
  scroll-margin-top: var(--header);
  padding-block: var(--s7);
  display: grid;
  grid-template-areas:
    'intro board'
    'devices board';
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--s5) var(--s7);
}
.hardware-intro {
  grid-area: intro;
  align-self: end;
}
h2 {
  text-wrap: balance;
}
.hardware-intro .muted {
  margin-top: var(--s4);
}
.station-board {
  grid-area: board;
  place-self: center;
  width: 100%;
  max-width: 555px;
}
.devices {
  grid-area: devices;
  display: grid;
  align-content: start;
  gap: var(--s5);
}
h3 {
  font-size: var(--h4-size);
}
article p {
  margin-top: var(--s1);
  max-width: 62ch;
  font-size: var(--ui-size);
  text-wrap: pretty;
}
@media (max-width: 960px) {
  section {
    grid-template-areas:
      'intro intro'
      'board devices';
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: var(--s5);
    padding-block: var(--s6);
  }
  .hardware-intro .muted {
    margin-top: var(--s3);
  }
  .devices {
    align-content: center;
    gap: var(--s4);
  }
}
@media (max-width: 650px) {
  section {
    grid-template-areas: 'intro' 'board' 'devices';
    grid-template-columns: minmax(0, 1fr);
  }
  h2 {
    font-size: var(--h3-size);
  }
  .station-board {
    max-width: 400px;
  }
}
</style>
