import icon from '@telcosense/design/assets/favicon.svg'

const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href = icon
document.head.append(favicon)

export const token = (name: string) =>
  getComputedStyle(document.documentElement)
    .getPropertyValue('--' + name)
    .trim()
