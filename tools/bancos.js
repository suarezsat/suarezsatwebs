import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { gunzipSync } from 'fflate'

// Medidas en milímetros. En el GLB del taller Y es la vertical y -Z es
// el segundo eje de la mesa. Las piezas llevan su traslación ya acumulada.
const V = (...values) => new T.Vector3(...values)
const radians = T.MathUtils.degToRad
const presets = {
  giro: [[223, 226, 345], 358, 337],
  mesa: [[218, 115, 390], 1160, 730],
  borde: [[220, 132, 410], 850, 430],
  cuerdas: [[182, 141, 358], 4600, 690],
  xyz: [[204, 109, 312], 2180, 1750],
  oblicuo: [[485, 130, 207], 3040, 2970],
  vertical: [[102, 80, 440], 2840, 1380],
}
export function createBench(host, parts, contextLost) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  const scene = new T.Scene()
  const canvas = renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    'Banco de ensayo en 3D. Arrastra o usa las flechas para girar, más y menos para el zoom.',
  )
  canvas.addEventListener('webglcontextlost', contextLost, { once: true })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 24000)
  camera.position.set(1, 1, 2).setLength(9200)
  const controls = new OrbitControls(camera, canvas)
  controls.minZoom = 0.42
  controls.maxZoom = 40
  controls.rotateSpeed = 0.75
  controls.zoomSpeed = 0.8
  controls.screenSpacePanning = true
  scene.add(new T.HemisphereLight(0xfffcf8, 0xb7d2ef, 1.12))
  for (const [pos, power, color] of [
    [[2, 3, 2], 3.05, 0xfff2dc],
    [[-4, 1, 2], 1.22, 0xc0e5ff],
    [[1, 2, -5], 3.15, 0xfcf1de],
  ]) {
    const sun = new T.DirectionalLight(color, power)
    sun.position.set(...pos)
    scene.add(sun)
  }
  // La geometría de la R4 se comparte con el primer visor. Los materiales se
  // clonan para que marcar una pieza en él no cambie el color de este dron.
  const craft = new T.Group()
  for (const { mesh, reference } of parts) {
    if (reference) continue
    const mat = mesh.material.clone()
    mat.emissive.setHex(0)
    mat.metalness *= 0.53
    const twin = new T.Mesh(mesh.geometry, mat)
    craft.add(twin)
  }
  const axes = ['base', 'portal', 'wagon', 'bridge', 'hub', 'yaw', 'roll', 'air']
  const groups = Object.fromEntries(axes.map((name) => [name, new T.Group()]))
  const { base, portal, wagon, bridge, hub, yaw, roll, air } = groups
  scene.add(base, portal, wagon, bridge, hub, yaw)
  yaw.add(roll)
  roll.add(air)
  air.add(craft)
  let current = '',
    pivot = 0,
    travel = 0,
    detail = false,
    prevCenter = null
  let width = 1,
    height = 1,
    raf = 0,
    visible = false,
    ready = false
  const center = V()
  const state = { lift: 0, depth: 0, cross: 0, yaw: 0, roll: 0, pitch: 0 }
  const objects = []
  const threads = []
  function render() {
    if (!visible || !ready || raf || document.hidden) return
    raf = requestAnimationFrame(() => {
      raf = 0
      if (ready && visible) {
        // El trazo de un píxel evita que el hilo desaparezca al ver el banco completo.
        for (const mat of threads) mat.wireframe = !detail && camera.zoom < 3
        renderer.render(scene, camera)
      }
    })
  }
  function projection() {
    if (!current) return
    const [, sy, sx] = presets[current]
    let spanY = sy,
      spanX = sx
    if (detail) {
      spanX = travel === null ? 232 : current === 'cuerdas' ? 480 : 290
      spanY = travel === null ? 211 : current === 'cuerdas' ? 418 : 238
    } else if (current === 'xyz') spanY += state.lift * 0.95
    const aspect = width / height
    const half = Math.max(spanY, spanX / aspect) / 2
    camera.top = half
    camera.bottom = -half
    camera.left = -half * aspect
    camera.right = half * aspect
    camera.updateProjectionMatrix()
  }
  function follow() {
    if (detail) {
      center.copy(yaw.position)
      if (current === 'cuerdas') center.y += 70
    } else
      switch (current) {
        case 'giro':
          center.set(0, 116, 0)
          break
        case 'mesa':
          center.set(0, 442, -30)
          break
        case 'borde':
          center.set(0, -95 + state.lift, 0)
          break
        case 'cuerdas':
          center.set(0, 2000, 0)
          break
        case 'xyz':
          center.set(0, 760 + state.lift * 0.5, 0)
          projection()
          break
        case 'oblicuo':
          center.set(0, 0, 102)
          break
        case 'vertical':
          center.set(430, 0, 0)
          break
      }
    if (prevCenter) {
      const change = center.clone().sub(prevCenter)
      camera.position.add(change)
      controls.target.add(change)
    }
    prevCenter = center.clone()
  }
  function pose(values) {
    Object.assign(state, values)
    const { cross: x, depth: y, lift: h } = state
    wagon.position.set(x, 0, -y)
    portal.position.set(0, 0, -y)
    bridge.position.set(0, h, 0)
    hub.position.set(x, h, -y)
    yaw.position.set(x, pivot + h, -y)
    yaw.rotation.y = radians(state.yaw)
    roll.rotation.z = -radians(state.roll)
    air.rotation.x = radians(state.pitch)
    follow()
    render()
  }
  function frame(close) {
    detail = close
    prevCenter = null
    follow()
    const pos =
      detail && travel === null
        ? current === 'oblicuo'
          ? [247, 130, 300]
          : [-230, 150, 328]
        : presets[current][0]
    camera.zoom = 1
    camera.position.copy(V(...pos).setLength(9200)).add(center)
    controls.target.copy(center)
    projection()
    controls.update()
    render()
  }
  function resize() {
    width = Math.max(1, host.clientWidth)
    height = Math.max(1, host.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8, 1540 / Math.max(width, height)))
    renderer.setSize(width, height, false)
    projection()
    render()
  }
  function zoom(ratio) {
    camera.zoom = T.MathUtils.clamp(camera.zoom * ratio, controls.minZoom, controls.maxZoom)
    camera.updateProjectionMatrix()
    render()
  }
  function orbit(angle) {
    const direction = camera.position.clone().sub(controls.target)
    const s = new T.Spherical().setFromVector3(direction)
    s.theta += angle
    camera.position.setFromSpherical(s).add(controls.target)
    controls.update()
    render()
  }
  function clear() {
    ready = false
    for (const obj of objects) {
      obj.removeFromParent()
      obj.geometry.dispose()
      obj.material.dispose()
    }
    objects.length = 0
    threads.length = 0
  }
  async function load(name, signal) {
    if (!Object.hasOwn(presets, name)) throw Error('Banco desconocido')
    const response = await fetch('assets/3d/banco-' + name + '.bin', { signal })
    if (!response.ok) throw Error('Banco no disponible')
    const bytes = gunzipSync(new Uint8Array(await response.arrayBuffer()))
    if (signal.aborted) return
    const end = 4 + new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
    const [baseHeight, distance, items] = JSON.parse(new TextDecoder().decode(bytes.subarray(4, end)))
    const offset = bytes.byteOffset + end
    clear()
    current = name
    pivot = baseHeight
    travel = distance
    // El origen del dron va en el centro del soporte, con los mismos
    // desplazamientos de montaje que las escenas en seco del taller.
    if (travel === null) craft.position.set(0.3542, 3.696, -1.028)
    else craft.position.set(0, 2.65, -1.1)
    for (const [g, xyz, color, [p, n], [idx, count, type]] of items) {
      const geo = new T.BufferGeometry()
      const v = new Float32Array(bytes.buffer, offset + p, 3 * n)
      const Index = type === 5123 ? Uint16Array : Uint32Array
      geo.setAttribute('position', new T.BufferAttribute(v, 3))
      geo.setIndex(new T.BufferAttribute(new Index(bytes.buffer, offset + idx, count), 1))
      geo.scale(1000, 1000, 1000)
      const mat = new T.MeshStandardMaterial({
        color: new T.Color(...color),
        flatShading: true,
        metalness: 0.085,
        roughness: 0.48,
        side: T.DoubleSide,
      })
      if (
        g === 'path' ||
        g === 'twin' ||
        (current === 'cuerdas' && g === 'base' && Math.abs(xyz[1] - 2000) < 20)
      ) {
        threads.push(mat)
        mat.color.multiplyScalar(0.75)
      }
      const mesh = new T.Mesh(geo, mat)
      mesh.position.set(...xyz)
      if (['yaw', 'roll', 'air'].includes(g)) mesh.position.y -= pivot
      const parent = groups[g] || base
      parent.add(mesh)
      objects.push(mesh)
    }
    ready = true
    return { travel }
  }
  canvas.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const delta = Math.PI / 24
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') orbit(e.key === 'ArrowRight' ? delta : -delta)
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const s = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      s.phi = T.MathUtils.clamp(s.phi + (e.key === 'ArrowUp' ? -delta : delta), 0.03, Math.PI - 0.03)
      camera.position.setFromSpherical(s).add(controls.target)
      controls.update()
      render()
    } else if (e.key === '+' || e.key === '=') zoom(1.2)
    else if (e.key === '-') zoom(1 / 1.2)
    else if (e.key.toLowerCase() === 'r') frame(detail)
    else return
    e.preventDefault()
  })
  controls.addEventListener('change', render)
  host.appendChild(canvas)
  new ResizeObserver(resize).observe(host)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    render()
  }).observe(host)
  document.addEventListener('visibilitychange', render)
  resize()
  return {
    load,
    frame,
    zoom,
    orbit,
    pose,
    onDrag(fn) {
      controls.addEventListener('start', fn)
    },
  }
}
