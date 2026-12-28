import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import url from '@/assets/boards/environmental-station.glb?url'

// The display export is centred on the PCB, with the component side facing +Z.
export async function createBoard(context, signal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('Station model unavailable')
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene: model } = await loader.parseAsync(await response.arrayBuffer(), '')
  const scene = new Scene()
  const camera = new PerspectiveCamera(15.9, 10 / 9, 0.1, 20)
  camera.position.z = 7.6
  const key = new DirectionalLight(0xfff6e8, 2.25)
  key.position.set(-4, 6, 8)
  const rim = new DirectionalLight(0xc9e7ff, 1.85)
  rim.position.set(6, -2, 4)
  const fill = new HemisphereLight(0xf8fcff, 0x9caec0, 1.65)
  fill.position.set(0, 0, 1)
  scene.add(model, key, rim, fill)
  let renderer
  function dispose() {
    model.traverse((part) => {
      if (!(part instanceof Mesh)) return
      part.geometry.dispose()
      const map = part.material.map
      if (map) {
        map.image.close?.()
        map.dispose()
      }
      part.material.dispose()
    })
    renderer?.dispose()
  }
  if (signal.aborted) {
    dispose()
    throw signal.reason
  }
  signal.addEventListener('abort', dispose, { once: true })
  const canvas = context.canvas
  renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })

  renderer.toneMapping = NeutralToneMapping
  function render(pitch, yaw) {
    // Supersample fine traces, capping the buffer size on high-density phones.
    const ratio = Math.min(2, Math.max(1.5, window.devicePixelRatio))
    const width = Math.round(canvas.clientWidth * ratio)
    const height = Math.round(canvas.clientHeight * ratio)
    if (!width || !height) return
    if (canvas.width !== width || canvas.height !== height) {
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    model.rotation.set(pitch, yaw, pitch * yaw * 0.5, 'ZYX')
    renderer.render(scene, camera)
  }
  return { render }
}
