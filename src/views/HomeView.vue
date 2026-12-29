<script setup lang="ts">
import { cs, t } from '@/locale'
import BuildVersions from '@/components/BuildVersions.vue'
import { watchEffect, computed, useTemplateRef } from 'vue'
import { useElementSize, useWindowScroll } from '@vueuse/core'
import HardwareSection from '@/components/HardwareSection.vue'
import ProjectTimeline from '@/components/ProjectTimeline.vue'
import StationPreview from '@/components/StationPreview.vue'
import chistEra from '@/assets/chist-era.svg'
import campus from '@/assets/feec-campus.svg'
import PublicHeader from '@/components/PublicHeader.vue'
import logo from '@/assets/telcosense-logo-v3.svg'
import university from '@/assets/utko-dark.png'
import eu from '@/assets/nextgenerationeu-dark.png'
import tacr from '@/assets/tacr.png'

// Fade the intro text as it passes behind the transparent sticky navigation.
const hero = useTemplateRef('hero')
const { height } = useElementSize(hero)
const { y } = useWindowScroll()
const covered = computed(() => Math.min(y.value, height.value) + 'px')

watchEffect(() => {
  document.title = t('TelcoSense Research Group')
})
const members = [
  {
    name: 'Petr Musil',
    lead: true,
    workCs:
      'Koordinuje výzkum skupiny a řídí její projekty. Poskytuje konzultace při vývoji hardwaru a podílí se na mechanické konstrukci monitorovacích stanic a záznamníků dat.',
    work: 'Coordinates the group’s research and manages its projects. He advises on hardware development and contributes to the mechanical design of monitoring stations and data loggers.',
  },
  {
    name: 'Matěj Ištvánek',
    workCs:
      'Vyvíjí software pro analýzu a vizualizaci dat ze senzorů, specializuje se na zpracování zvuku a strojové učení a podílí se na vývoji firmwaru pro přístroje v terénu.',
    work: 'Develops software for analyzing and visualizing sensor data, specializes in audio processing and machine learning, and helps write firmware for field instruments.',
  },
  {
    name: 'Štěpán Miklánek',
    workCs:
      'Navrhuje hardware a píše firmware pro přístroje v terénu. Vyvíjí nástroje pro vizualizaci dat o životním prostředí a podílí se na projektech strojového učení.',
    work: 'Designs hardware and writes firmware for field instruments, develops tools for visualizing environmental data and contributes to machine learning projects.',
  },
  {
    name: 'Vojtěch Smejkal',
    workCs:
      'Navrhuje a na 3D tiskárně vyrábí kryty přístrojů a spravuje serverovou infrastrukturu skupiny. Zabývá se sjednocením sběru dat z mikrovlnných spojů u různých operátorů.',
    work: 'Designs and 3D prints instrument enclosures and maintains the group’s server infrastructure. He is interested in unifying CML data collection across network providers.',
  },
]
</script>
<template>
  <PublicHeader hero-logo-id="intro-logo" />
  <main>
    <div class="hero" ref="hero">
      <div class="intro container" :style="{ '--covered': covered }">
        <h1 class="display">
          <img id="intro-logo" :src="logo" width="8580" height="1638" alt="TelcoSense" />
          <span class="mono">{{ t('Research Group') }}</span>
        </h1>
        <div class="overview">
          <p v-if="cs">
            K mapování srážek a teploty vzduchu v Česku využíváme
            <strong>komerční mikrovlnné spoje (CML)</strong> mobilních sítí. Z toho, jak déšť
            zeslabuje signál mezi anténami, odhadujeme průměrnou intenzitu srážek podél každého
            spoje. Rádiové jednotky na obou koncích spoje měří také vlastní teplotu. Na těchto
            datech trénujeme modely pro odhad venkovní teploty vzduchu.
          </p>
          <p v-else>
            We use <strong>commercial microwave links (CMLs)</strong> in mobile networks to map
            rainfall and air temperature across Czechia. We estimate average rainfall along each
            link by measuring how much rain weakens the signal between its antennas. The radios at
            either end also monitor their own temperature. We train models to estimate outdoor air
            temperature from those readings.
          </p>
          <p v-if="cs">
            Pro podrobnější měření v jednotlivých lokalitách navrhujeme a vyrábíme vlastní
            <strong>senzory pro sledování životního prostředí</strong>. Díky solárnímu napájení
            mohou naše stanice měřit i daleko od elektrické sítě. V chráněných územích sledujeme
            pomocí záznamníků osvětlenosti, jak se v čase mění světelné podmínky. Vyvíjíme také
            akustický záznamník, abychom mohli zkoumat, jak zvířata, počasí a lidská činnost
            utvářejí zvukovou krajinu.
          </p>
          <p v-else>
            For a closer look at individual sites, we design and build our own
            <strong>environmental sensors</strong>. Our solar-powered stations let us monitor local
            conditions far from the power grid. In protected areas, we use illuminance loggers to
            track how light levels change over time. We’re also developing an acoustic logger to
            study how wildlife, weather and human activity shape the soundscape.
          </p>
        </div>
      </div>
    </div>
    <section class="tools container" id="weather">
      <h2>{{ t('Weather maps') }}</h2>
      <div class="destinations">
        <RouterLink to="/rain" target="_blank" rel="noopener noreferrer">
          <h3>TelcoRain</h3>
          <p v-if="cs">
            Déšť zeslabuje mikrovlnný signál mezi anténami. Z tohoto útlumu TelcoRain odhaduje, kde
            a jak intenzivně prší.
          </p>
          <p v-else>
            Rain weakens microwave signals between antennas. TelcoRain uses that signal loss to
            estimate where it’s raining and how heavily.
          </p>
          <span>{{ t('Open rainfall map') }}</span>
        </RouterLink>
        <RouterLink to="/temp" target="_blank" rel="noopener noreferrer">
          <h3>TelcoTemp</h3>
          <p v-if="cs">
            TelcoTemp využívá senzory uvnitř mikrovlnných rádiových jednotek k odhadu teploty
            vzduchu mezi meteostanicemi.
          </p>
          <p v-else>
            TelcoTemp uses sensors inside microwave radios to estimate outdoor air temperature
            between weather stations.
          </p>
          <span>{{ t('Open temperature map') }}</span>
        </RouterLink>
      </div>
    </section>
    <section class="section station-section container" id="station">
      <div class="station-copy stack">
        <h2>{{ t('Brno weather station') }}</h2>
        <p v-if="cs">
          Naše stanice na střeše budovy na Technické 12 v Brně měří teplotu a vlhkost vzduchu i
          rychlost větru. Srážky zaznamenává člunkový srážkoměr. Detektor aktuálního počasí Vaisala
          pomocí optických senzorů určuje typ počasí a měří dohlednost v metrech.
        </p>
        <p v-else>
          Our rooftop station at Technická 12 in Brno measures air temperature, humidity and wind. A
          tipping-bucket rain gauge records rainfall, while a Vaisala present weather detector uses
          optical sensors to classify current weather conditions and measure visibility in metres.
        </p>
        <p class="muted">
          {{ t('Explore the past 12 hours of measurements at') }}
          <a
            class="text-link"
            href="https://meteo.telcosense.cz"
            target="_blank"
            rel="noopener noreferrer"
            >meteo.telcosense.cz</a
          >
        </p>
        <p class="muted">
          {{
            cs
              ? 'Pro přístup k podrobným údajům ze stanice se přihlaste na'
              : 'For detailed station data, sign in to'
          }}
          <a
            class="text-link"
            href="https://grafana.telcorain.cz"
            target="_blank"
            rel="noopener noreferrer"
            >grafana.telcorain.cz</a
          >
          {{ cs ? 'pomocí účtu VUT nebo' : 'with your BUT account or' }}
          <a class="text-link" href="mailto:musilp@vut.cz?subject=Station%20data%20access">{{
            t('request access')
          }}</a>.
          {{
            cs
              ? 'Pokud pro výzkum potřebujete delší časové řady, můžete požádat o přístup do databáze InfluxDB.'
              : 'If you need longer historical time series for research, you can request InfluxDB access.'
          }}
        </p>
      </div>
      <StationPreview />
    </section>
    <HardwareSection />
    <section class="section team container" id="team">
      <div>
        <p class="eyebrow">{{ t('Department of Telecommunications') }}</p>
        <h2>{{ t('Our team') }}</h2>
      </div>
      <ul class="members">
        <li v-for="member in members" :key="member.name">
          <h3 class="h4 row">
            {{ member.name }}
            <span v-if="member.lead" class="eyebrow">{{ t('Team lead') }}</span>
          </h3>
          <p class="muted">{{ cs ? member.workCs : member.work }}</p>
        </li>
      </ul>
    </section>
    <section class="section collaboration container" id="collaboration">
      <h2>{{ t('Collaboration') }}</h2>
      <div class="stack measure">
        <p v-if="cs">
          Plánujete bakalářskou nebo diplomovou práci? Rádi s vámi probereme možné téma. Uvítáme
          také spolupráci na projektech zaměřených na sledování životního prostředí, od vývoje
          senzorů až po tvorbu softwaru pro vizualizaci měření v terénu.
        </p>
        <p v-else>
          If you’re planning a bachelor’s or master’s thesis, we’d be happy to discuss a topic with
          you. We also welcome joint projects in environmental monitoring, from developing sensor
          hardware to building software that visualizes field measurements.
        </p>
        <p>
          {{ t('Contact us at') }}
          <a class="text-link" href="mailto:musilp@vut.cz">musilp@vut.cz</a>
        </p>
      </div>
    </section>
    <div id="research"><ProjectTimeline /></div>
  </main>
  <footer id="footer" class="public-footer">
    <div class="container">
      <section class="funding">
        <div class="footer-heading">
          <h2>{{ t('Research funding') }}</h2>
          <div class="credit-logos">
            <img :src="eu" :alt="t('Funded by the European Union – NextGenerationEU')" />
            <img :src="tacr" :alt="t('Technology Agency of the Czech Republic')" />
            <a
              href="https://www.chistera.eu/projects-call-2023"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img :src="chistEra" alt="CHIST-ERA" width="177" height="51" />
            </a>
          </div>
        </div>
        <dl class="programmes">
          <div class="credit-row">
            <dt>{{ t('Environment for Life Programme') }}</dt>
            <dd>
              <p v-if="cs">
                Technologická agentura České republiky spolufinancovala projekty „Systém detekce a
                kvantifikace srážek na základě sítí mikrovlnných spojů“ (SS06020416) a „Prostorové
                monitorování teploty vzduchu s využitím dat z mikrovlnných spojů“ (SS07020434). Oba
                projekty získaly také podporu z Nástroje pro oživení a odolnost Evropské unie
                prostřednictvím Národního plánu obnovy ČR.
              </p>
              <p v-else>
                The Technology Agency of the Czech Republic co-funded “Precipitation detection and
                quantification system based on networks of microwave links” (SS06020416) and
                “Spatial Air Temperature Monitoring Using Microwave Links Data” (SS07020434). Both
                projects also received funding from the European Union’s Recovery and Resilience
                Facility through the Czech National Recovery Plan.
              </p>
            </dd>
          </div>
          <div class="credit-row">
            <dt>{{ t('SIGMA Programme') }}</dt>
            <dd>
              <p v-if="cs">
                Technologická agentura České republiky financuje českou účast na projektu
                „Vícerozměrná analýza dat pro správu říčních ekosystémů pomocí automatických
                nástrojů pracujících v různých měřítkách“ (TQ14000002) v rámci mezinárodního grantu
                <span class="inline-block">CHIST-ERA-23-MultiGIS-06</span>.
              </p>
              <p v-else>
                The Technology Agency of the Czech Republic funds the Czech contribution to
                “Multidimensional data analysis for the management of river ecosystems through
                multiscale automatic tools” (TQ14000002) under international grant
                <span class="inline-block">CHIST-ERA-23-MultiGIS-06</span>.
              </p>
            </dd>
          </div>
          <div class="credit-row">
            <dt>{{ t('Environment for Life 2 Programme') }}</dt>
            <dd>
              <p v-if="cs">
                Program podporuje projekt „Autonomní multisenzorový systém pro monitorování rušivých
                vlivů a zásahů v chráněných územích“ (SQ02010256).
              </p>
              <p v-else>
                The programme supports “Autonomous Multisensor System for Monitoring Disturbances
                and Interference in Protected Areas” (SQ02010256).
              </p>
            </dd>
          </div>
        </dl>
      </section>
      <div class="footer-body">
        <div class="affiliation">
          <h2>{{ t('Brno University of Technology') }}</h2>
          <p class="footer-affiliation">
            {{ t('Department of Telecommunications') }}<br />{{
              t('Faculty of Electrical Engineering and Communication')
            }}
          </p>
        </div>
        <figure>
          <img
            :src="campus"
            loading="lazy"
            width="1040"
            height="760"
            :alt="
              t(
                'Faculty of Electrical Engineering and Communication at Brno University of Technology',
              )
            "
          />
          <figcaption class="caption row between">
            <a
              class="text-link"
              href="https://www.google.com/maps/search/?api=1&amp;query=Faculty+of+Electrical+Engineering+and+Communication%2C+Brno+University+of+Technology%2C+Brno%2C+Czechia"
              :aria-label="t('FEEC, Brno on Google Maps')"
              target="_blank"
              rel="noopener noreferrer"
              >{{ t('FEEC, Brno') }}</a
            >
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              >{{ t('© OpenStreetMap contributors') }}</a
            >
          </figcaption>
        </figure>
        <div class="credit-logos group-logos">
          <img :src="university" :alt="t('Brno University of Technology')" />
          <img class="group-logo" :src="logo" alt="TelcoSense" />
        </div>
        <BuildVersions />
      </div>
    </div>
  </footer>
</template>
<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  border-bottom: 1px solid var(--border);
}
.hero::before {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--header) - 1px) 0 0;
  z-index: -1;
  background: linear-gradient(100deg, #0d1e2bb8, #081b202b 85%), var(--gradient-sea-glass);
}
.intro {
  padding-block: clamp(var(--s7), 4.5vw, var(--s8));
  mask-image: linear-gradient(transparent var(--covered), black calc(var(--covered) + var(--s4)));
}
h1 {
  text-align: center;
}
h1 img {
  width: min(6.25em, 100%);
  height: auto;
  margin-inline: auto;
  filter: var(--logo-filter);
}
h1 .mono {
  display: block;
  margin-top: var(--s2);
  color: var(--accent);
  font-size: 0.325em;
  font-weight: 450;
  letter-spacing: 0.39em;
  text-indent: 0.39em;
  text-transform: uppercase;
  line-height: 1.35;
}
.overview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--s7);
  margin-top: var(--s6);
  text-wrap: pretty;
}
.overview strong {
  color: var(--text);
  font-weight: 650;
}
.tools,
.station-section {
  scroll-margin-top: var(--header);
  padding-block: var(--s7);
}
.station-section,
.destinations {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--s5);
}
.station-section {
  align-items: center;
}
.station-copy {
  max-width: 48ch;
}
@media (width > 840px) {
  .station-copy {
    order: 1;
    justify-self: center;
  }
}
.destinations {
  margin-top: var(--s5);
}
.destinations a {
  --product: var(--rain);
  --tile: var(--gradient-blue-hour);
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  align-items: flex-start;
  font-size: var(--ui-size);
  padding: var(--s5) var(--s6);

  color: var(--text);
  border-left: 3px solid var(--product);
  background:
    radial-gradient(
      ellipse at 120% 110%,
      color-mix(in srgb, var(--product) 46%, transparent),
      transparent 70%
    ),
    linear-gradient(90deg, #0b1528aa, #10171b59), var(--tile);
}
.destinations a:last-child {
  --product: var(--temp);
  --tile: linear-gradient(155deg, #341c23, #5c3029 35%, #874833 75%, #9f573a);
}
.destinations h3 {
  font-size: var(--h2-size);
  font-weight: 550;
  letter-spacing: -0.03em;
  color: var(--product);
}
.destinations p {
  max-width: 56ch;
  font-size: var(--ui-size);
  line-height: 1.5;
}
.destinations span {
  margin-top: auto;
  padding-top: var(--s1);
  font-weight: 550;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
.destinations a:hover {
  filter: brightness(1.15);
}
.team,
.collaboration,
#research {
  scroll-margin-top: var(--header);
}
.team,
.collaboration {
  display: grid;
  padding-block: var(--s7);
  grid-template-columns: 2fr 3fr;
  gap: var(--s7);
}
.team h2 {
  margin-top: var(--s3);
}
.members {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--s5) var(--s6);
}
.members h3 {
  align-items: baseline;
}
.members p {
  margin-top: var(--s2);
  font-size: var(--ui-size);
  text-wrap: pretty;
}
.public-footer {
  scroll-margin-top: var(--header);
  padding-block: var(--s6);
}
.public-footer h2 {
  font-size: var(--h4-size);
  letter-spacing: -0.02em;
}
.footer-heading {
  align-items: center;
  gap: var(--s4);
}
.programmes,
.footer-body {
  display: grid;
  gap: var(--s5) clamp(var(--s5), 3.5vw, var(--s7));
}
.programmes {
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1.15fr) minmax(16rem, 1fr);
  margin-top: var(--s5);
}
.programmes p {
  text-wrap: pretty;
}
.credit-logos {
  margin-top: 0;
  gap: var(--s4);
}
.funding .credit-logos {
  display: grid;
  /* The EU artwork includes transparent padding above and below the flag. */
  grid-template-columns: minmax(0, 4.5fr) minmax(0, 1fr) minmax(0, 2.4fr);
  width: min(100%, 23.25rem);
}
.funding .credit-logos > img {
  max-height: var(--s7);
}
.funding .credit-logos a img {
  max-height: var(--s6);
  filter: brightness(0) invert(1);
}
.footer-body {
  margin-top: var(--s6);
  padding-top: var(--s6);
  border-top: 1px solid var(--border);
  align-items: center;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-rows: 1fr auto;
}
.footer-affiliation {
  margin-top: var(--s3);
}
.group-logos {
  flex-direction: column;
  align-items: flex-start;
}
.group-logo {
  width: var(--logo-width-desktop);
  filter: var(--logo-filter);
}
.build-versions {
  margin-top: 0;
  grid-column: 1;
}
figure {
  position: relative;
  grid-column: 2;
  grid-row: 1 / 3;
  align-self: end;
  margin: 0;
}
figure img {
  width: 100%;
  aspect-ratio: 2;
  object-fit: cover;
  object-position: bottom;
}
figcaption {
  margin-top: var(--s2);
  gap: var(--s2);
}
/* Make the map part of the faculty link while keeping the attribution independent. */
figcaption .text-link::after {
  content: '';
  position: absolute;
  inset: 0;
}
figcaption a:last-child {
  position: relative;
}
@media (width > 980px) {
  .group-logos {
    justify-self: center;
  }
}
@media (650px < width <= 980px) {
  .programmes {
    grid-template-columns: 0.9fr 1.1fr;
  }
  .programmes .credit-row:first-child {
    grid-row: span 2;
  }
  .footer-body {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: auto 1fr auto;
  }
  figure {
    grid-row: 1 / 4;
  }
  figure img {
    aspect-ratio: auto;
    max-height: 15rem;
  }
}
@media (max-width: 1100px) {
  .destinations a {
    padding: var(--s4);
  }
}
@media (max-width: 840px) {
  .overview,
  .station-section {
    grid-template-columns: 1fr;
    gap: var(--s5);
  }
  .intro {
    padding-block: var(--s6);
  }
  .overview {
    gap: var(--s4);
    margin: var(--s5) auto 0;
  }
  .overview,
  .station-copy {
    max-width: 68ch;
  }
  .destinations {
    gap: var(--s4);
  }
  .destinations h3 {
    font-size: var(--h3-size);
  }
  .tools,
  .station-section {
    padding-block: var(--s6);
  }
  .team,
  .collaboration {
    grid-template-columns: 1fr;
    gap: var(--s5);
    padding-block: var(--s6);
  }
}
@media (max-width: 650px) {
  .members,
  .programmes,
  .footer-body {
    grid-template-columns: 1fr;
    gap: var(--s5);
  }
  .footer-body {
    grid-template-rows: auto;
  }
  .build-versions,
  figure {
    grid-area: auto;
  }
  .tools h2,
  .station-section h2 {
    font-size: var(--h3-size);
  }
  .destinations {
    grid-template-columns: 1fr;
    gap: var(--s3);
  }
  .destinations a {
    padding: var(--s4) var(--s5);
  }
}
</style>
