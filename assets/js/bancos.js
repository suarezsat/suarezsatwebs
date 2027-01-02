// Las láminas permanecen disponibles incluso si falla la carga de WebGL.
const byId = (id) => document.getElementById('rig-' + id)
const list = Array.from(document.querySelectorAll('[data-rig]'))
const stage = byId('stage')
const host = byId('space')
const state = byId('state')
const still = byId('still')
const panel = byId('controls')
const nav = stage.querySelector('.rig-nav')
const frame = byId('frame')
const animate = byId('animate')
const axes = Array.from(document.querySelectorAll('[data-axis]'))
const defaults = { giro: 0, mesa: 135, borde: 145, cuerdas: 1800, xyz: 540, oblicuo: 0, vertical: 0 }
const pose = { pitch: 0, roll: 0, yaw: 0, lift: 0, cross: 0, depth: 0 }
let engine,
  pending,
  sequence = 0,
  selected = list[0],
  detail = false,
  travel = 0
let playing = false,
  animationFrame = 0,
  elapsed = 0,
  lastTime = 0,
  active = false,
  failed = false
let timeoutId
const current = () => selected.dataset.rig
const rotationAxes = ['pitch', 'roll', 'yaw']
function stop() {
  playing = false
  cancelAnimationFrame(animationFrame)
  animate.setAttribute('aria-pressed', 'false')
  animate.querySelector('span').textContent = travel === null ? 'Girar la vista' : 'Ver movimiento'
  animate.querySelector('path').setAttribute('d', 'M5 3v18l15-9Z')
}
function resetAngles() {
  Object.assign(pose, {
    pitch: travel === null ? 0 : 13,
    roll: travel === null ? 0 : -9,
    yaw: travel === null ? 0 : -18,
    lift: defaults[current()],
    cross: 0,
    depth: 0,
  })
}
function showState() {
  const blocked = travel > 0 && pose.lift < 100
  byId('limit').hidden = !blocked
  if (blocked) {
    pose.pitch = pose.roll = 0
    if (pose.lift < 6) pose.yaw = 0
  }
  for (const row of axes) {
    if (row.hidden) continue
    const name = row.dataset.axis
    const input = byId(name)
    input.disabled = blocked && (name === 'roll' || name === 'pitch' || (name === 'yaw' && pose.lift < 6))
    const value = Math.round(pose[name])
    input.value = String(value)
    const text = value + (rotationAxes.includes(name) ? '°' : ' mm')
    byId(name + '-value').textContent = text
    input.setAttribute('aria-valuetext', text)
  }
  engine.pose(pose)
}
function setFrame(close) {
  detail = close
  engine.frame(close)
  frame.textContent = close ? 'Ver banco completo' : 'Ver el dron'
}
function reset() {
  stop()
  resetAngles()
  showState()
  setFrame(current() === 'cuerdas' || travel === null)
}
function hideControls(message) {
  stop()
  state.textContent = message
  state.hidden = false
  panel.hidden = nav.hidden = frame.hidden = true
  delete stage.dataset.current
  stage.classList.remove('interactive')
  host.setAttribute('aria-busy', 'false')
}
function fallBack() {
  failed = true
  pending?.abort()
  hideControls('Vista en imágenes. Elige otro montaje para comparar los diseños.')
}
async function loadRig() {
  const ticket = ++sequence
  clearTimeout(timeoutId)
  pending?.abort()
  const controller = new AbortController()
  pending = controller
  const key = current()
  if (!engine || failed) {
    if (failed) fallBack()
    return
  }
  hideControls('Preparando el banco en 3D…')
  host.setAttribute('aria-busy', 'true')
  timeoutId = setTimeout(() => controller.abort(), 30000)
  try {
    const data = await engine.load(key, controller.signal)
    if (ticket !== sequence || failed) return
    if (!data) throw Error('Sin datos')
    travel = data.travel
    byId('axes').hidden = travel === null
    for (const row of axes) {
      const name = row.dataset.axis
      row.hidden =
        travel === null ||
        (name === 'lift' && !travel) ||
        (['cross', 'depth'].includes(name) && key !== 'xyz')
    }
    byId('lift').max = String(travel || 0)
    state.hidden = true
    reset()
    panel.hidden = nav.hidden = frame.hidden = false
    stage.dataset.current = key
    stage.classList.add('interactive')
    host.setAttribute('aria-busy', 'false')
  } catch (e) {
    if (ticket === sequence && !failed)
      hideControls('Mostramos la imagen del montaje. Vuelve a seleccionarlo para intentar cargar el 3D.')
  } finally {
    if (ticket === sequence) clearTimeout(timeoutId)
  }
}
function select(button) {
  if (selected === button && stage.classList.contains('interactive')) return
  selected = button
  stop()
  const { rig, name, explain, alt } = button.dataset
  const index = list.indexOf(button) + 1
  list.forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
  byId('code').textContent = (index > 5 ? 'B11' : 'B10') + ' · 0' + index + ' / 07'
  byId('name').textContent = name
  byId('desc').textContent = explain
  still.src = 'assets/visual/banco-' + rig + '.webp'
  still.alt = alt
  if (engine) loadRig()
}
for (const button of list) button.onclick = () => select(button)
for (const row of axes) {
  const name = row.dataset.axis
  byId(name).oninput = (e) => {
    stop()
    pose[name] = Number(e.target.value)
    showState()
  }
}
byId('plus').onclick = () => engine.zoom(1.25)
byId('minus').onclick = () => engine.zoom(0.8)
byId('reset').onclick = reset
frame.onclick = () => setFrame(!detail)
let origin
function step(now) {
  if (!playing) return
  const dt = Math.max(0, Math.min(0.1, (now - lastTime) / 1000))
  lastTime = now
  elapsed += dt
  if (travel === null) {
    engine.orbit(dt * 0.44)
  } else {
    // El ciclo ilustra cada eje. No es una medición de vuelo.
    const blend = Math.min(1, elapsed / 1.1)
    const smooth = blend * blend * (3 - 2 * blend)
    const t = elapsed
    const move = (name, target) => {
      pose[name] = origin[name] + (target - origin[name]) * smooth
    }
    move('pitch', 24 * Math.sin(t * 1.35))
    move('roll', 22 * Math.sin(t * 1.4 + 0.98))
    move('yaw', 112 * Math.sin(t * 0.58))
    if (travel) {
      const lower = 115
      move('lift', lower + (travel - lower) * (0.5 + 0.455 * Math.sin(t * 0.82)))
    }
    if (current() === 'xyz') {
      move('cross', 239 * Math.sin(t * 0.81))
      move('depth', 235 * Math.cos(t * 0.68))
    }
    showState()
  }
  animationFrame = requestAnimationFrame(step)
}
animate.onclick = () => {
  if (playing) {
    stop()
    return
  }
  playing = true
  origin = { ...pose }
  lastTime = performance.now()
  elapsed = 0
  animate.setAttribute('aria-pressed', 'true')
  animate.querySelector('span').textContent = 'Pausar'
  animate.querySelector('path').setAttribute('d', 'M5 4h5v16H5zM14 4h5v16h-5z')
  animationFrame = requestAnimationFrame(step)
}
let booting = false
async function start() {
  if (booting || failed) return
  booting = true
  try {
    const { drone, createBench } = await import('../3d/viewer.js?v=r4e')
    const parts = await drone
    if (!parts) {
      fallBack()
      return
    }
    engine = createBench(host, parts, fallBack)
    engine.onDrag(() => {
      if (travel === null) stop()
    })
    await loadRig()
  } catch {
    fallBack()
  }
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(
    ([entry]) => {
      active = entry.isIntersecting
      if (!active) {
        stop()
        return
      }
      if (!engine) start()
      else if (!stage.classList.contains('interactive') && host.getAttribute('aria-busy') !== 'true')
        loadRig()
    },
    { rootMargin: '140px 0px' },
  ).observe(stage)
} else {
  active = true
  start()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
})
