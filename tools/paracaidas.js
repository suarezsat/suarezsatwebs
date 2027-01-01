import * as T from 'three'

// Recreación de los cinco paneles de 15 x 15 cm del paracaídas en cruz.
// Misma forma, caída del tejido y punto de unión que en la lámina de Misión.
// Las cotas del cordaje solo definen la ilustración.
const { sin, cos, PI, abs } = Math
const up = new T.Vector3(0, 1, 0)
const vec = (...args) => new T.Vector3(...args)
const world = (x, y, z) => vec(x, 208 + z, -y)

export function suspend(craft) {
  // El eje longitudinal de la R4 es +Z. Con el liberador arriba, pasa a ser +Y.
  const heading = Math.atan2(146, 489) + Math.atan2(1.5, 11.4)
  craft.rotation.set(-PI / 2, heading, 0, 'YXZ')
  craft.position.set(1.5, 11.4, 0).applyQuaternion(craft.quaternion)
}

function crown(a, b) {
  const u = 2 * a - 1,
    v = 2 * b - 1
  const z =
    178 -
    17 * (u * u + v * v) +
    2 * u * u * v * v +
    0.32 * cos(u * 21) * sin(v * 16) * sin(PI * a) * sin(PI * b)
  return world(u * (72 - 8 * v * v), v * (72 - 8 * u * u), z)
}

function wing(u, t, i, extra = 0) {
  const k = t * 1.6 + 0.43,
    w = abs(u)
  const x = (72 - 8 * (1 - t) ** 2 + 1.9 * sin(PI * t)) * u
  const bend = 0.24 * sin(13 * u + 5 * t + i) + 0.34 * sin(u * 24 - t * 4.8 + i * 7)
  const folds =
    1.32 * sin(37 * u - 7 * t + 2 * sin(12 * u)) * t * t + 0.58 * sin(83 * u + sin(25 * u) + 4 * t) * t
  const ripples =
    0.41 * sin(77 * t + u * 5 + i) * w ** 6 + 0.23 * sin(t * 92 + u * 5 + 4 * sin(8 * u)) * t ** 8
  const rise = (bend + folds + ripples) * Math.min(1, t * 8) * (0.39 + 0.61 * abs(2 * t - 1)) + extra
  const z =
    161 -
    15 * u * u +
    (cos(k) - cos(0.43)) * 93.75 +
    9 * t ** 4 * (1 - u * u) -
    11 * t * t * w ** 4 +
    rise * cos(k)
  const r =
    72 -
    8 * u * u +
    (sin(k) - sin(0.43)) * 93.75 +
    rise * sin(k) +
    8 * (1 - u * u) * sin(t * PI * 0.8) -
    5 * u ** 4 * t
  return world(x, -r, z).applyAxisAngle(up, (i * PI) / 2)
}

// Un solo objeto por material, también para todo el cordaje.
function batch(group, name, color, roughness = 0.76, metalness = 0) {
  const vertices = [],
    indices = []
  const material = new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
  const geometry = new T.BufferGeometry()
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  group.add(mesh)
  function grid(n, m, point) {
    const base = vertices.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const v = point(i / n, j / m)
        vertices.push(v.x, v.y, v.z)
        if (!i || !j) continue
        const k = base + j * (n + 1) + i
        indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
  }
  function tube(n, point, r, segments = 7) {
    const samples = Array.from({ length: n + 1 }, (_, i) => point(i / n))
    for (let i = 0; i <= n; i++) {
      const center = samples[i]
      const tangent = samples[Math.min(i + 1, n)]
        .clone()
        .sub(samples[Math.max(i - 1, 0)])
        .normalize()
      const side = vec(0, 0, 1)
      if (abs(tangent.z) > 0.94) side.set(1, 0, 0)
      side.cross(tangent).normalize()
      const normal = tangent.clone().cross(side)
      const off = vertices.length / 3
      for (let j = 0; j < segments; j++) {
        const a = (j * 2 * PI) / segments
        const v = center
          .clone()
          .addScaledVector(side, r * cos(a))
          .addScaledVector(normal, r * sin(a))
        vertices.push(v.x, v.y, v.z)
        if (!i) continue
        const prev = off + j,
          next = off + ((j + 1) % segments)
        indices.push(prev - segments, next - segments, next, prev - segments, next, prev)
      }
    }
  }
  function line(a, b, r) {
    tube(1, (t) => a.clone().lerp(b, t), r, 10)
  }
  function finish() {
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return { grid, tube, line, finish }
}

export function makeParachute() {
  const group = new T.Group()
  const fabric = batch(group, 'Paracaídas · tela ripstop', 0xd61a20, 0.6)
  const border = batch(group, 'Ribete del paracaídas', 0x90101d)
  const thread = batch(group, 'Costuras de los paneles', 0xff7562)
  const cord = batch(group, 'Cuerdas de nailon', 0x657589)
  const tape = batch(group, 'Refuerzos del cordaje', 0x102234)
  const ring = batch(group, 'Argollas del paracaídas', 0x85909a, 0.31, 0.78)
  fabric.grid(48, 48, crown)
  const knot = vec(0, 112, 0)
  for (let i = 0; i < 4; i++) {
    fabric.grid(116, 76, (u, t) => wing(2 * u - 1, t, i))
    for (const t of [0, 0.965, 1])
      border.tube(100, (u) => wing(2 * u - 1, t, i, 0.2), t === 0.965 ? 0.31 : 0.74)
    for (const t of [0.021, 0.98]) thread.tube(100, (u) => wing(2 * u - 1, t, i, 0.25), 0.2)
    for (const s of [-1, 1]) {
      border.tube(85, (t) => wing(s, t, i, 0.18), 0.84)
      thread.tube(85, (t) => wing(s * 0.957, t, i, 0.22), 0.27)
      border.grid(10, 14, (x, y) =>
        wing(s * (0.99 - (0.25 * y ** 0.88 + 0.01) * x), 0.83 + y * 0.165, i, 0.52),
      )
      tape.tube(20, (t) => wing(s * 0.954, 0.877 + 0.122 * t, i, 0.76), 1.5)
      const start = wing(s * 0.966, 0.995, i, 0.6)
      const end = vec(s * 0.97, 0, 1.56)
        .applyAxisAngle(up, (i * PI) / 2)
        .add(knot)
      const d = end.clone().sub(start).normalize()
      const joint = start.clone().addScaledVector(d, 8)
      tape.line(start, joint, 1.5)
      const radial = vec(1, 0, 0).applyAxisAngle(up, (i * PI) / 2)
      ring.tube(
        20,
        (t) =>
          joint
            .clone()
            .addScaledVector(radial, 2 * cos(2 * PI * t))
            .addScaledVector(d, 2 * sin(2 * PI * t)),
        0.61,
      )
      cord.line(joint, end, 1.02)
    }
  }
  const along = (lo, hi, r, mat) => mat.line(vec(0, lo, 0), vec(0, hi, 0), r)
  along(54.7, 112, 1.58, cord)
  along(54.7, 64.7, 2.05, tape)
  along(107, 112.3, 2.24, tape)
  for (const y of [64.7, 65.9, 67.1, 107.8, 109.2, 110.6]) along(y, y + 0.57, y < 90 ? 1.87 : 2.33, border)
  for (const b of [fabric, border, thread, cord, tape, ring]) b.finish()
  return group
}
