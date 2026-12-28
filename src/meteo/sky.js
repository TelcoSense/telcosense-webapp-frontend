// Adapted from TelcoSense Meteo e0a19b4, frontend/utils.js and frontend/rain.js.
// Copyright 2026 TelcoSense. See public/sky/METEO-LICENSE.txt and CREDITS.txt.
import SunCalc from 'suncalc'
import { brightStars } from './bright-stars.js'

// Vaisala PWD SYNOP output, WMO table 4680. Colors are dashboard design choices.
function sky(day, night, icon, density, count = 0, drops = []) {
  return {day, night, icon, density, count, drops};
}

const skies = {
  clear: sky("#60B2FE", "#192F50", "PCLOUDY", 150000),
  haze: sky("#AD9E86", "#49423C", "FOG", 65000),
  denseHaze: sky("#958773", "#3B3632", "FOG", 50000),
  mist: sky("#A4B6BB", "#485761", "FOG", 50000),
  fog: sky("#919FA3", "#3C464C", "FOG", 30000),
  thinFog: sky("#A0AEB2", "#49545B", "FOG", 50000),
  thickFog: sky("#808D92", "#333E45", "FOG", 20000),
  recent: sky("#7894A4", "#304252", "UNKNOWN", 70000),
  unknown: sky("#78838C", "#333D48", "UNKNOWN", Infinity),

  precip: sky("#687F92", "#324353", "RAIN", 40000, 800, ["particle"]),
  heavyPrecip: sky("#40576D", "#22303F", "RAIN", 20000, 4000, ["particle"]),
  lightDrizzle: sky("#819CA3", "#3A505A", "RAIN", 50000, 200, ["drop"]),
  drizzle: sky("#6E8C96", "#30454F", "RAIN", 40000, 400, ["drop"]),
  heavyDrizzle: sky("#587887", "#273B47", "RAIN", 35000, 800, ["drop"]),
  lightRain: sky("#6085A2", "#30485F", "RAIN", 40000, 1600, ["drop"]),
  rain: sky("#476C8D", "#24394E", "SHOWER", 30000, 3200, ["drop"]),
  heavyRain: sky("#324F6D", "#192B3D", "SHOWER", 20000, 6400, ["drop"]),
  downpour: sky("#293F5A", "#142234", "SHOWER", 16000, 8000, ["drop"]),

  lightFreezingDrizzle: sky("#929CAB", "#434A5D", "SLEET", 50000, 200, ["drop"]),
  freezingDrizzle: sky("#818CA1", "#394155", "SLEET", 40000, 400, ["drop"]),
  heavyFreezingDrizzle: sky("#707C93", "#303A4D", "SLEET", 35000, 800, ["drop"]),
  lightFreezingRain: sky("#818CAC", "#3E4560", "SLEET", 40000, 1600, ["drop"]),
  freezingRain: sky("#6A7698", "#303951", "SLEET", 30000, 3200, ["drop"]),
  heavyFreezingRain: sky("#566280", "#242D44", "SLEET", 20000, 6400, ["drop"]),
  lightMix: sky("#939BB0", "#464D63", "SLEET", 40000, 1600, ["drop", "snowflake"]),
  mix: sky("#788399", "#333D53", "SLEET", 25000, 4000, ["drop", "snowflake"]),
  lightSnow: sky("#AEC4D1", "#516678", "SNOW", 40000, 1600, ["snowflake"]),
  snow: sky("#96B0C1", "#415769", "SNOW", 30000, 3200, ["snowflake"]),
  heavySnow: sky("#829CAF", "#344859", "SNOW", 20000, 6400, ["snowflake"]),
  lightPellets: sky("#94ACAF", "#41595D", "SNOW", 40000, 1600, ["particle"]),
  pellets: sky("#7B989E", "#33494F", "SNOW", 30000, 3200, ["particle"]),
  heavyPellets: sky("#627F87", "#263A42", "SNOW", 20000, 6400, ["particle"]),
};

// Unqualified reports use a representative intensity without claiming a measured one.
const pwdConditions = new Map([
  [0, ["Clear", skies.clear]],
  [4, ["Haze, smoke or dust", skies.haze]],
  [5, ["Dense haze, smoke or dust", skies.denseHaze]],
  [10, ["Mist", skies.mist]],
  [20, ["Recent fog", skies.recent]],
  [21, ["Recent precipitation", skies.recent, "RAIN"]],
  [22, ["Recent drizzle or snow grains", skies.recent, "RAIN"]],
  [23, ["Recent rain", skies.recent, "SHOWER"]],
  [24, ["Recent snow", skies.recent, "SNOW"]],
  [25, ["Recent freezing precipitation", skies.recent, "SLEET"]],
  [30, ["Fog", skies.fog]],
  [31, ["Patchy fog", skies.thinFog]],
  [32, ["Thinning fog", skies.thinFog]],
  [33, ["Steady fog", skies.fog]],
  [34, ["Thickening fog", skies.thickFog]],
  [40, ["Precipitation", skies.precip]],
  [41, ["Light to moderate precipitation", skies.precip]],
  [42, ["Heavy precipitation", skies.heavyPrecip]],
  [50, ["Drizzle", skies.drizzle]],
  [51, ["Light drizzle", skies.lightDrizzle]],
  [52, ["Moderate drizzle", skies.drizzle]],
  [53, ["Heavy drizzle", skies.heavyDrizzle]],
  [54, ["Light freezing drizzle", skies.lightFreezingDrizzle]],
  [55, ["Moderate freezing drizzle", skies.freezingDrizzle]],
  [56, ["Heavy freezing drizzle", skies.heavyFreezingDrizzle]],
  [60, ["Rain", skies.rain]],
  [61, ["Light rain", skies.lightRain]],
  [62, ["Moderate rain", skies.rain]],
  [63, ["Heavy rain", skies.heavyRain]],
  [64, ["Light freezing rain", skies.lightFreezingRain]],
  [65, ["Moderate freezing rain", skies.freezingRain]],
  [66, ["Heavy freezing rain", skies.heavyFreezingRain]],
  [67, ["Light rain and snow", skies.lightMix]],
  [68, ["Moderate to heavy rain and snow", skies.mix]],
  [70, ["Snow", skies.snow]],
  [71, ["Light snow", skies.lightSnow]],
  [72, ["Moderate snow", skies.snow]],
  [73, ["Heavy snow", skies.heavySnow]],
  [74, ["Light ice pellets", skies.lightPellets]],
  [75, ["Moderate ice pellets", skies.pellets]],
  [76, ["Heavy ice pellets", skies.heavyPellets]],
  [80, ["Intermittent precipitation", skies.precip]],
  [81, ["Light rain showers", skies.lightRain]],
  [82, ["Moderate rain showers", skies.rain]],
  [83, ["Heavy rain showers", skies.heavyRain]],
  [84, ["Violent rain showers", skies.downpour]],
  [85, ["Light snow showers", skies.lightSnow]],
  [86, ["Moderate snow showers", skies.snow]],
  [87, ["Heavy snow showers", skies.heavySnow]],
]);

function mapCode(code, isDay) {
  const [text, palette, icon = palette.icon] = pwdConditions.get(code) ||
    ["Weather unknown", skies.unknown];
  return {
    text,
    icon: isDay || icon === "UNKNOWN" ? icon : icon + "0",
    palette,
    cloudDensity: palette.density,
    rain: palette.count,
    drops: palette.drops,
  };
}

const stationLatitude = 49.22712;
const stationLongitude = 16.57441;

function stationIsDay(now, sunrise, sunset) {
  return now > sunrise && now < sunset;
}

// Recover the daily solar arc from the two station events. At either event
// the sun's center is about 0.83 degrees below the geometric horizon.
function stationSun(now, sunrise, sunset) {
  if (!Number.isFinite(now) || !Number.isFinite(sunrise) || !Number.isFinite(sunset) || sunset <= sunrise) {
    return {elevation: -18, x: 50, y: 120, isDay: false};
  }
  const radians = Math.PI / 180;
  const latitude = stationLatitude * radians;
  const noon = (sunrise + sunset) / 2;
  const anglePerMs = Math.PI / 43200000;
  const halfDay = (sunset - noon) * anglePerMs;
  const a = Math.sin(latitude);
  const b = Math.cos(latitude) * Math.cos(halfDay);
  const declination = Math.asin(Math.sin(-0.83 * radians) / Math.hypot(a, b)) - Math.atan2(b, a);
  const hourAngle = (now - noon) * anglePerMs;
  const height = a * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);
  // Frame the daily arc between the horizon and the upper sky at solar noon.
  // Keep the physical elevation for twilight colors and atmospheric glow.
  const horizon = Math.cos(halfDay);
  const arc = (Math.cos(hourAngle) - horizon) / (1 - horizon);
  const dayProgress = Math.max(0, Math.min(1, (now - sunrise) / (sunset - sunrise)));
  return {
    time: now,
    elevation: Math.asin(Math.max(-1, Math.min(1, height))) / radians,
    // Illustrative east-to-west view, shared by the dashboard and preview.
    x: 9 + 82 * dayProgress,
    y: 100 - 86 * arc,
    isDay: stationIsDay(now, sunrise, sunset),
  };
}

function smoothStep(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

function mixSky(from, to, amount) {
  let color = "#";
  for (let i = 1; i < 7; i += 2) {
    const start = parseInt(from.slice(i, i + 2), 16);
    const end = parseInt(to.slice(i, i + 2), 16);
    color += ("0" + Math.round(start + (end - start) * amount).toString(16)).slice(-2);
  }
  return color;
}

function skyLighting(weather, sun) {
  const moon = stationMoon(sun.time);
  const p = weather.palette;
  const daylight = smoothStep(-9, 12, sun.elevation);
  const twilight = smoothStep(-10, -1, sun.elevation) * (1 - smoothStep(0, 12, sun.elevation));
  let transmission = Math.max(0.1, Math.min(0.85, p.density / 85000));
  if (p.icon === "FOG") transmission = 0.18;
  if (p === skies.clear) transmission = 1;
  if (p === skies.unknown) transmission = 0;

  const night = 1 - smoothStep(-6, 3, sun.elevation);
  const moonlight = moon ? moon.fraction * smoothStep(0, 35, moon.altitude) * night : 0;
  // Dense cloud and fog obscure the disc. Thin cloud crosses it in the foreground.
  const moonOpacity = moon ? night * smoothStep(-0.15, 3, moon.altitude) *
    smoothStep(0.01, 0.12, moon.fraction) * smoothStep(0.24, 0.82, transmission) : 0;
  const base = mixSky(p.night, p.day, daylight);
  const top = mixSky(base, "#091831", 0.12 + transmission * 0.30);
  const pale = mixSky(base, "#E4EDF2", 0.09 + 0.34 * daylight);
  const horizon = mixSky(pale, "#F3A775", twilight * transmission * 0.85);
  const glow = twilight * transmission;
  const position = " at " + sun.x.toFixed(2) + "% " + sun.y.toFixed(2) + "%";
  const layers = [];
  if (moonOpacity > 0) {
    const scatter = moonOpacity * moon.fraction;
    const halo = opacity => "rgba(211,228,255," + (opacity * scatter).toFixed(3) + ")";
    layers.push("radial-gradient(circle var(--lunar-halo) at " + moon.x.toFixed(2) + "% " +
      moon.y.toFixed(2) + "%, " + halo(0.52) + " 9%, " + halo(0.30) + " 15%, " +
      halo(0.15) + " 26%, " + halo(0.055) + " 52%, " + halo(0) + " 100%)");
  }
  if (p === skies.clear && sun.elevation > -9) {
    const lowSun = 1 - smoothStep(0, 15, sun.elevation);
    const core = mixSky("#FFFFF6", "#FFDF99", lowSun);
    const rim = mixSky("#FFF9DA", "#FFC578", lowSun);
    // Keep the apparent disc size proportional to the sky's height across aspect ratios.
    // The wider halo fades through twilight after the disc drops below the frame.
    const strength = smoothStep(-9, -1.5, sun.elevation);
    const tint = mixSky("#FFF5DA", "#FFBD7A", lowSun);
    const rgb = [1, 3, 5].map(i => parseInt(tint.slice(i, i + 2), 16)).join(",");
    const halo = opacity => "rgba(" + rgb + "," + (strength * opacity).toFixed(3) + ")";
    layers.push("radial-gradient(circle var(--solar-halo)" + position + ", " + core +
      " 0%, " + core + " 5.2%, " + rim + " 6.4%, " + halo(0.82) + " 7.6%, " +
      halo(0.55) + " 11%, " + halo(0.26) + " 22%, " + halo(0.10) + " 45%, " + halo(0) + " 100%)");
  }
  layers.push("radial-gradient(ellipse at " + sun.x.toFixed(2) + "% 100%, rgba(255,184,121," +
    glow.toFixed(3) + "), rgba(255,184,121,0) 62%)");
  layers.push("linear-gradient(to bottom, " + top + ", " + base + " 60%, " + horizon + ")");
  return {
    background: layers.join(", "),
    moon, moonOpacity,
    starVisibility: (1 - smoothStep(-16, -3, sun.elevation)) * smoothStep(0.55, 1, transmission),
    moonlight,
    cloud: mixSky(mixSky(mixSky("#53637A", "#94A6BF", moonlight * transmission),
      mixSky("#AFBBC7", "#FFFFFF", transmission), daylight), "#F5BEA2", glow * 0.78),
    precipitation: mixSky("#8999AF", "#F8FBFF", 0.20 + 0.80 * daylight),
  };
}

function stationMoon(time) {
  if (!Number.isFinite(time)) return null;
  const date = new Date(time);
  const pos = SunCalc.getMoonPosition(date, stationLatitude, stationLongitude);
  const light = SunCalc.getMoonIllumination(date);
  const degrees = 180 / Math.PI;
  const altitude = pos.altitude * degrees;
  return Object.assign(skyPoint(pos.azimuth * degrees, altitude), {
    altitude, fraction: light.fraction,
    limb: (pos.parallacticAngle - light.angle) * degrees - 90,
    rotation: pos.parallacticAngle * degrees,
  });
}

// Azimuth is measured westward from south. East is screen left.
function skyPoint(azimuth, altitude) {
  return {x: 50 + azimuth / 2.4, y: 100 - altitude * 1.15};
}

// Meteo's orthographic sky spans two vertical units. Speed is in those units per second.
export function cloudSpeed(wind, layer) {
  return (0.01 + 0.00375 * Math.min(12, Math.abs(wind))) * (0.4 + layer);
}

function cloudPhotos(weather) {
  if (weather.palette === skies.clear) return ["feather", "distant", "cumulus"];
  if (weather.palette.icon === "FOG") return ["veil", "feather"];
  return ["bank", "broken", "cumulus"];
}

function updateStars(target, time, lighting) {
  let layer = target.querySelector(".sky-stars");
  if (!Number.isFinite(time) || !lighting.starVisibility) {
    if (layer) layer.style.display = "none";
    return;
  }
  if (!layer) {
    layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    layer.setAttribute("class", "sky-stars");
    layer.setAttribute("aria-hidden", "true");
  }
  // Keep the stars behind the moon even when the moon has just risen.
  if (target.firstChild !== layer) target.insertBefore(layer, target.firstChild);
  layer.style.display = "block";
  layer.style.opacity = lighting.starVisibility;
  const minute = Math.floor(time / 60000);
  const limit = -0.5 + 4.5 * lighting.starVisibility - 0.75 * lighting.moonlight;
  const key = minute + "-" + limit.toFixed(1);
  if (layer.getAttribute("data-sky") === key) return;
  layer.setAttribute("data-sky", key);

  const rad = Math.PI / 180;
  const days = minute / 1440 - 10957.5; // Days since J2000.0 in UTC.
  const sidereal = (280.46061837 + 360.98564736629 * days + stationLongitude) % 360;
  const sinLat = Math.sin(stationLatitude * rad), cosLat = Math.cos(stationLatitude * rad);
  const starScale = 0.8; // Scale the dashboard stars and their rims for the station preview.
  const dots = [];
  brightStars.forEach(([ra, dec, mag, color]) => {
    if (mag >= limit) return;
    const hour = (sidereal - ra) * rad;
    const cosDec = Math.cos(dec * rad), sinDec = Math.sin(dec * rad);
    const altitude = Math.asin(sinLat * sinDec + cosLat * cosDec * Math.cos(hour)) / rad;
    if (altitude <= 1) return;
    const azimuth = Math.atan2(Math.sin(hour) * cosDec,
      Math.cos(hour) * cosDec * sinLat - sinDec * cosLat) / rad;
    const point = skyPoint(azimuth, altitude);
    if (point.x < 0 || point.x > 100 || point.y < 0) return;
    const brightness = smoothStep(0, 0.95, limit - mag) * smoothStep(1, 16, altitude);
    const radius = starScale * (1.05 + 0.26 * (3.5 - mag));
    const tint = color > 1 ? "#ffe0be" : color < 0.15 ? "#e2ebff" : "#f4f3ea";
    const rim = mag < 1.5 ? ' stroke="' + tint + '" stroke-width="' + (1.5 * starScale).toFixed(2) + '" stroke-opacity="0.18"' : '';
    dots.push('<circle cx="' + point.x.toFixed(2) + '%" cy="' + point.y.toFixed(2) +
      '%" r="' + radius.toFixed(2) + '" fill="' + tint + '"' + rim + ' opacity="' +
      (brightness * (0.70 + 0.30 * smoothStep(0, 4, 3.5 - mag))).toFixed(2) + '"/>');
  });
  layer.innerHTML = dots.join("");
}

function updateMoon(target, lighting) {
  const moon = lighting.moon;
  let disc = target.querySelector(".sky-moon");
  if (!lighting.moonOpacity) {
    if (disc) disc.style.display = "none";
    return;
  }
  if (!disc) {
    const id = target.id + "-moon-phase";
    target.insertAdjacentHTML("afterbegin", '<svg class="sky-moon" aria-hidden="true" viewBox="-1 -1 2 2">' +
      '<defs><clipPath id="' + id + '"><path/></clipPath></defs><g clip-path="url(#' + id + ')">' +
      '<image x="-1" y="-1" width="2" height="2" xlink:href="/sky/moon.webp"/></g></svg>');
    disc = target.querySelector(".sky-moon");
  }
  disc.style.display = "block";
  disc.style.left = moon.x + "%";
  disc.style.top = moon.y + "%";
  disc.style.opacity = lighting.moonOpacity;
  // An orthographic sphere's terminator is an ellipse with this signed radius.
  const radius = 1 - 2 * moon.fraction;
  const path = disc.querySelector("path");
  path.setAttribute("d", "M0 -1 A1 1 0 0 1 0 1 A" + Math.abs(radius) + " 1 0 0 " +
    (radius < 0 ? 1 : 0) + " 0 -1 Z");
  path.setAttribute("transform", "rotate(" + moon.limb + ")");
  disc.querySelector("image").setAttribute("transform", "rotate(" + moon.rotation + ")");
}

// Use Brno's calendar day even when the visitor is in another time zone.
const dateParts = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit'
})

export function skyAt(now, data) {
  const localDay = dateParts.format(now)
  const noon = new Date(localDay + 'T12:00:00Z')
  const times = SunCalc.getTimes(noon, stationLatitude, stationLongitude)
  const validEvent = (time, fallback) => {
    const ms = Date.parse(time)
    return Number.isFinite(ms) && dateParts.format(ms) === localDay ? ms : fallback.valueOf()
  }
  const reportedSunrise = validEvent(data?.sunrise, times.sunrise)
  const reportedSunset = validEvent(data?.sunset, times.sunset)
  const validDay = reportedSunset > reportedSunrise
  const sunrise = validDay ? reportedSunrise : times.sunrise.valueOf()
  const sunset = validDay ? reportedSunset : times.sunset.valueOf()
  const sun = stationSun(now, sunrise, sunset)
  const measured = pwdConditions.has(data?.code)
  // Without a station report use only the solar cycle, never invent a condition.
  const weather = mapCode(measured ? data.code : 0, sun.isDay)
  const lighting = skyLighting(weather, sun)
  const wind = Number.isFinite(data?.windSpeed) && Number.isFinite(data?.windDir)
    ? data.windSpeed * Math.sin(data.windDir * Math.PI / 180) : 0
  return {
    sunrise, sunset, sun, lighting, wind,
    description: measured ? weather.text : '',
    icon: measured ? weather.icon : null,
    clouds: cloudPhotos(weather),
    density: weather.cloudDensity,
    clear: weather.palette === skies.clear,
    fog: weather.palette.icon === 'FOG',
    count: weather.rain,
    drops: weather.drops,
  }
}

export function paintSky(target, scene) {
  target.style.backgroundImage = scene.lighting.background
  updateMoon(target, scene.lighting)
  updateStars(target, scene.sun.time, scene.lighting)
}
