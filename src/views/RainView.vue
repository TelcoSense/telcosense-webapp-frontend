<script setup lang="ts">
import { t } from '@/locale'
import BuildVersions from '@/components/BuildVersions.vue'
import L from 'leaflet'
import 'leaflet.markercluster/dist/leaflet.markercluster.js'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import 'leaflet/dist/leaflet.css'

import type { FullLink } from '@/stores/links'
import { isFullLink } from '@/stores/links'
import { rainColors, MAXZ_DBZ, MERGE1H_MM } from '@/rain'
import { Copy } from 'lucide-vue-next'
import { escapeText } from '@/utils'

import type { ImageSequenceLayer } from '@/composables/useImageSequenceLayer'
import { onClickOutside } from '@vueuse/core'
import type { Ref } from 'vue'
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'

import DataPlotting from '@/components/DataPlotting.vue'
import LayerControls from '@/components/LayerControls.vue'
import LayerSwitcher from '@/components/LayerSwitcher.vue'
import LeftMenu from '@/components/LeftMenu.vue'
import LinkFilter from '@/components/LinkFilter.vue'
import LinkTable from '@/components/LinkTable.vue'
import PrecipitationBar from '@/components/PrecipitationBar.vue'
import ReflectivityBar from '@/components/ReflectivityBar.vue'
import RightMenu from '@/components/RightMenu.vue'
import TopNavbar from '@/components/TopNavbar.vue'

import { useAuthStore } from '@/stores/auth'
import { useCmlDataStore } from '@/stores/cmlData'
import { useConfigStore } from '@/stores/config'
import { useDeviceStore } from '@/stores/device'
import { useLayersStore } from '@/stores/layers'
import { useLinksStore } from '@/stores/links'
import { useWeatherDataStore } from '@/stores/weatherData'
import { useWeatherStationsStore } from '@/stores/weatherStations'

import { useActiveLayer } from '@/composables/useActiveLayer'
import { useLinkSelection } from '@/composables/useLinkSelection'
import { useMap } from '@/composables/useMap'
import { useMapTime } from '@/composables/useMapTime'

// realtime composable
const { currentTimestamp } = useMapTime('rain')

const { map, secondaryMap } = useMap()

// store definitions
const weatherStations = useWeatherStationsStore()
const weatherData = useWeatherDataStore()
const links = useLinksStore()
const cmlData = useCmlDataStore()
const config = useConfigStore()
const layers = useLayersStore()
const device = useDeviceStore()
const auth = useAuthStore()

const INACTIVE_LINK_COLOR = 'rgba(127, 29, 29, 0.35)'

function getLinkBaseColor(linkId: number, isSelected: boolean) {
  if (isSelected) return 'red'
  if (config.activityCheckEnabled && links.isLinkInactive(linkId)) return INACTIVE_LINK_COLOR
  return 'black'
}

function getActivityLinkIds() {
  return links.links.map((link) => link.id)
}

async function refreshLinkActivity(force = false) {
  if (!config.activityCheckEnabled || !auth.canViewLinkPoints) {
    links.clearActivity()
    return
  }
  if (!config.start || !config.end) return
  const activityLinkIds = getActivityLinkIds()
  if (activityLinkIds.length === 0) {
    links.clearActivity()
    return
  }
  await links.fetchActivity(config.start, config.end, activityLinkIds, 'rain', force)
}

function syncPrimaryToSecondarySmooth(src: L.Map, dst: L.Map, isEnabled: () => boolean) {
  const sync = () => {
    if (!isEnabled()) return
    dst.setView(src.getCenter(), src.getZoom(), { animate: false })
  }

  src.on('moveend', sync) // fires after drag ends
  src.on('zoomend', sync) // fires after zoom ends

  // return cleanup
  return () => {
    src.off('moveend', sync)
    src.off('zoomend', sync)
  }
}

const { activeLayerMain, activeLayerSecondary } = useActiveLayer()

const stationsGroupMain = ref<L.LayerGroup>(L.layerGroup())
const linksGroupMain = ref<L.LayerGroup>(L.layerGroup())

const stationsGroupSecondary = ref<L.LayerGroup>(L.layerGroup())
const linksGroupSecondary = ref<L.LayerGroup>(L.layerGroup())

const linkPolylinesMain = new Map<number, L.Polyline>()
const linkPolylinesSecondary = new Map<number, L.Polyline>()

const stationMarkersMain = new Map<number, L.CircleMarker>()
const stationMarkersSecondary = new Map<number, L.CircleMarker>()

const linkMidpointsGroupMain = ref<L.LayerGroup>(L.layerGroup())
const linkMidpointsGroupSecondary = ref<L.LayerGroup>(L.layerGroup())

const linkMidpointMarkersMain = new Map<number, L.CircleMarker>()
const linkMidpointMarkersSecondary = new Map<number, L.CircleMarker>()

const selectedLinkIds = ref<Set<number>>(new Set())
const selectedStationIds = ref<Set<number>>(new Set())

const dragBox = ref<HTMLDivElement | null>(null)

const clusterGroup = ref<L.LayerGroup>(L.layerGroup())
const clusterMarkers = new Map<number, L.CircleMarker>()

const { onMapMouseDown, selectionInProgress } = useLinkSelection({
  map: map as Ref<L.Map | null>,
  dragBox,
  links,
  selectedLinkIds,
  drawLinks,
})

function isTypingTarget(el: EventTarget | null): boolean {
  const t = el as HTMLElement | null
  if (!t) return false
  const tag = (t.tagName || '').toLowerCase()
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    (t as HTMLElement).isContentEditable === true ||
    tag === 'select'
  )
}

function onKeyDown(e: KeyboardEvent) {
  // don't steal shortcuts while typing
  if (isTypingTarget(e.target)) return

  // Shift+H toggles UI
  if (e.altKey && e.key.toLowerCase() === 'h') {
    e.preventDefault()
    config.toggleHideUI()
    return
  }

  // Escape clears selections (your existing behavior)
  if (e.key === 'Escape') {
    selectedLinkIds.value.clear()
    selectedStationIds.value.clear()
    drawLinks()
    drawStations()
  }
}

function initMap() {
  const zoom = device.initialZoom
  map.value = L.map('map', {
    preferCanvas: true,
    zoomControl: false,
    attributionControl: false,
    renderer: L.canvas({ tolerance: 6 }),
  }).setView([49.74379, 15.33863], zoom)
  L.control.attribution({prefix:false, position:'bottomleft'}).addTo(map.value as L.Map)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>',
    detectRetina: true,
  }).addTo(map.value as L.Map)
  // dirty hack because of the missing types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  clusterGroup.value = (L as any).markerClusterGroup({
    maxClusterRadius: 75,
    disableClusteringAtZoom: 13,
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
  })
  clusterGroup.value.addTo(map.value as L.Map)
  stationsGroupMain.value.addTo(map.value as L.Map)
  linksGroupMain.value.addTo(map.value as L.Map)
  linkMidpointsGroupMain.value.addTo(map.value as L.Map)
}

function initSecondaryMap() {
  const zoom = device.initialZoom
  secondaryMap.value = L.map('secondary-map', {
    preferCanvas: true,
    zoomControl: false,
    attributionControl: false,
    renderer: L.canvas({ tolerance: 6 }),
  }).setView([49.74379, 15.33863], zoom)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>',
    detectRetina: true,
  }).addTo(secondaryMap.value as L.Map)
  stationsGroupSecondary.value.addTo(secondaryMap.value as L.Map)
  linksGroupSecondary.value.addTo(secondaryMap.value as L.Map)
  linkMidpointsGroupSecondary.value.addTo(secondaryMap.value as L.Map)
}

// map layers setup
const { clearMainLayer, clearSecondaryLayer } = useActiveLayer()

let stopSync: null | (() => void) = null

// tooltip code begins
const clickTooltipByMap = new Map<'main' | 'secondary', L.Tooltip>()

function clearTooltip(target: 'main' | 'secondary') {
  const tt = clickTooltipByMap.get(target)
  const m = target === 'main' ? map.value : secondaryMap.value
  if (tt && m) {
    m.removeLayer(tt)
  }
  clickTooltipByMap.delete(target)
}

function showTooltipOnTarget(target: 'main' | 'secondary', latlng: L.LatLng) {
  const m = target === 'main' ? map.value : secondaryMap.value
  if (!m) return
  const active = target === 'main' ? activeLayerMain.value : activeLayerSecondary.value
  if (!active?.id) return
  const layerInst = getLayerInstanceById(active.id, target)
  if (!layerInst) return
  const overlay = layerInst.getOverlay()
  if (!overlay) return
  const hex = getOverlayPixelHex(m as L.Map, overlay as L.ImageOverlay, latlng)
  const decoded = hex ? decodeValueFromHex(active.id, hex) : null
  clearTooltip(target)
  const tt = L.tooltip({
    direction: 'top',
    offset: [0, 0],
    opacity: 1,
    className: 'click-tooltip',
  }).setLatLng(latlng).setContent(`
      <div class="font-inter text-sm">
        ${decoded ? `<div>${decoded}</div>` : `<div class="opacity-70">${t('(no data)')}</div>`}
      </div>
    `)

  tt.addTo(m as L.Map)
  clickTooltipByMap.set(target, tt)
}

function normHex(h: string) {
  return h.trim().toLowerCase()
}

function paletteIndex(hex: string): number {
  return rainColors.map(normHex).indexOf(normHex(hex))
}

function dbzToRainRateMmH(dbz: number): number {
  const Z = Math.pow(10, dbz / 10)
  const R = Math.pow(Z / 200, 1 / 1.6)
  return R
}

function decodeValueFromHex(layerId: string, hex: string): string | null {
  const i = paletteIndex(hex)
  if (i < 0) return null

  if (layerId === 'maxz' || layerId === 'cappi2km')
    return `${MAXZ_DBZ[i]} dBZ (${dbzToRainRateMmH(MAXZ_DBZ[i]).toFixed(1)} mm/h)`
  if (layerId === 'merge1h' || layerId === 'rainsum')
    return `${MERGE1H_MM[i]} mm`
  if (layerId === 'raincz') {
    const dbz = MAXZ_DBZ[i]
    const mmh = dbzToRainRateMmH(dbz)
    return `${mmh.toFixed(1)} mm/h`
  }
  return null
}

function rgbaToHex(r: number, g: number, b: number, a = 255) {
  const toHex = (v: number) => v.toString(16).padStart(2, '0')
  // include alpha only if not fully opaque
  return a === 255
    ? `#${toHex(r)}${toHex(g)}${toHex(b)}`
    : `#${toHex(r)}${toHex(g)}${toHex(b)}${toHex(a)}`
}

function getOverlayPixelHex(
  mapObj: L.Map,
  overlay: L.ImageOverlay,
  latlng: L.LatLng,
): string | null {
  const img = overlay.getElement() as HTMLImageElement | null
  if (!img) return null

  const bounds = overlay.getBounds()
  if (!bounds.contains(latlng)) return null

  const nw = mapObj.latLngToContainerPoint(bounds.getNorthWest())
  const se = mapObj.latLngToContainerPoint(bounds.getSouthEast())
  const p = mapObj.latLngToContainerPoint(latlng)

  const x = Math.floor(((p.x - nw.x) / (se.x - nw.x)) * img.naturalWidth)
  const y = Math.floor(((p.y - nw.y) / (se.y - nw.y)) * img.naturalHeight)

  if (x < 0 || y < 0 || x >= img.naturalWidth || y >= img.naturalHeight) return null

  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(x, y, 1, 1).data

  return rgbaToHex(data[0], data[1], data[2], data[3])
}

function getLayerInstanceById(id: string, target: 'main' | 'secondary'): ImageSequenceLayer | null {
  if (target === 'main') {
    if (id === 'maxz') return layers.maxz
    if (id === 'cappi2km') return layers.cappi2km
    if (id === 'merge1h') return layers.merge1h
    if (id === 'raincz') return layers.raincz
    // if (id === 'rainsum') return layers.rainSum
    return null
  } else {
    if (id === 'maxz') return layers.maxzSecondary
    if (id === 'cappi2km') return layers.cappi2kmSecondary
    if (id === 'merge1h') return layers.merge1hSecondary
    if (id === 'raincz') return layers.rainczSecondary
    // if (id === 'rainsum') return layers.rainSumSecondary
    return null
  }
}

function isAltClick(e: L.LeafletMouseEvent) {
  return !!(e.originalEvent as MouseEvent | undefined)?.altKey
}

function onClickShowTooltipFor(target: 'main' | 'secondary', e: L.LeafletMouseEvent) {
  // normal click clears only THIS map's tooltip
  if (!isAltClick(e)) {
    clearTooltip(target)
    return
  }

  e.originalEvent?.preventDefault?.()
  e.originalEvent?.stopPropagation?.()

  // Alt+click: show/update tooltip only on THIS map
  clearTooltip(target)
  showTooltipOnTarget(target, e.latlng)
}
// tooltip code ends

let disposed = false
onMounted(async () => {
  initMap()
  initSecondaryMap()

  await nextTick()
  stopSync = syncPrimaryToSecondarySmooth(
    map.value as L.Map,
    secondaryMap.value as L.Map,
    () => config.splitView,
  )

  weatherStations.fetchWeatherStations()
  if (auth.canViewLinkPoints) await links.fetchLinks()
  if (disposed) return
  if (auth.hasFullLinkAccess && config.start && config.end) {
    await links.fetchDrywet(config.start, config.end)
  }

  if (disposed) return
  dragBox.value = document.getElementById('drag-box') as HTMLDivElement
  const mapObject = map.value as L.Map
  const mapObjectSecondary = secondaryMap.value as L.Map

  mapObject.on('mousedown', (e: L.LeafletMouseEvent) => {
    onMapMouseDown(e)
  })

  mapObject.on('click', (e: L.LeafletMouseEvent) => onClickShowTooltipFor('main', e))
  mapObjectSecondary.on('click', (e: L.LeafletMouseEvent) => onClickShowTooltipFor('secondary', e))

  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  stopSync?.()
  stopSync = null
  window.removeEventListener('keydown', onKeyDown)
  disposed = true
  clearMainLayer()
  clearSecondaryLayer()
  layers.clearRainLayers(true)
  map.value?.remove()
  secondaryMap.value?.remove()
  useMap().clearMaps()
})

// link and station drawing setup
const tooltipOptions: L.TooltipOptions = {
  offset: [30, 0],
  direction: 'auto',
  permanent: false,
  sticky: false,
  opacity: 1,
}

function drawLinksTo(group: L.LayerGroup, store: Map<number, L.Polyline>) {
  const fullLinks: FullLink[] = links.filteredLinks.filter(isFullLink)

  const currentIds = new Set(fullLinks.map((l) => l.id))

  // remove deleted
  for (const [id, poly] of store.entries()) {
    if (!currentIds.has(id)) {
      group.removeLayer(poly)
      store.delete(id)
    }
  }

  fullLinks.forEach((link) => {
    const isSelected =
      selectedLinkIds.value.has(link.id) || link.id.toString() === cmlData.selectedCmlId

    const color = getLinkBaseColor(link.id, isSelected)
    let polyline = store.get(link.id)

    if (!polyline) {
      polyline = L.polyline(
        [
          [link.site_A.y, link.site_A.x],
          [link.site_B.y, link.site_B.x],
        ],
        { color, weight: 2 },
      )

      const tooltipFontsize = device.isMobile ? 'text-xs' : 'text-sm'
      polyline.bindTooltip(
        () => `<div class="font-inter ${tooltipFontsize}">
          <div class="mb-1 border-b font-semibold border-line">${t('Link ID')}: ${escapeText(link.id)}</div>
          <div>
            ${t('Site A')}: ${escapeText(link.site_A.name)}<br />
            ${t('Site B')}: ${escapeText(link.site_B.name)}<br />
            IP A: ${escapeText(link.ip_address_A)}<br />
            IP B: ${escapeText(link.ip_address_B)}<br />
            ${t('Frequency A')}: ${(link.frequency_A / 1000).toFixed(2)} GHz<br />
            ${t('Frequency B')}: ${(link.frequency_B / 1000).toFixed(2)} GHz<br />
            ${t('Length')}: ${escapeText(link.length)} m<br />
            ${t('Polarization:')} ${escapeText(link.polarization)}<br />
            ${t('Tech')}: ${escapeText(link.technology)}<br />
          </div>
        </div>`,
        tooltipOptions,
      )

      polyline.on('click', async () => {
        if (selectionInProgress.value) return

        config.dataPlottingVisible = true
        cmlData.fetchCmlData(
          config.start,
          config.end,
          String(link.id),
          link.ip_address_A,
          link.ip_address_B,
          link.influx_mapping,
        )
      })

      group.addLayer(polyline)
      polyline.bringToFront()
      store.set(link.id, polyline)
    } else {
      polyline.setStyle({ color })
      polyline.bringToFront()
    }
  })
}

function drawLinks() {
  if (auth.hasFullLinkAccess) {
    clearMidpointMarkers(linkMidpointsGroupMain.value as L.LayerGroup, linkMidpointMarkersMain)
    clearMidpointMarkers(
      linkMidpointsGroupSecondary.value as L.LayerGroup,
      linkMidpointMarkersSecondary,
    )

    drawLinksTo(linksGroupMain.value as L.LayerGroup, linkPolylinesMain)
    drawLinksTo(linksGroupSecondary.value as L.LayerGroup, linkPolylinesSecondary)
  } else if (auth.hasBasicLinkAccess) {
    clearPolylines(linksGroupMain.value as L.LayerGroup, linkPolylinesMain)
    clearPolylines(linksGroupSecondary.value as L.LayerGroup, linkPolylinesSecondary)

    drawLinkMidpointsTo(
      linkMidpointsGroupMain.value as L.LayerGroup,
      linkMidpointMarkersMain,
    )
    drawLinkMidpointsTo(
      linkMidpointsGroupSecondary.value as L.LayerGroup,
      linkMidpointMarkersSecondary,
    )
  } else {
    clearPolylines(linksGroupMain.value as L.LayerGroup, linkPolylinesMain)
    clearPolylines(linksGroupSecondary.value as L.LayerGroup, linkPolylinesSecondary)
    clearMidpointMarkers(linkMidpointsGroupMain.value as L.LayerGroup, linkMidpointMarkersMain)
    clearMidpointMarkers(
      linkMidpointsGroupSecondary.value as L.LayerGroup,
      linkMidpointMarkersSecondary,
    )
  }
}

function drawStationsTo(group: L.LayerGroup, store: Map<number, L.CircleMarker>) {
  const currentIds = new Set(weatherStations.filteredStations.map((ws) => ws.id))

  // remove deleted
  for (const [id, marker] of store.entries()) {
    if (!currentIds.has(id)) {
      group.removeLayer(marker)
      store.delete(id)
    }
  }

  weatherStations.filteredStations.forEach((ws) => {
    const isSelected =
      selectedStationIds.value.has(ws.id) || ws.gh_id === weatherData.selectedStationId

    const hasTemperature = ws.measurements.includes('T')
    const hasPrecipitation = ws.measurements.includes('SRA10M')

    let color = 'gray'
    if (isSelected) color = 'red'
    else if (hasTemperature && hasPrecipitation) color = 'purple'
    else if (hasTemperature) color = 'orange'
    else if (hasPrecipitation) color = 'blue'

    let marker = store.get(ws.id)

    if (!marker) {
      marker = L.circleMarker([ws.Y, ws.X], {
        radius: device.isMobile ? 1.65 : 2.5,
        color,
        fillColor: color,
        fillOpacity: 0.5,
        weight: 0.5,
      })

      const tooltipFontsize = device.isMobile ? 'text-xs' : 'text-sm'
      marker.bindTooltip(
        () => `<div class="font-inter ${tooltipFontsize}">
            <div class="mb-1 border-b border-line font-semibold">${escapeText(ws.full_name)}</div>
            <div>
              GH ID: ${escapeText(ws.gh_id)}<br/>
              WSI: ${escapeText(ws.wsi)}<br/>
              ${t('Lat')}: ${escapeText(ws.Y)}, ${t('Lon')}: ${escapeText(ws.X)}<br/>
              ${t('Elevation')}: ${escapeText(ws.elevation)} m
            </div>
          </div>`,
        tooltipOptions,
      )
      marker.on('click', async () => {
        if (selectionInProgress.value) return
        weatherData.fetchStationData(config.start, config.end, ws.gh_id)
        config.dataPlottingVisible = true
      })

      group.addLayer(marker)
      store.set(ws.id, marker)
    } else {
      marker.setStyle({ color, fillColor: color })
    }
  })
}

function drawLinkMidpointsTo(group: L.LayerGroup, store: Map<number, L.CircleMarker>) {
  const midpointLinks = links.filteredLinks.filter(
    (link) => 'center_x' in link && 'center_y' in link,
  )

  const currentIds = new Set(midpointLinks.map((l) => l.id))

  for (const [id, marker] of store.entries()) {
    if (!currentIds.has(id)) {
      group.removeLayer(marker)
      store.delete(id)
    }
  }

  midpointLinks.forEach((link) => {
    const isSelected =
      selectedLinkIds.value.has(link.id) || link.id.toString() === cmlData.selectedCmlId

    const color = getLinkBaseColor(link.id, isSelected)

    let marker = store.get(link.id)

    if (!marker) {
      marker = L.circleMarker([link.center_y, link.center_x], {
        radius: 2.5,
        color,
        opacity: 0.5,
        fillColor: color,
        fillOpacity: 0.5,
        weight: 1,
      })

      const tooltipFontsize = device.isMobile ? 'text-xs' : 'text-sm'
      marker.bindTooltip(
        () => `<div class="font-inter ${tooltipFontsize}">
          <div class="font-semibold">${t('Link ID')}: ${escapeText(link.id)}</div>
        </div>`,
        tooltipOptions,
      )

      marker.on('click', async () => {
        if (selectionInProgress.value) return

        await cmlData.fetchCmlDataPublic(
          config.start,
          config.end,
          String(link.id),
        )

        config.dataPlottingVisible = true
      })

      group.addLayer(marker)
      store.set(link.id, marker)
    } else {
      marker.setLatLng([link.center_y, link.center_x])
      marker.setStyle({ color, fillColor: color })
    }
  })
}

function clearPolylines(group: L.LayerGroup, store: Map<number, L.Polyline>) {
  for (const poly of store.values()) {
    group.removeLayer(poly)
  }
  store.clear()
}

function clearMidpointMarkers(group: L.LayerGroup, store: Map<number, L.CircleMarker>) {
  for (const marker of store.values()) {
    group.removeLayer(marker)
  }
  store.clear()
}

function rebuildLinksCluster(cluster: L.LayerGroup, store: Map<number, L.CircleMarker>) {
  cluster.clearLayers()
  store.clear()
  links.links.forEach((link) => {
    const color = 'transparent'
    const marker = L.circleMarker([link.center_y, link.center_x], {
      radius: 2.5,
      color,
      fillColor: color,
    })
    cluster.addLayer(marker)
    store.set(link.id, marker)
  })
}

function clearLinksCluster(cluster: L.LayerGroup, store: Map<number, L.CircleMarker>) {
  cluster.clearLayers()
  store.clear()
}

function toggleLinksCluster(cluster: L.LayerGroup | null, store: Map<number, L.CircleMarker>) {
  if (!cluster) return
  config.clustersVisible = !config.clustersVisible
  if (config.clustersVisible) {
    rebuildLinksCluster(cluster, store)
  } else {
    clearLinksCluster(cluster, store)
  }
}

function drawStations() {
  drawStationsTo(stationsGroupMain.value as L.LayerGroup, stationMarkersMain)
  drawStationsTo(stationsGroupSecondary.value as L.LayerGroup, stationMarkersSecondary)
}

function updateLinkColors(
  store: Map<number, L.Polyline>,
  newTrue: Set<number>,
  lastTrue: Set<number>,
) {
  // stopped being true
  for (const id of lastTrue) {
    if (!newTrue.has(id)) {
      const poly = store.get(id)
      if (!poly) continue
      const isSelected = selectedLinkIds.value.has(id) || id.toString() === cmlData.selectedCmlId
      poly.setStyle({ color: getLinkBaseColor(id, isSelected), weight: 2 })
    }
  }
  // became true
  for (const id of newTrue) {
    if (!lastTrue.has(id)) {
      const poly = store.get(id)
      if (!poly) continue
      const isSelected = selectedLinkIds.value.has(id) || id.toString() === cmlData.selectedCmlId
      poly.setStyle({ color: isSelected ? 'red' : 'orange', weight: 4 })
      poly.bringToFront()
    }
  }
  lastTrue.clear()
  for (const id of newTrue) lastTrue.add(id)
}

function resetWetLinkColors(store: Map<number, L.Polyline>, lastTrue: Set<number>) {
  for (const id of lastTrue) {
    const poly = store.get(id)
    if (!poly) continue

    const isSelected = selectedLinkIds.value.has(id) || id.toString() === cmlData.selectedCmlId

    poly.setStyle({ color: getLinkBaseColor(id, isSelected), weight: 2 })
    poly.bringToFront()
  }
  lastTrue.clear()
}

const lastTrueMain = new Set<number>()
const lastTrueSecondary = new Set<number>()
let rafMain = 0
let rafSecondary = 0

watch(
  [() => config.wetLinksVisible, () => activeLayerMain.value?.currentTimestamp],
  ([enabled, ts]) => {
    cancelAnimationFrame(rafMain)
    rafMain = requestAnimationFrame(() => {
      if (!auth.hasFullLinkAccess) return

      if (!enabled || !ts) {
        resetWetLinkColors(linkPolylinesMain, lastTrueMain)
        return
      }
      const frame = links.drywetFrameByIso(ts)
      const newTrue = frame ? new Set(frame.cml_rain_true) : new Set<number>()
      updateLinkColors(linkPolylinesMain, newTrue, lastTrueMain)
    })
  },
  { immediate: true },
)

watch(
  [() => config.wetLinksVisible, () => activeLayerSecondary.value?.currentTimestamp],
  ([enabled, ts]) => {
    cancelAnimationFrame(rafSecondary)
    rafSecondary = requestAnimationFrame(() => {
      if (!auth.hasFullLinkAccess) return

      if (!enabled || !ts) {
        resetWetLinkColors(linkPolylinesSecondary, lastTrueSecondary)
        return
      }
      const frame = links.drywetFrameByIso(ts)
      const newTrue = frame ? new Set(frame.cml_rain_true) : new Set<number>()
      updateLinkColors(linkPolylinesSecondary, newTrue, lastTrueSecondary)
    })
  },
  { immediate: true },
)

// this allows for layers updating
watch(
  () => currentTimestamp.value,
  async (tickEnd) => {
    if (!config.realtime) return
    if (!tickEnd) return

    // 1) sync (adds missing frames)
    await activeLayerMain.value?.syncSinceLast?.(tickEnd, { followLatest: false })

    if (config.splitView) {
      await activeLayerSecondary.value?.syncSinceLast?.(tickEnd, { followLatest: false })
    }

    // 2) force layers to newest available frame
    if (config.followLatestMain) {
      const main = activeLayerMain.value
      if (main) {
        const n = main.frames.length
        if (n > 0) main.showFrame(n - 1)
      }
      const secondary = activeLayerSecondary.value
      if (secondary) {
        const n = secondary.frames.length
        if (n > 0) secondary.showFrame(n - 1)
      }
    }
  },
)

// watchers for the filtered links and stations drawing
watch(
  () => links.filteredLinks,
  () => {
    if (links.hasLinks) {
      drawLinks()
    }
  },
)

watch(
  () => links.hasLinks,
  (hasLinks) => {
    if (!hasLinks) {
      links.clearActivity()
      return
    }
    if (config.activityCheckEnabled && auth.canViewLinkPoints) {
      void refreshLinkActivity(true)
    }
  },
)

watch(
  () => weatherStations.filteredStations,
  () => {
    if (weatherStations.hasStations) {
      drawStations()
    }
  },
)

watch(
  () => weatherData.selectedStationId,
  () => {
    drawStations()
  },
)

watch(
  () => cmlData.selectedCmlId,
  () => {
    drawLinks()
  },
)

watch(
  () => links.activityByLinkId,
  () => {
    drawLinks()
  },
  { deep: true },
)

watch(
  [() => config.activityCheckEnabled, () => config.start, () => config.end, () => auth.canViewLinkPoints],
  ([enabled, start, end, canView]) => {
    if (!enabled || !canView || !start || !end) {
      links.clearActivity()
      drawLinks()
      return
    }
    void refreshLinkActivity()
  },
)

async function copySelectedLinksToClipboard() {
  if (selectedLinkIds.value.size === 0) {
    return
  }
  const text = Array.from(selectedLinkIds.value).join(', ')
  try {
    await navigator.clipboard.writeText(text)
  } catch (err) {
    console.error('Failed to copy:', err)
  }
}

watch(
  () => config.splitView,
  (enabled) => {
    if (enabled && !secondaryMap.value) {
      initSecondaryMap()
    }

    nextTick(() => {
      map.value?.invalidateSize()
      if (enabled) secondaryMap.value?.invalidateSize()
    })
    if (!enabled) {
      clearSecondaryLayer()
    }
  },
)

watch(
  () => config.followPrimary,
  (enabled) => {
    if (enabled) {
      if (map.value && secondaryMap.value && !stopSync) {
        stopSync = syncPrimaryToSecondarySmooth(
          map.value as L.Map,
          secondaryMap.value as L.Map,
          () => config.splitView,
        )
      }
    } else {
      stopSync?.()
      stopSync = null
    }
  },
)

// on click outsides
// layer switchers
const layerSwitcherMain = useTemplateRef<HTMLElement>('layerSwitcherMain')
onClickOutside(
  layerSwitcherMain,
  () => {
    config.mainLayerSwitcherVisible = false
  },
  { ignore: ['#layer-button-main'] },
)

const layerSwitcherSecondary = useTemplateRef<HTMLElement>('layerSwitcherSecondary')
onClickOutside(
  layerSwitcherSecondary,
  () => {
    config.secondaryLayerSwitcherVisible = false
  },
  { ignore: ['#layer-button-secondary'] },
)

// link filter
const linkFilter = useTemplateRef<HTMLElement>('linkFilter')
onClickOutside(
  linkFilter,
  () => {
    config.linkFilterVisible = false
  },
  { ignore: ['#link-filter-button', '#table-button-close'] },
)

function setMapInteractivity(m: L.Map, enabled: boolean) {
  const action = enabled ? 'enable' : 'disable'
  // core interactions
  m.dragging?.[action]()
  m.touchZoom?.[action]()
  m.doubleClickZoom?.[action]()
  m.scrollWheelZoom?.[action]()
  m.boxZoom?.[action]()
  m.keyboard?.[action]()
    // Tap handler exists on mobile builds
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ; (m as any).tap?.[action]()
}

watch(
  [() => config.followPrimary, () => config.splitView],
  ([follow, split]) => {
    const m = secondaryMap.value
    if (!m) return
    // only lock when split view is active AND following
    const unlocked = !(split && follow)
    setMapInteractivity(m as L.Map, unlocked)
  },
  { immediate: true },
)
</script>

<template>
  <div class="map-shell" data-product="rain" :class="{ split: config.splitView, immersive: config.hideUI }">
    <main class="h-dvh">
      <div class="relative flex h-full w-full flex-row items-center justify-center">
        <div class="map-stage flex w-full">
          <!-- primary map -->
          <div :class="config.splitView ? 'w-1/2 border-r' : 'w-full'">
            <div id="map" class="leaflet-container z-0 h-full"></div>
          </div>
          <div v-show="config.splitView" class="relative w-1/2">
            <div id="secondary-map" class="leaflet-container z-0 h-full border-l-1"></div>
            <!-- interaction blocker + label -->
            <!-- <div v-if="config.followPrimary" class="absolute inset-0 z-10 p-3 flex items-end">

              <div class="bg-panel  border border-line p-1 text-sm text-ink">
                <span class="select-none">{{ t('Interaction disabled') }}</span>
              </div>
            </div> -->
          </div>
        </div>

        <div id="drag-box" class="pointer-events-none absolute z-40 hidden border-1 border-notice bg-notice/10">
        </div>

        <BuildVersions v-show="!config.hideUI" compact />
        <TopNavbar v-show="!config.hideUI">
          <template #settings>
            <span class="w-full border-b border-line pb-1.5 text-sm">{{ t('Settings') }}</span>

            <div class="flex w-full flex-col gap-y-1 pb-2">
              <div class="flex items-center gap-x-2">
                <label for="follow-latest-toggle" class="cursor-pointer text-sm select-none">
                  {{ t('Automatic layer update') }}
                </label>
                <input type="checkbox" id="follow-latest-toggle" :checked="config.followLatestMain"
                  @change="config.followLatestMain = !config.followLatestMain" />
              </div>
            </div>
            <div v-if="auth.canViewLinkPoints" class="flex w-full flex-col gap-y-1 pb-2">
              <div class="flex items-center gap-x-2">
                <label for="activity-check-toggle" class="cursor-pointer text-sm select-none">
                  {{ t('Filter by active links') }}
                </label>
                <input type="checkbox" id="activity-check-toggle" :checked="config.activityCheckEnabled"
                  @change="config.activityCheckEnabled = !config.activityCheckEnabled" />
              </div>
              <div v-if="config.activityCheckEnabled" class="text-xs text-secondary">
                <span v-if="links.activityLoading">
                  {{ t('Checking active links...') }} {{ links.activityProgress }}%
                </span>
                <span v-else-if="links.activitySummary">
                  {{ t('Active') }} {{ links.activitySummary.active }} {{ t('of') }} {{ links.activitySummary.total }}
                </span>
                <span v-else-if="links.activityError">{{ t('Active link check failed.') }}</span>
              </div>
              <div v-if="config.activityCheckEnabled" class="h-1.5 w-full overflow-hidden  bg-field">
                <div class="h-full bg-notice  "
                  :style="{ width: `${links.activityProgress}%` }"></div>
              </div>
            </div>
            <div v-if="links.hasLinks && auth.hasFullLinkAccess" class="flex w-full flex-col gap-y-1 pb-2">
              <div class="flex items-center gap-x-2">
                <label for="clusters-toggle" class="cursor-pointer text-sm select-none">
                  {{ t('Show link clusters') }}
                </label>
                <input type="checkbox" id="clusters-toggle" :checked="config.clustersVisible"
                  @change="toggleLinksCluster(clusterGroup as L.LayerGroup, clusterMarkers)" />
              </div>
              <div class="flex items-center gap-x-2">
                <label for="wet-links-toggle" class="cursor-pointer text-sm select-none">
                  {{ t('Show wet links') }}
                </label>
                <input type="checkbox" id="wet-links-toggle" :checked="config.wetLinksVisible"
                  @change="config.wetLinksVisible = !config.wetLinksVisible" />
              </div>
            </div>
          </template>
        </TopNavbar>

        <LeftMenu v-show="!config.hideUI">
          <!-- insert the button for copying link ids here -->
          <template #up> </template>

          <template #down>
            <button v-if="selectedLinkIds.size && auth.hasFullLinkAccess" :title="t('Copy link IDs')" :aria-label="t('Copy link IDs')" @click="copySelectedLinksToClipboard"><Copy /></button>
          </template>
        </LeftMenu>

        <RightMenu v-if="config.splitView && !config.hideUI" />

        <LinkFilter v-if="auth.hasFullLinkAccess && !config.hideUI" ref="linkFilter" />

        <LayerControls v-show="!config.hideUI" map-target="main" />
        <LayerControls v-if="config.splitView" v-show="!config.hideUI" map-target="secondary" />

        <LayerSwitcher v-if="config.mainLayerSwitcherVisible && !config.hideUI" map-target="main"
          ref="layerSwitcherMain" />
        <LayerSwitcher v-if="config.secondaryLayerSwitcherVisible && !config.hideUI" class="secondary"
          map-target="secondary" ref="layerSwitcherSecondary" />

        <!-- primary -->
        <PrecipitationBar v-if="
          (activeLayerMain?.id == 'merge1h') &&
          config.showLegend
        " :class="config.splitView ? 'right-[calc(50%+0.75rem)]' : 'right-3'" />
        <ReflectivityBar v-if="
          (activeLayerMain?.id == 'maxz' ||
            activeLayerMain?.id == 'cappi2km' ||
            activeLayerMain?.id == 'raincz') &&
          config.showLegend
        " :class="config.splitView ? 'right-[calc(50%+0.75rem)]' : 'right-3'" :layer-id="activeLayerMain.id" />

        <!-- secondary -->
        <PrecipitationBar v-if="activeLayerSecondary?.id == 'merge1h' && config.showLegend" />
        <ReflectivityBar v-if="
          (activeLayerSecondary?.id == 'maxz' ||
            activeLayerSecondary?.id == 'cappi2km' ||
            activeLayerSecondary?.id == 'raincz') &&
          config.showLegend
        " :layer-id="activeLayerSecondary.id" />

        <DataPlotting v-show="config.dataPlottingVisible && !config.hideUI" :start="config.start" :end="config.end" />
        <LinkTable v-if="auth.hasFullLinkAccess && links.showLinkTable && config.linkFilterVisible && !config.hideUI"
          ref="linkTable" />

      </div>
    </main>
  </div>
</template>
