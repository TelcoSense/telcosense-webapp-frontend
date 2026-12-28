import { defineStore } from 'pinia'
import { useDeviceStore } from './device'

// Archived observations remain available while rain calculations are offline.
export const historicRainCalculationEnabled = false

interface ConfigState {
  realtime: boolean
  start: string | null
  end: string | null
  datetimeFormat: 'UTC' | 'Europe/Prague'

  // visibility
  dataPlottingVisible: boolean
  mainLayerSwitcherVisible: boolean
  secondaryLayerSwitcherVisible: boolean
  layerControlsVisible: boolean
  linkFilterVisible: boolean
  clustersVisible: boolean
  barVisible: boolean
  wetLinksVisible: boolean
  activityCheckEnabled: boolean

  // NEW: global UI hide
  hideUI: boolean

  // splitview
  splitView: boolean
  followPrimary: boolean
  layerSwitchedTime: Date | null

  // realtime rolling
  followLatestMain: boolean
}

export const useConfigStore = defineStore('config', {
  state: (): ConfigState => ({
    realtime: true,
    start: null,
    end: null,
    datetimeFormat: 'UTC',

    // visibility
    dataPlottingVisible: false,
    mainLayerSwitcherVisible: false,
    secondaryLayerSwitcherVisible: false,

    layerControlsVisible: false,
    linkFilterVisible: false,
    clustersVisible: false,
    barVisible: false,
    wetLinksVisible: false,
    activityCheckEnabled: true,

    // NEW
    hideUI: false,

    // split view
    splitView: false,
    followPrimary: true,
    layerSwitchedTime: null,

    // realtime rolling
    followLatestMain: false,
  }),

  getters: {
    chartsCoverMap: (state) => state.dataPlottingVisible && useDeviceStore().isMobile,
    showLegend(): boolean {
      return this.barVisible && !this.hideUI && !this.chartsCoverMap
    },
  },

  actions: {
    setToRealtime() {
      this.realtime = true
    },

    setToHistoric(start: string, end: string) {
      this.$patch({ realtime: false, start, end })
    },

    toggleDatetimeFormat() {
      this.datetimeFormat = this.datetimeFormat === 'UTC' ? 'Europe/Prague' : 'UTC'
    },

    enableSplitView() {
      this.splitView = true
    },

    disableSplitView() {
      this.splitView = false
    },

    toggleSplitView() {
      this.splitView = !this.splitView
    },

    setLayerSwitchedTime() {
      this.layerSwitchedTime = new Date()
    },

    // NEW
    toggleHideUI() {
      this.hideUI = !this.hideUI
    },
  },
})
