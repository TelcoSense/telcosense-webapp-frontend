import { version } from '../package.json'

// git archive expands the build ID when packaging a VM release.
const revision = '$Format:%H$'
const suffix = /^[0-9a-f]{40}$/.test(revision) ? '+' + revision.slice(0, 7) : '-dev'
export const frontendVersion = 'v' + version + suffix
