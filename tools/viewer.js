import * as T from 'three'
import { makeParachute, suspend } from './paracaidas.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { gunzipSync } from 'fflate'
const $ = (id) => document.getElementById(id)
const group = (name) => Array.from(document.querySelectorAll('[data-' + name + ']'))
const select = (buttons, name, value) =>
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[name] === value)))
const root = $('viewer'),
  host = $('canvas-host')
const stills = group('still')
stills.forEach(
  (b) =>
    (b.onclick = () => {
      const poster = host.querySelector('img')
      poster.src = b.dataset.poster || 'assets/visual/' + b.dataset.still + '.webp'
      poster.alt = 'SuarezSat · ' + b.textContent
      select(stills, 'still', b.dataset.still)
    }),
)
function fallback() {
  root.classList.remove('ready', 'descending')
  root.classList.add('failed')
  host.querySelector('canvas')?.remove()
  host.setAttribute('aria-busy', 'false')
  $('busy').textContent = 'Vista en imágenes'
  document.querySelector('.hint').textContent =
    'El visor 3D necesita WebGL 2 y conexión para cargar las piezas. Puedes volver a intentarlo recargando esta página.'
  const still = ['#liberador', '#electronica'].includes(location.hash) ? 'despiece' : location.hash.slice(1)
  ;(stills.find((b) => b.dataset.still === still) || stills[0]).click()
}
async function start() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  if (!context) {
    fallback()
    return
  }
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    'Modelo 3D interactivo de SuarezSat. Flechas para girar, más y menos para el zoom y R para restablecer.',
  )
  const response = await fetch('assets/3d/r4.bin', { signal: AbortSignal.timeout?.(45000) })
  if (!response.ok) throw Error('Modelo no disponible')
  const bytes = gunzipSync(new Uint8Array(await response.arrayBuffer()))
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const end = 4 + data.getUint32(0, true)
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(4, end)))
  const offset = bytes.byteOffset + end
  const V = (...v) => new T.Vector3(...v)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2200)
  const craft = new T.Group()
  scene.add(craft)
  const controls = new OrbitControls(camera, canvas)
  controls.minZoom = 0.42
  controls.maxZoom = 9
  controls.rotateSpeed = 0.82
  controls.zoomSpeed = 0.84
  controls.screenSpacePanning = true
  controls.autoRotateSpeed = 1.65
  const frameGroups = new Set([
    'case',
    'frame',
    'top',
    'arms',
    'hinges',
    'support',
    'comb',
    'apoyo',
    'skin',
    'protect',
    'guiado',
    'liberador',
    'referencia',
    'hardware',
    'camFix',
    'originalFix',
    'railFix',
  ])
  const armOrder = ['P17', 'P19', 'P6', 'P18']
  const wheel = ['L06-Rueda-15', 'Husillo', 'Tuerca-motriz', 'Contratuerca']
  const slider = ['P22', 'P22_I', 'P22_D', 'Guia22_I', 'Guia22_D']
  const drive = ['L05-Pinon-10', 'Eje']
  const parts = [],
    propellers = []
  let motorAngle = 0,
    rotating = false,
    showPropellers = true
  const rotorPivot = (i) => V((i % 2 ? 1 : -1) * 54.59346, 0, (i < 2 ? -1 : 1) * 49.87866)
  const startAngles = [23, 24, 45, 36].map((deg) => (deg * Math.PI) / 180)
  const carbon = new T.MeshStandardMaterial({ color: 0x17253b, metalness: 0.5, roughness: 0.36 })
  const steel = new T.MeshStandardMaterial({ color: 0xc2d7e6, metalness: 0.78, roughness: 0.24 })
  const orange = new T.MeshStandardMaterial({ color: 0xf78229, metalness: 0.6, roughness: 0.3 })
  function detailMotor(parent, axis) {
    // Decorative bands on the cylindrical motor envelopes, not manufacturing dimensions.
    for (const [r, y, h, material] of [
      [7.56, 16.3, 1.1, carbon],
      [7.56, 18.1, 0.4, steel],
      [7.55, 24.4, 0.75, carbon],
      [3.1, 31.02, 0.27, carbon],
      [1.6, 31.32, 0.42, steel],
    ]) {
      const ring = new T.Mesh(new T.CylinderGeometry(r, r, h, 40), material)
      ring.position.copy(axis)
      ring.position.y = y
      parent.add(ring)
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        mark = new T.Mesh(new T.BoxGeometry(2.2, 0.09, 0.8), orange)
      mark.rotation.y = a + 0.21
      mark.position.copy(axis).add(V(6.02 * Math.cos(a), 25.91, -6.02 * Math.sin(a)))
      parent.add(mark)
    }
  }
  // The model contains the R4 dry assembly and its display option, stored in metres.
  for (const [name, g, color, [pos, count], [idx, total, type], anchor] of meta) {
    const geo = new T.BufferGeometry()
    const vertices = new Float32Array(bytes.buffer, offset + pos, count * 3)
    const Index = type === 5123 ? Uint16Array : Uint32Array
    geo.setAttribute('position', new T.BufferAttribute(vertices, 3))
    geo.setIndex(new T.BufferAttribute(new Index(bytes.buffer, offset + idx, total), 1))
    geo.scale(1000, 1000, 1000)
    geo.translate(0, 0, -57.5)
    geo.computeBoundingBox()
    const center = geo.boundingBox.getCenter(V())
    const metal =
      /Fix|hardware|referencia|hinges|ref-bell/.test(g) || /M2|HDMI|USB|Husillo|Rueda|Pinon/.test(name)
    let mat = new T.MeshStandardMaterial({
      color: new T.Color(...color),
      flatShading: true,
      metalness: metal ? 0.67 : 0.13,
      roughness: metal ? 0.27 : 0.39,
      side: T.DoubleSide,
    })
    const reference = g.startsWith('ref-')
    const arm = armOrder.indexOf(anchor || name.replace('Campana', ''))
    if (g === 'ref-prop') {
      const hub = rotorPivot(arm)
      geo.translate(-hub.x, 0, -hub.z)
      mat.dispose()
      mat = new T.MeshPhysicalMaterial({
        color: 0xc40513,
        metalness: 0.015,
        roughness: 0.205,
        clearcoat: 0.32,
        clearcoatRoughness: 0.14,
        ior: 1.48,
        transparent: true,
        opacity: 0.51,
        side: T.DoubleSide,
        depthWrite: false,
      })
      mat.forceSinglePass = true
      geo.computeVertexNormals()
      mat.flatShading = false
    }
    const mesh = new T.Mesh(geo, mat)
    // Exclude the translucent blades from the depth pass. Their rotation can
    // then be animated without recomputing a shadow map every frame.
    mesh.castShadow = g !== 'ref-prop'
    mesh.receiveShadow = true
    if (g === 'ref-bell') detailMotor(mesh, rotorPivot(arm))
    if (g === 'ref-prop') propellers.push({ mesh, arm, sign: name.startsWith('CW_') ? -1 : 1 })
    mesh.name = name
    craft.add(mesh)
    const antenna = /^(GPS_patch|GPS_placa_ant|GPS_prev|Soporte_antena|Brida_GPS_)/.test(name)
    const structure = frameGroups.has(g) || reference || antenna
    const gps = antenna || /^(GPS|Coax_GPS|JGPS_|Fin_GPS)/.test(name)
    const imu = /^FC_/.test(name)
    const release = g === 'liberador' || g === 'guiado' || slider.includes(name) || name === 'A_N20'
    const wire = name === 'Coax_GPS' || /Wire|phases|extension|terminacion|flex|ref-ext/.test(g)
    const spread = V()
    if (antenna) spread.z = 40
    else if (arm >= 0) {
      spread.x = (arm % 2 ? 1 : -1) * 36
      if (g === 'ref-prop') spread.y = 18
    } else if (g === 'top' || g === 'skin' || name.startsWith('GPS_')) spread.y = 46
    else if (g === 'case' || g === 'pmw' || g === 'camFix' || g === 'apoyo' || /^(Laser|Cam)_/.test(name))
      spread.y = -58
    else if (g === 'battery' || g === 'cap' || name.startsWith('Union3S')) spread.y = -27
    else if (g === 'liberador' || name === 'A_N20') spread.z = 37
    else if (g === 'boards' || g === 'railFix') spread.x = Math.sign(center.x || 1) * 26
    else if (g === 'hinges' || g === 'originalFix') spread.x = Math.sign(center.x || 1) * 13
    parts.push({ name, g, mesh, arm, structure, release, wire, spread, reference, gps, imu })
  }
  // Soft studio reflections help the motors and connectors read at small sizes.
  if (renderer.capabilities.maxTextureSize >= 2048) {
    const room = new RoomEnvironment()
    const env = new T.PMREMGenerator(renderer)
    scene.environment = env.fromScene(room, 0.05).texture
    scene.environmentIntensity = 0.39
    env.dispose()
    room.dispose()
  }
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.96
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  scene.add(new T.HemisphereLight(0xfffaff, 0xb7d2f3, 0.39))
  function light(color, power, x, y, z) {
    const sun = new T.DirectionalLight(color, power)
    sun.position.set(x, y, z)
    scene.add(sun)
    return sun
  }
  const key = light(0xfff5e6, 3.55, 248, 372, 186)
  key.castShadow = true
  const shadow = key.shadow
  const res = Math.min(
    renderer.capabilities.maxTextureSize,
    matchMedia('(pointer:coarse)').matches ? 1024 : 2048,
  )
  shadow.mapSize.set(res, res)
  Object.assign(shadow.camera, { left: -153, right: 153, top: 153, bottom: -153, near: 270, far: 700 })
  shadow.camera.updateProjectionMatrix()
  shadow.bias = -0.00012
  shadow.normalBias = 0.2
  shadow.radius = 2
  shadow.intensity = 0.87
  light(0xb7dfff, 1.04, -5, 1, 2)
  light(0xffe6c1, 2.65, 0, 2, -5)
  const assemblies = group('assembly')
  const spots = group('spot')
  const details = {
    full: { center: 165, width: 365, height: 526, aim: [146, 170, 489] },
    canopy: { center: 303, width: 335, height: 330, aim: [167, 238, 473] },
    anchor: { center: 65, width: 137, height: 125, aim: [252, 325, 415] },
    capsule: { center: 7, width: 176, height: 184, aim: [401, 148, 290] },
  }
  let chute, snapshot
  let tilt = 0
  let suspended = false,
    spot = 'full'
  const angles = group('angle'),
    modes = group('part')
  // Ray picking uses the same visible triangles as the scene. The selected part
  // stays highlighted while rotating and can be cleared with a second click.
  const picker = new T.Raycaster(),
    pointer = new T.Vector2()
  let origin,
    selected = null
  function clearSelection() {
    if (selected) selected.material.emissive.setHex(0)
    selected = null
    $('selection').hidden = true
  }
  function highlight(hit, label = true) {
    selected = hit
    hit.material.emissive.setHex(0x986500)
    $('selection').hidden = !label
    if (label) $('selection').textContent = identify(hit)
  }
  function identify(o) {
    const n = o.name
    if (/^C?CW_/.test(n)) return 'Hélice de 3″ · ' + n.split('_')[1]
    if (n.startsWith('Suplemento_')) return 'Alza de exposición · ' + n.split('_')[1]
    if (n.startsWith('Campana')) return 'Motor EX1204 · ' + n.slice(7)
    for (const [re, label] of [
      [/^Campana/, 'Motor · campana'],
      [/^P(17|19|18|6)$/, 'Brazo plegable'],
      [/^P9_/, 'Cubierta superior'],
      [/^P20_/, 'Cuerpo central'],
      [/^BC_/, 'Cuna inferior'],
      [/^GPS_patch/, 'Antena GPS · cara cerámica'],
      [/^GPS_placa_ant/, 'Placa de la antena GPS'],
      [/^GPS_prev/, 'Amplificador de la antena GPS'],
      [/^Soporte_antena/, 'Soporte vertical de la antena'],
      [/^Brida_GPS/, 'Brida de la antena'],
      [/^Coax_GPS/, 'Cable coaxial del GPS'],
      [/^FC_IMU/, 'Giroscopio y acelerómetro'],
      [/^GPS/, 'Receptor GPS'],
      [/^P26A/, 'Celda de alimentación'],
      [/^P22/, 'Carro de liberación'],
      [/^G22|^Guia/, 'Guía del carro'],
      [/^ESC/, 'Control de motores'],
      [/^Cam_/, 'Cámara'],
      [/^Laser_|^VL53/, 'Sensor de distancia VL53'],
      [/^Pi_/, 'Raspberry Pi Zero 2 W'],
      [/^FC_/, 'Controladora de vuelo'],
      [/^E28_/, 'Radio LoRa E28'],
      [/^Fase_|^Frente|^Fondo/, 'Cableado de motores'],
      [/^L03/, 'Perno de liberación'],
      [/^L05/, 'Piñón'],
      [/^L06/, 'Rueda dentada'],
      [/^N20/, 'Motor del liberador'],
      [/^PMW/, 'Sensor de flujo óptico'],
    ])
      if (re.test(n)) return label + ' · ' + n.split('_')[0]
    return n.replaceAll('_', ' ')
  }
  canvas.addEventListener('pointerdown', (e) => {
    origin = e.isPrimary ? [e.clientX, e.clientY] : null
  })
  // Un toque identifica la pieza sin perder el ángulo activo. Un arrastre cambia la vista.
  canvas.addEventListener('pointermove', (e) => {
    if (origin && Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) > 5) {
      origin = null
      select(angles, 'angle', '')
    }
  })
  canvas.addEventListener('pointercancel', () => {
    origin = null
  })
  canvas.addEventListener('pointerup', (e) => {
    const startPoint = origin
    origin = null
    if (!startPoint || Math.hypot(e.clientX - startPoint[0], e.clientY - startPoint[1]) > 5 || playing) return
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      (2 * (e.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    )
    picker.setFromCamera(pointer, camera)
    const visible = parts.filter((p) => p.mesh.visible).map((p) => p.mesh)
    if (suspended) visible.push(...chute.children)
    const hit = picker.intersectObjects(visible, false)[0]?.object
    const prior = selected
    clearSelection()
    if (hit && hit !== prior) highlight(hit)
    invalidate()
  })
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      clearSelection()
      invalidate()
    }
  })
  const opening = $('opening'),
    separate = $('separate'),
    run = $('run')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const views = { iso: [290, 183, 250], top: [0, 1, -0.0001], side: [-1, 0, 0], under: [0, -1, -0.0001] }
  const messages = {
    gps: 'La antena vertical de 29 × 29 mm se conecta por un cable coaxial al receptor GPS. El soporte queda en un extremo del dron.',
    imu: 'La unidad de medida inercial (IMU) integra el giroscopio y el acelerómetro. El chip resaltado mide cómo gira y acelera el dron.',
    all: 'Arrastra para girar. Usa la rueda o pellizca para acercarte. Arrastra con dos dedos para mover la vista.',
    frame:
      'El cuerpo sostiene cuatro brazos plegables. Prueba el deslizador para seguir el giro de cada pareja.',
    boards:
      'La cámara y los sensores miran al suelo. La Raspberry Pi procesa datos y la controladora coordina el vuelo.',
    release:
      'El motor N20 retira el perno y el carro P22 recorre unos 4 mm. Mueve la barra para ver el mecanismo sin las cubiertas.',
  }
  // El detalle reutiliza el primer tramo de la secuencia completa a menor velocidad.
  // Tiene su propia posición de lectura para conservar la apertura del dron al volver.
  let releaseProgress = 0
  const playhead = () => (mode === 'release' ? releaseProgress : progress)
  let mode = 'all',
    progress = location.hash === '#plegado' ? 0 : 1,
    explode = location.hash === '#despiece' ? 0.74 : 0
  let playing = false,
    active = true,
    raf = 0,
    previous = 0,
    lastPlayTime = null,
    transition = null,
    width = 1,
    height = 1
  const ease = (t) => t * t * (3 - 2 * t)
  const clamp = (t) => Math.max(0, Math.min(1, t))
  const ramp = (a, b, t) => ease(clamp((t - a) / (b - a)))
  const yAxis = V(0, 1, 0)
  function pivot(o, x, z, angle) {
    const ref = V(x, 0, z - 57.5)
    o.rotation.y = angle
    o.position.copy(ref).sub(ref.clone().applyAxisAngle(yAxis, angle))
  }
  function detailSize(name) {
    return Math.max((details[name].width * height) / width, details[name].height)
  }
  function projection() {
    const span =
      (mode === 'imu'
        ? 54
        : mode === 'gps'
          ? 166
          : mode === 'release'
            ? 101
            : mode === 'boards'
              ? 170
              : showPropellers
                ? 233
                : 207) +
      explode * (mode === 'release' ? 82 : 98)
    const aspect = width / height
    const size = suspended
      ? detailSize('full')
      : Math.max(
          span / aspect,
          span * (mode === 'release' ? 0.98 : showPropellers && mode !== 'boards' ? 0.9 : 0.83),
        )
    camera.left = (-size * aspect) / 2
    camera.right = -camera.left
    camera.top = size / 2
    camera.bottom = -size / 2
    camera.updateProjectionMatrix()
  }
  function geometry() {
    renderer.shadowMap.needsUpdate = true
    if (!suspended) craft.rotation.x = (-ease(tilt) * Math.PI) / 2
    // The supplied assembly represents the final (released) position.
    const closeUp = mode === 'release'
    const stroke = closeUp ? releaseProgress * 0.28 : progress
    const d = 2.31 * ramp(0.005, 0.19, stroke),
      z = 4 * ramp(0.15, 0.28, stroke)
    const rear = ramp(0.28, 0.65, progress),
      nose = ramp(0.63, 1, progress)
    const flight = showPropellers && progress === 1
    for (const { name, g, mesh: o, arm, structure, release, wire, spread, reference, gps, imu } of parts) {
      o.visible =
        mode === 'all' ||
        (mode === 'frame' && structure) ||
        (mode === 'boards' && (!structure || gps)) ||
        (mode === 'gps' && gps) ||
        (mode === 'imu' && imu) ||
        (mode === 'release' && release)
      if (mode === 'release' && ['L01-Cuna', 'L02-Tapa', 'A_N20'].includes(name)) o.visible = false
      if ((wire && explode > 0) || (g === 'extension' && progress < 1)) o.visible = false
      if (reference && !flight) o.visible = false
      if (flight && (g === 'extension' || g === 'referencia')) o.visible = false
      if (!o.visible) continue
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      if (reference) {
        if (g === 'ref-prop') o.position.copy(rotorPivot(arm))
      } else if (arm >= 0) {
        const s = arm % 2 ? 1 : -1,
          axis = arm < 2 ? 1 : -1
        pivot(
          o,
          s * 22.8333946,
          57.5 - axis * 50.762055,
          -s * axis * Math.PI * 0.5 * (1 - (arm < 2 ? nose : rear)),
        )
      } else if (slider.includes(name)) o.position.z = 4 - z
      else if (wheel.includes(name)) {
        pivot(o, -1.5127698, 106.7613175, (-2 * Math.PI * (d - 2.31)) / 0.4)
        o.position.y = 2.31 - d
      } else if (drive.includes(name)) pivot(o, 9.0994978653, 106.2413175, (3 * Math.PI * (d - 2.31)) / 0.4)
      else if (name === 'L03-Perno') o.position.y = 2.09 - Math.max(0, d - 0.22)
      o.position.addScaledVector(spread, explode)
    }
    orientBlades()
    $('props').setAttribute('aria-pressed', String(flight && (mode === 'all' || mode === 'frame')))
    $('props').querySelector('span').textContent =
      flight && (mode === 'all' || mode === 'frame') ? 'Quitar hélices' : 'Ver hélices'
    opening.value = playing ? Math.floor(playhead() * 100) : Math.round(playhead() * 100)
    $('opening-value').textContent = closeUp
      ? stroke < 0.15
        ? 'Perno'
        : 'Carro P22'
      : progress === 0
        ? '0°'
        : progress < 0.15
          ? 'Perno'
          : progress < 0.28
            ? 'Carro P22'
            : progress < 0.65
              ? 'A · ' + Math.round(90 * rear) + '°'
              : progress < 1
                ? 'C · ' + Math.round(90 * nose) + '°'
                : '90°'
    const phase = closeUp
      ? releaseProgress === 0
        ? 'Perno en posición'
        : releaseProgress === 1
          ? 'Carro liberado'
          : stroke < 0.15
            ? '01 · Se retira el perno'
            : '02 · Se desplaza el carro'
      : tilt > 0
        ? 'Giro · ' + Math.round((1 - ease(tilt)) * 90) + '° de 90°'
        : progress === 0
          ? 'Brazos plegados'
          : progress < 0.15
            ? '01 · Se retira el perno'
            : progress < 0.28
              ? '02 · Se desplaza el carro'
              : progress < 0.65
                ? '03 · Primer par de brazos'
                : progress < 1
                  ? '04 · Segundo par de brazos'
                  : 'Brazos desplegados'
    $('phase').hidden = !playing && tilt === 0 && (playhead() === 0 || playhead() === 1)
    $('phase').textContent = phase
    opening.setAttribute('aria-valuetext', phase)
    separate.value = Math.round(explode * 100)
    $('separate-value').textContent = separate.value + ' %'
    projection()
    invalidate()
  }
  function invalidate() {
    if (!raf && active && !document.hidden) raf = requestAnimationFrame(loop)
  }
  function orientBlades() {
    for (const { mesh, arm, sign } of propellers) mesh.rotation.y = startAngles[arm] + sign * motorAngle
  }
  function motors(turn) {
    rotating = turn
    const button = $('motors')
    button.setAttribute('aria-pressed', String(turn))
    button.querySelector('span').textContent = turn ? 'Parar hélices' : 'Girar hélices'
    invalidate()
  }
  function loop(now) {
    raf = 0
    if (!active || document.hidden) return
    const dt = Math.min(0.07, (now - previous) / 1000) || 0
    previous = now
    if (playing) {
      // El despliegue tiene una duración fija incluso con pocos fotogramas por segundo.
      // El reloj solo corre si el visor está a la vista y se está reproduciendo.
      const current = performance.now()
      const elapsed = lastPlayTime === null ? 0 : (current - lastPlayTime) / 1000
      lastPlayTime = current
      const turnLeft = tilt * 1.65
      tilt = Math.max(0, (turnLeft - elapsed) / 1.65)
      if (mode === 'release') releaseProgress = Math.min(1, releaseProgress + elapsed / 3.6)
      else progress = Math.min(1, progress + Math.max(0, elapsed - turnLeft) / 5.6)
      geometry()
      if (playhead() >= 1) {
        play(false)
        $('phase').hidden = true
      }
    }
    if (transition) {
      const t = clamp((now - transition.time) / 650)
      const q = new T.Quaternion().slerpQuaternions(new T.Quaternion(), transition.q, ease(t))
      controls.target.lerpVectors(transition.from, transition.to, ease(t))
      camera.position.copy(transition.dir).applyQuaternion(q).multiplyScalar(430).add(controls.target)
      camera.zoom = T.MathUtils.lerp(transition.zoom, transition.endZoom, ease(t))
      camera.updateProjectionMatrix()
      if (t >= 1) transition = null
    }
    if (rotating) {
      motorAngle = (motorAngle + dt * 5.2) % (2 * Math.PI)
      orientBlades()
    }
    if (controls.autoRotate || transition || rotating) invalidate()
    controls.update(dt)
    renderer.render(scene, camera)
  }
  function view(id, instant = false) {
    const to = suspended
      ? V(0, details[spot].center, 0)
      : mode === 'imu'
        ? V(-4, 11, 20)
        : mode === 'gps'
          ? V(0, 11, 6 + explode * 20)
          : mode === 'release'
            ? V(0, 0, 28)
            : V()
    const focus = { release: [0.6, -0.7, 1], gps: [0.93, 0.48, 0.88], imu: [-1, 0.16, 0.3] }
    const endZoom = suspended ? detailSize('full') / detailSize(spot) : 1
    const direction = suspended ? details[spot].aim : focus[mode]
    const aim = V(...((id === 'iso' && direction) || views[id])).normalize()
    const dir = camera.position.clone().sub(controls.target).normalize()
    if (instant || reduced.matches) {
      transition = null
      controls.target.copy(to)
      camera.position.copy(aim).multiplyScalar(430).add(to)
      camera.zoom = endZoom
      camera.updateProjectionMatrix()
      controls.update()
    } else
      transition = {
        time: performance.now(),
        dir,
        from: controls.target.clone(),
        to,
        zoom: camera.zoom,
        endZoom,
        q: new T.Quaternion().setFromUnitVectors(dir, aim),
      }
    select(angles, 'angle', id)
    invalidate()
  }
  function play(enabled) {
    if (enabled) {
      clearSelection()
      motors(false)
    }
    playing = enabled
    lastPlayTime = playing && active && !document.hidden ? performance.now() : null
    run.classList.toggle('playing', enabled)
    run.querySelector('span').textContent = enabled
      ? 'Pausar'
      : playhead() >= 1 || (!playhead() && !tilt)
        ? mode === 'release'
          ? 'Ver liberación'
          : 'Ver despliegue'
        : 'Continuar'
    invalidate()
  }
  function spin(enabled) {
    controls.autoRotate = enabled
    for (const name of ['spin', 'rotate-model']) $(name).setAttribute('aria-pressed', enabled)
    $('rotate-model').querySelector('span').textContent = enabled ? 'Detener giro' : 'Girar 360°'
    if (enabled) {
      transition = null
      select(angles, 'angle', '')
    }
    invalidate()
  }
  function partLabels() {
    const closeUp = mode === 'release'
    select(modes, 'part', mode)
    $('part-info').textContent = messages[mode]
    opening.labels[0].textContent = closeUp ? 'Liberación' : 'Apertura de brazos'
    const limits = opening.nextElementSibling
    limits.firstElementChild.textContent = closeUp ? 'Bloqueado' : 'Plegado'
    limits.lastElementChild.textContent = closeUp ? 'Libre' : 'Abierto'
  }
  const partHashes = new Map([
    ['gps', '#gps'],
    ['imu', '#imu'],
    ['release', '#liberador'],
    ['boards', '#electronica'],
  ])
  function modeChange(value) {
    const currentPart = [...partHashes.values()].includes(location.hash)
    if (partHashes.has(value) || currentPart) {
      const hash = partHashes.get(value) || '#viewer'
      if (hash !== location.hash) history.replaceState(history.state, '', hash)
    }
    tilt = 0
    clearSelection()
    motors(false)
    mode = value
    if (mode === 'release') {
      releaseProgress = 0
      explode = 0
    }
    if (mode === 'gps' || mode === 'imu') {
      progress = 1
      explode = 0
      if (mode === 'imu') {
        const imu = parts.find((p) => p.name === 'FC_IMU')?.mesh
        if (imu) highlight(imu, false)
      }
    }
    partLabels()
    spin(false)
    play(false)
    geometry()
    view('iso')
  }
  function inspect(name, instant = false) {
    clearSelection()
    spin(false)
    spot = name
    select(spots, 'spot', name)
    view('iso', instant)
  }
  function assembly(descend, initial = false) {
    if (suspended === descend) return
    // Volver a Dron recupera el punto de vista y la pieza que se estaba examinando.
    if (descend) {
      snapshot = {
        mode,
        progress,
        explode,
        showPropellers,
        tilt,
        selected,
        label: !$('selection').hidden,
        position: camera.position.clone(),
        target: controls.target.clone(),
        zoom: camera.zoom,
        angle: angles.find((b) => b.getAttribute('aria-pressed') === 'true')?.dataset.angle,
        hash: ['#plegado', '#despiece', '#gps', '#imu', '#liberador', '#electronica'].includes(location.hash)
          ? location.hash
          : '',
      }
    }
    clearSelection()
    spin(false)
    motors(false)
    play(false)
    tilt = 0
    suspended = descend
    root.classList.toggle('descending', descend)
    $('drone-controls').hidden = descend
    $('chute-controls').hidden = !descend
    select(assemblies, 'assembly', descend ? 'chute' : 'drone')
    if (descend) {
      if (!chute) {
        chute = makeParachute()
        scene.add(chute)
      }
      chute.visible = true
      suspend(craft)
      controls.maxZoom = 18
      progress = 0
      explode = 0
      showPropellers = false
      mode = 'all'
      geometry()
      inspect('full', true)
    } else {
      chute.visible = false
      craft.position.set(0, 0, 0)
      craft.rotation.set(0, 0, 0, 'XYZ')
      controls.maxZoom = 9
      ;({ progress, explode, showPropellers, tilt, mode } = snapshot)
      partLabels()
      play(false)
      transition = null
      camera.position.copy(snapshot.position)
      controls.target.copy(snapshot.target)
      camera.zoom = snapshot.zoom
      controls.update()
      select(angles, 'angle', snapshot.angle)
      geometry()
      if (snapshot.selected?.visible) highlight(snapshot.selected, snapshot.label)
    }
    const label = descend ? 'R4 en vertical bajo su paracaídas' : 'Dron R4'
    canvas.setAttribute(
      'aria-label',
      label + '. Flechas para girar, más y menos para el zoom y R para restablecer.',
    )
    if (!initial)
      history.replaceState(
        history.state,
        '',
        location.pathname + location.search + (descend ? '#paracaidas' : snapshot.hash),
      )
  }
  function reset() {
    if (suspended) return inspect('full')
    explode = 0
    progress = 1
    motorAngle = 0
    showPropellers = true
    modeChange('all')
  }
  function zoom(factor) {
    transition = null
    camera.zoom = T.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom)
    camera.updateProjectionMatrix()
    invalidate()
  }
  controls.addEventListener('change', invalidate)
  controls.addEventListener('start', () => {
    if (transition) select(angles, 'angle', '')
    transition = null
    spin(false)
  })
  for (const b of angles)
    b.onclick = () => {
      spin(false)
      view(b.dataset.angle)
    }
  for (const b of modes) b.onclick = () => modeChange(b.dataset.part)
  for (const b of assemblies) b.onclick = () => assembly(b.dataset.assembly === 'chute')
  for (const b of spots) b.onclick = () => inspect(spot === b.dataset.spot ? 'full' : b.dataset.spot)
  $('open-from-chute').onclick = () => {
    snapshot.hash = ''
    assembly(false)
    reset()
    view('iso', true)
    // Cambio de orientación ilustrativo, independiente del ensayo del mecanismo.
    tilt = 1
    run.focus({ preventScroll: true })
    run.click()
  }
  $('zoom-in').onclick = () => zoom(1.25)
  $('zoom-out').onclick = () => zoom(0.8)
  $('home').onclick = reset
  $('spin').onclick = $('rotate-model').onclick = () => spin(!controls.autoRotate)
  $('props').onclick = () => {
    tilt = 0
    const visible = $('props').getAttribute('aria-pressed') === 'true'
    showPropellers = !visible
    if (!visible) {
      progress = 1
      explode = 0
    }
    motors(false)
    play(false)
    clearSelection()
    if (!['all', 'frame'].includes(mode)) modeChange('all')
    geometry()
  }
  $('motors').onclick = () => {
    tilt = 0
    if (rotating) {
      motors(false)
      return
    }
    play(false)
    clearSelection()
    showPropellers = true
    progress = 1
    explode = 0
    if (!['all', 'frame'].includes(mode)) modeChange('all')
    geometry()
    motors(true)
  }
  run.onclick = () => {
    if (playing) {
      play(false)
      return
    }
    if (mode === 'release') {
      if (releaseProgress >= 1) releaseProgress = 0
    } else {
      if (!['all', 'frame'].includes(mode)) modeChange('all')
      if (progress >= 1) progress = 0
    }
    explode = 0
    play(true)
    geometry()
  }
  opening.oninput = () => {
    tilt = 0
    clearSelection()
    motors(false)
    const value = Number(opening.value)
    if (['gps', 'imu', 'boards'].includes(mode)) modeChange('all')
    if (mode === 'release') releaseProgress = value / 100
    else progress = value / 100
    explode = 0
    play(false)
    geometry()
  }
  separate.oninput = () => {
    tilt = 0
    clearSelection()
    motors(false)
    const wanted = Number(separate.value) / 100
    if (mode === 'gps' || mode === 'imu') modeChange('all')
    explode = wanted
    if (mode !== 'release') progress = 1
    play(false)
    geometry()
  }
  canvas.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase()
    if (!['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'r', '+', '=', '-'].includes(key)) return
    e.preventDefault()
    if (key === 'r') return reset()
    if (['+', '=', '-'].includes(key)) return zoom(key === '-' ? 0.8 : 1.25)
    spin(false)
    transition = null
    select(angles, 'angle', '')
    const sphere = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    sphere.theta += key === 'arrowright' ? 0.18 : key === 'arrowleft' ? -0.18 : 0
    sphere.phi += key === 'arrowdown' ? 0.18 : key === 'arrowup' ? -0.18 : 0
    sphere.phi = T.MathUtils.clamp(sphere.phi, 0.001, Math.PI - 0.001)
    camera.position.setFromSpherical(sphere).add(controls.target)
    controls.update()
    invalidate()
  })
  function fullLabel() {
    const on = !!document.fullscreenElement || root.classList.contains('big')
    $('expand').setAttribute('aria-pressed', String(on))
    $('expand').title = on ? 'Salir de pantalla completa' : 'Pantalla completa'
    $('expand').setAttribute('aria-label', $('expand').title)
  }
  $('expand').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (root.classList.contains('big')) root.classList.remove('big')
    else
      try {
        await root.requestFullscreen()
      } catch {
        root.classList.add('big')
      }
    fullLabel()
  }
  document.addEventListener('fullscreenchange', fullLabel)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      root.classList.remove('big')
      fullLabel()
    }
  })
  function resize() {
    width = Math.max(1, host.clientWidth)
    height = Math.max(1, host.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, 1900 / Math.max(width, height)))
    renderer.setSize(width, height, false)
    projection()
    invalidate()
  }
  host.appendChild(canvas)
  new ResizeObserver(resize).observe(host)
  function visibility() {
    lastPlayTime = playing && active && !document.hidden ? performance.now() : null
    if (!active || document.hidden) {
      cancelAnimationFrame(raf)
      raf = 0
    } else invalidate()
  }
  new IntersectionObserver((entries) => {
    active = entries[entries.length - 1].isIntersecting
    visibility()
  }).observe(host)
  document.addEventListener('visibilitychange', visibility)
  canvas.addEventListener('webglcontextlost', () => {
    active = false
    fallback()
  })
  resize()
  spin(false)
  play(false)
  geometry()
  view('iso', true)
  function openSection() {
    const part = [...partHashes].find(([, hash]) => hash === location.hash)?.[0]
    if (location.hash === '#paracaidas') assembly(true, true)
    if (location.hash === '#viewer' && suspended) assembly(false, true)
    if (part) {
      if (suspended) assembly(false, true)
      modeChange(part)
      view('iso', true)
    }
  }
  openSection()
  window.addEventListener('hashchange', openSection)
  renderer.render(scene, camera)
  host.setAttribute('aria-busy', 'false')
  root.classList.add('ready')
  return parts
}
export { createBench } from './bancos.js'
export const drone = start().catch((error) => {
  console.warn('Visor 3D', error.message)
  fallback()
})
