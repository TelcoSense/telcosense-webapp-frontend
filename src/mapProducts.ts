export const mapProducts = {
  rain: [
    { id: 'maxz', label: 'MAXZ', group: 'ČHMÚ' },
    { id: 'cappi2km', label: 'PseudoCAPPI 2 km', group: 'ČHMÚ' },
    { id: 'merge1h', label: 'MERGE1H', group: 'ČHMÚ' },
    { id: 'raincz', label: 'TelcoRain intensity', group: 'TelcoRain' },
    { id: 'rainsum', label: 'TelcoRain 1h sum', group: 'TelcoRain' },
  ],
  temp: [
    { id: 'tempchmi', label: 'ČHMÚ temperature', group: 'ČHMÚ' },
    { id: 'tempcz', label: 'TelcoTemp CML', group: 'TelcoTemp' },
    { id: 'tempref', label: 'TelcoTemp reference', group: 'TelcoTemp' },
  ],
}

export function productPath(id: string) {
  return '/' + (id === 'cappi2km' ? 'pseudocappi2km' : id)
}
