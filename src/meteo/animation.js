// Adapted from TelcoSense Meteo frontend/rain.js, revision e0a19b4.
// Copyright 2026 TelcoSense. See public/sky/METEO-LICENSE.txt.
import * as THREE from 'three'
import { cloudSpeed } from './sky.js'

// Each particle has a stable depth, size and fall rate. Positions are evaluated
// from elapsed seconds on the GPU so a slow TV and a fast monitor see the same motion.
const fallVertex = `
  uniform float seconds, wind, windTravel, height, aspect;
  attribute vec4 variation;
  varying float angle, tilt, opacity;
  void main() {
    float depth = mix(16.0, 170.0, position.z);
    float span = depth * 1.155;
    float phase = variation.x * 6.2832;
    float size = mix(0.13, 0.38, variation.y);
    float speed = mix(40.0, 64.0, variation.z);
    float windFactor = 0.45;
    float sway = 0.0;
    angle = 0.0;
    tilt = 1.0;
    #ifdef SNOW
      speed = mix(1.7, 5.2, variation.z);
      float flutter = seconds * mix(0.7, 1.9, variation.w) + phase;
      windFactor = 1.4;
      sway = (sin(flutter) + 0.45 * sin(flutter * 0.63 + phase)) * mix(0.45, 1.7, variation.y);
      // A shared slow gust carries flakes together; local flutter is independent.
      sway += wind * 0.55 * sin(seconds * 0.32 + position.y);
      angle = phase + seconds * (variation.w - 0.5) + 0.6 * sin(flutter);
      tilt = 0.72 + 0.28 * cos(flutter);
      size *= 1.65;
    #elif defined(PELLET)
      speed = mix(12.0, 25.0, variation.z);
    #else
      size *= 2.8;
      angle = -atan(wind * windFactor / speed);
    #endif
    vec2 bounds = span * vec2(aspect, 1.0);
    // Wrap outside the clip rectangle, including the edges of near sprites.
    vec2 travel = vec2(windTravel * windFactor + sway, -seconds * speed);
    vec2 xy = fract(position.xy + travel / (1.2 * bounds)) * 2.4 - 1.2;
    gl_Position = vec4(xy, 0.0, 1.0);
    gl_PointSize = clamp(size * height / span, 1.1, 21.0);
    opacity = mix(0.42, 0.92, 1.0 - position.z) * mix(0.68, 1.0, variation.y);
  }
`

const fallFragment = `
  uniform vec3 tint;
  uniform sampler2D flake;
  varying float angle, tilt, opacity;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float s = sin(angle), c = cos(angle);
    p = mat2(c, -s, s, c) * p;
    #ifdef SNOW
      p.x /= tilt;
      if (max(abs(p.x), abs(p.y)) > 0.5) discard;
      float alpha = texture2D(flake, p + 0.5).a;
    #elif defined(PELLET)
      float alpha = 1.0 - smoothstep(0.19, 0.49, length(p));
    #else
      float alpha = (1.0 - smoothstep(0.1, 0.5, length(p * vec2(5.0, 1.0)))) * 0.73;
    #endif
    gl_FragColor = vec4(tint, alpha * opacity);
  }
`

export class Rain {
  constructor(target, weather, context) {
    this.target = target
    this.renderer = new THREE.WebGLRenderer({ canvas: context.canvas, context, alpha: true })
    this.renderer.setClearColor(0, 0)
    this.scene = new THREE.Scene()
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
    this.camera.position.z = 2
    this.loader = new THREE.TextureLoader()
    this.cloudDirection = 1
    this.clouds = []
    this.makeClouds(weather)
    this.precipitation = weather.drops.map((drop) =>
      this.makeParticles(drop, weather.count / weather.drops.length),
    )
    this.setLighting(weather.lighting, weather.wind)
    this.updateSize = this.updateSize.bind(this)
    this.updateSize()
    target.appendChild(this.renderer.domElement)
    this.resize = new ResizeObserver(this.updateSize)
    this.resize.observe(target)
    this.started = performance.now()
    this.windTravel = 0
    this.lastFrame = this.started
    this.animate = this.animate.bind(this)
    this.resume()
  }

  makeClouds(weather) {
    const clear = weather.clear
    const fog = weather.fog
    this.cloudMaterials = weather.clouds.map(
      (name) =>
        new THREE.SpriteMaterial({
          map: this.loader.load('/sky/' + name + '.webp'),
          transparent: true,
          depthTest: false,
          depthWrite: false,
          opacity: fog ? 0.29 : clear ? 0.76 : 0.88,
        }),
    )
    // With only a few clouds, random spacing can leave the miniature looking still.
    // Space each row evenly and give it a common speed so gaps don't grow over time.
    const clearHeights = [-0.49, -0.18, -0.38, 0.55, 0.27]
    const count = clear ? clearHeights.length : Math.ceil(410000 / weather.density)
    for (let i = 0; i < count; i++) {
      const cloud = new THREE.Sprite(this.cloudMaterials[i % this.cloudMaterials.length])
      if (clear) {
        const distant = i < 3
        cloud.userData.start = distant ? (i + 0.4) / 3 : (i - 3 + 0.6) / 2
        cloud.userData.layer = distant ? 0.28 : 0.74
        cloud.position.y = clearHeights[i]
      } else {
        cloud.userData.start = (i + 0.2 + 0.6 * Math.random()) / count
        cloud.userData.layer = (i * 0.618 + Math.random() * 0.16) % 1
        cloud.position.y = -0.68 + cloud.userData.layer * 1.83
      }
      const layer = cloud.userData.layer
      const width = clear ? 1 + layer * 1.4 : 1.9 + layer * 3.1
      cloud.scale.set(width, width / 2, 1)
      cloud.renderOrder = layer
      this.scene.add(cloud)
      this.clouds.push(cloud)
    }
  }

  makeParticles(drop, count) {
    const geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(count * 3)
    const variations = new Float32Array(count * 4)
    for (let i = 0; i < positions.length; i++) positions[i] = Math.random()
    for (let i = 0; i < variations.length; i++) variations[i] = Math.random()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('variation', new THREE.BufferAttribute(variations, 4))
    const material = new THREE.ShaderMaterial({
      defines: drop === 'snowflake' ? { SNOW: 1 } : drop === 'particle' ? { PELLET: 1 } : {},
      uniforms: {
        seconds: { value: 0 },
        wind: { value: 0 },
        windTravel: { value: 0 },
        height: { value: 1 },
        aspect: { value: 1 },
        tint: { value: new THREE.Color() },
        flake: { value: drop === 'snowflake' ? this.loader.load('/sky/snowflake.png') : null },
      },
      vertexShader: fallVertex,
      fragmentShader: fallFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
    const points = new THREE.Points(geometry, material)
    points.renderOrder = 1
    points.frustumCulled = false
    this.scene.add(points)
    return points
  }

  setLighting(lighting, wind) {
    this.wind = Math.min(12, Math.max(-12, wind))
    // Keep the existing direction through calm or nearly head-on winds.
    if (Math.abs(this.wind) > 0.25) this.cloudDirection = Math.sign(this.wind)
    this.cloudMaterials.forEach((material) => material.color.set(lighting.cloud))
    this.precipitation.forEach((points) => {
      points.material.uniforms.tint.value.set(lighting.precipitation)
      points.material.uniforms.wind.value = this.wind
    })
  }

  updateSize() {
    const width = Math.max(1, this.target.clientWidth)
    const height = Math.max(1, this.target.clientHeight)
    if (this.skyWidth === width && this.skyHeight === height) return
    this.skyWidth = width
    this.skyHeight = height
    this.aspect = width / height
    this.camera.left = -this.aspect
    this.camera.right = this.aspect
    this.camera.updateProjectionMatrix()
    // Keep typography and charts at native resolution. Only the sky is upscaled.
    const scale = Math.min(window.devicePixelRatio || 1, 1080 / width, 720 / height)
    const bufferWidth = Math.max(1, Math.round(width * scale))
    const bufferHeight = Math.max(1, Math.round(height * scale))
    this.renderer.setSize(bufferWidth, bufferHeight, false)
    this.precipitation.forEach((points) => {
      points.material.uniforms.aspect.value = this.aspect
      points.material.uniforms.height.value = bufferHeight
      const density = Math.min(1, Math.max(0.06, (bufferWidth * bufferHeight) / 1800000))
      points.geometry.setDrawRange(
        0,
        Math.ceil(points.geometry.attributes.position.count * density),
      )
    })
  }

  pause() {
    cancelAnimationFrame(this.frame)
    this.frame = null
  }

  resume() {
    if (this.frame != null) return
    const now = performance.now()
    this.started += now - this.lastFrame
    this.lastFrame = now
    this.animate(now)
  }

  animate(now) {
    this.frame = requestAnimationFrame(this.animate)
    const seconds = (now - this.started) / 1000
    const dt = (now - this.lastFrame) / 1000
    this.windTravel += dt * this.wind
    this.clouds.forEach((cloud) => {
      const span = 2 * this.aspect + cloud.scale.x
      // Keep travel continuous when a fresh wind reading arrives.
      const travel = dt * this.cloudDirection * cloudSpeed(this.wind, cloud.userData.layer)
      cloud.userData.start += travel / span
      cloud.userData.start -= Math.floor(cloud.userData.start)
      cloud.position.x = (cloud.userData.start - 0.5) * span
    })
    this.lastFrame = now
    this.precipitation.forEach((points) => {
      points.material.uniforms.seconds.value = seconds
      points.material.uniforms.windTravel.value = this.windTravel
    })
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    this.resize.disconnect()
    this.precipitation.forEach((points) => {
      const texture = points.material.uniforms.flake.value
      if (texture) texture.dispose()
      points.geometry.dispose()
      points.material.dispose()
    })
    this.cloudMaterials.forEach((material) => {
      material.map.dispose()
      material.dispose()
    })
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}
