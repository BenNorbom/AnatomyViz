// AnatomyViz Wallpapers: renders the desktop app's BodyParts3D models at an iPhone's exact screen
// resolution and saves the result as a PNG for use as a Lock Screen or Home Screen wallpaper.

import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { SYSTEMS, TINTS, ATTRIBUTION } from 'virtual:anatomy-colors'

type SystemId = (typeof SYSTEMS)[number]['id']
type StyleId = 'atlas' | 'xray' | 'glow' | 'mono'
type RegionId = 'full' | 'head' | 'torso' | 'legs'

interface Settings {
  systems: SystemId[]
  style: StyleId
  bg: string
  accent: string
  region: RegionId
  yaw: number
  zoom: number
  panY: number
  clockSpace: boolean
  device: string // "auto" or "WxH"
}

// ---------- options ----------

const STYLES: { id: StyleId; label: string }[] = [
  { id: 'atlas', label: 'Atlas' },
  { id: 'xray', label: 'X-ray' },
  { id: 'glow', label: 'Glow' },
  { id: 'mono', label: 'Mono' }
]

interface Background { id: string; label: string; light?: boolean; paint: (c: CanvasRenderingContext2D, w: number, h: number) => void }
const radial = (inner: string, outer: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.hypot(w, h) * 0.6)
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}
const linear = (top: string, bottom: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}
const BACKGROUNDS: Background[] = [
  { id: 'black', label: 'Black', paint: (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h) } },
  { id: 'charcoal', label: 'Charcoal', paint: radial('#2a2e36', '#08090b') },
  { id: 'midnight', label: 'Midnight', paint: linear('#0d1838', '#020308') },
  { id: 'plum', label: 'Plum', paint: linear('#2e1030', '#060208') },
  { id: 'forest', label: 'Forest', paint: linear('#0f2a22', '#020605') },
  { id: 'bone', label: 'Paper', light: true, paint: radial('#f7f3ea', '#d9d1c0') }
]

const ACCENTS = ['#ffc93c', '#4fd1ff', '#3ecf8e', '#ff6b8b', '#a77bf3', '#f2f2f2']

/** Framing boxes in model metres (+Y up, feet at 0). hw = half-width seen from the front, hd = half-depth. */
const REGIONS: { id: RegionId; label: string; y0: number; y1: number; hw: number; hd: number }[] = [
  { id: 'full', label: 'Whole body', y0: -0.01, y1: 1.72, hw: 0.34, hd: 0.14 },
  { id: 'head', label: 'Head & neck', y0: 1.42, y1: 1.74, hw: 0.12, hd: 0.13 },
  { id: 'torso', label: 'Torso', y0: 0.86, y1: 1.52, hw: 0.25, hd: 0.15 },
  { id: 'legs', label: 'Pelvis & legs', y0: -0.01, y1: 1.02, hw: 0.22, hd: 0.14 }
]

const VIEWS: { label: string; yaw: number }[] = [
  { label: 'Front', yaw: 0 },
  { label: '¾ left', yaw: 35 },
  { label: 'Left side', yaw: 90 },
  { label: 'Back', yaw: 180 },
  { label: 'Right side', yaw: -90 },
  { label: '¾ right', yaw: -35 }
]

/** Native portrait resolutions of current iPhones. */
const DEVICES: { size: string; label: string }[] = [
  { size: '1320x2868', label: '16 Pro Max · 17 Pro Max' },
  { size: '1290x2796', label: '14 Pro Max · 15 Plus/Pro Max · 16 Plus' },
  { size: '1260x2736', label: 'iPhone Air' },
  { size: '1206x2622', label: '16 Pro · 17 · 17 Pro' },
  { size: '1179x2556', label: '14 Pro · 15 · 15 Pro · 16 · 16e' },
  { size: '1284x2778', label: '12/13 Pro Max · 14 Plus' },
  { size: '1170x2532', label: '12 · 13 · 14 · 12/13 Pro' },
  { size: '1080x2340', label: '12 mini · 13 mini' }
]

const DEFAULTS: Settings = {
  systems: ['bone'],
  style: 'atlas',
  bg: 'midnight',
  accent: ACCENTS[1],
  region: 'full',
  yaw: 20,
  zoom: 1,
  panY: 0,
  clockSpace: true,
  device: 'auto'
}

// ---------- settings persistence ----------

const STORE_KEY = 'anatomyviz-wallpaper.v1'
function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null')
    if (raw && typeof raw === 'object') {
      const s = { ...DEFAULTS, ...raw } as Settings
      s.systems = (s.systems ?? []).filter((id) => SYSTEMS.some((x) => x.id === id))
      if (!s.systems.length) s.systems = DEFAULTS.systems
      return s
    }
  } catch { /* storage unavailable */ }
  return { ...DEFAULTS }
}
function saveSettings() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)) } catch { /* storage unavailable */ }
}
const S = loadSettings()

// ---------- device size ----------

function autoSize(): [number, number] | null {
  const dpr = window.devicePixelRatio || 1
  const w = Math.round(Math.min(screen.width, screen.height) * dpr)
  const h = Math.round(Math.max(screen.width, screen.height) * dpr)
  return h / w > 1.9 && w >= 640 ? [w, h] : null // looks like a phone
}
function targetSize(): [number, number] {
  if (S.device !== 'auto') {
    const [w, h] = S.device.split('x').map(Number)
    if (w > 0 && h > 0) return [w, h]
  }
  return autoSize() ?? [1206, 2622]
}

// ---------- three.js scene ----------

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const frameEl = $<HTMLDivElement>('frame')
const viewCanvas = $<HTMLCanvasElement>('view')
const bgCanvas = $<HTMLCanvasElement>('bg')
const loadingEl = $<HTMLDivElement>('loading')

let renderer: THREE.WebGLRenderer
try {
  renderer = new THREE.WebGLRenderer({ canvas: viewCanvas, antialias: true, alpha: true })
} catch {
  loadingEl.textContent = 'This browser cannot show 3D (WebGL is off).'
  throw new Error('WebGL unavailable')
}
renderer.setClearColor(0x000000, 0)
renderer.toneMapping = THREE.ACESFilmicToneMapping // matches the desktop viewer (react-three-fiber's default)

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(22, 0.46, 0.01, 50)
scene.add(camera)

// Lights ride with the camera so every viewing angle is lit the same way.
scene.add(new THREE.HemisphereLight('#ffffff', '#3a3f4a', 0.9))
function camLight(intensity: number, x: number, y: number, z: number) {
  const l = new THREE.DirectionalLight('#ffffff', intensity)
  l.position.set(x, y, z)
  camera.add(l, l.target) // target sits at the camera origin, so only the direction matters
  return l
}
camLight(1.6, 1.2, 1.6, 1)
camLight(0.7, -1.5, 0.5, 0.4)
camLight(0.25, 0, -1, 0.5)
const rim = camLight(0.9, 0, 0.6, -1)

// ---------- materials ----------

const glowVert = /* glsl */ `
  varying vec3 vN; varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`
const glowFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uStrength;
  varying vec3 vN; varying vec3 vV;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
    float a = (0.035 + 0.9 * f) * uStrength;
    gl_FragColor = vec4(uColor * a, a);
  }`

const matCache = new Map<string, THREE.Material>()
function material(style: StyleId, system: SystemId, hex: string): THREE.Material {
  const sys = SYSTEMS.find((s) => s.id === system)!
  const key = `${style}|${system}|${hex}|${S.accent}`
  let m = matCache.get(key)
  if (m) return m
  if (style === 'glow') {
    m = new THREE.ShaderMaterial({
      vertexShader: glowVert,
      fragmentShader: glowFrag,
      uniforms: { uColor: { value: new THREE.Color(S.accent) }, uStrength: { value: system === 'bone' ? 1 : 0.75 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    })
  } else if (style === 'mono') {
    const shade = SYSTEMS.findIndex((s) => s.id === system) % 3
    m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(S.accent).lerp(new THREE.Color('#ffffff'), shade * 0.18),
      roughness: 0.55,
      metalness: 0.05,
      side: THREE.DoubleSide
    })
  } else if (style === 'xray' && system !== 'bone') {
    m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: sys.roughness,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  } else {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: sys.roughness, metalness: 0, side: THREE.DoubleSide })
  }
  matCache.set(key, m)
  return m
}

function styleGroup(system: SystemId, group: THREE.Object3D) {
  const sys = SYSTEMS.find((s) => s.id === system)!
  group.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const file = (mesh.name || mesh.parent?.name || '') as string
    mesh.material = material(S.style, system, TINTS[file] ?? sys.color)
    mesh.renderOrder = S.style === 'xray' && system !== 'bone' ? 1 : 0
  })
}

// ---------- model loading ----------

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const groups = new Map<SystemId, THREE.Object3D>()
const pending = new Map<SystemId, Promise<THREE.Object3D>>()

function updateLoading() {
  const n = [...pending.keys()].filter((id) => !groups.has(id) && S.systems.includes(id)).length
  loadingEl.textContent = n ? `Loading ${n === 1 ? 'model' : `${n} models`}…` : ''
  loadingEl.classList.toggle('done', n === 0)
}

function ensureLoaded(system: SystemId): Promise<THREE.Object3D> {
  let p = pending.get(system)
  if (p) return p
  const sys = SYSTEMS.find((s) => s.id === system)!
  p = loader.loadAsync(`./models/${sys.bundle}.glb`).then((gltf) => {
    const root = gltf.scene
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh && !mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals()
    })
    styleGroup(system, root)
    root.visible = S.systems.includes(system)
    scene.add(root)
    groups.set(system, root)
    updateLoading()
    requestRender()
    return root
  })
  p.catch(() => {
    pending.delete(system)
    loadingEl.textContent = `Couldn't load ${sys.label.toLowerCase()}. Check your connection.`
    loadingEl.classList.remove('done')
  })
  pending.set(system, p)
  updateLoading()
  return p
}

function syncScene() {
  for (const s of SYSTEMS) {
    const on = S.systems.includes(s.id)
    if (on) ensureLoaded(s.id)
    const g = groups.get(s.id)
    if (g) { g.visible = on; styleGroup(s.id, g) }
  }
  rim.intensity = S.style === 'atlas' || S.style === 'mono' ? 0.9 : 0.4
  updateLoading()
  requestRender()
}

// ---------- camera framing ----------

const FOV_T = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
/** Fraction of the screen kept clear at the top (Lock Screen clock) and bottom (flashlight / camera buttons). */
const margins = () => ({ top: S.clockSpace ? 0.3 : 0.05, bottom: 0.045 })

function frameCamera(aspect: number) {
  const r = REGIONS.find((x) => x.id === S.region) ?? REGIONS[0]
  const yaw = THREE.MathUtils.degToRad(S.yaw)
  const hw = Math.abs(Math.cos(yaw)) * r.hw + Math.abs(Math.sin(yaw)) * r.hd
  const h = r.y1 - r.y0
  const { top, bottom } = margins()
  const band = 1 - top - bottom
  const d = Math.max(h / 2 / (band * FOV_T), hw / (0.88 * aspect * FOV_T)) / S.zoom
  const viewH = 2 * d * FOV_T
  const cy = (r.y0 + r.y1) / 2 + (0.5 - (bottom + band / 2)) * viewH + S.panY
  const target = new THREE.Vector3(0, cy, 0)
  camera.aspect = aspect
  camera.position.set(Math.sin(yaw) * d, cy, Math.cos(yaw) * d)
  camera.lookAt(target)
  camera.near = Math.max(0.01, d - 1.5)
  camera.far = d + 1.5
  camera.updateProjectionMatrix()
  return viewH
}

// ---------- preview rendering ----------

let needsRender = false
function requestRender() {
  if (needsRender) return
  needsRender = true
  requestAnimationFrame(renderPreview)
}

function sizePreview() {
  const [W, H] = targetSize()
  frameEl.style.setProperty('--aspect', String(W / H))
  const rect = frameEl.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(dpr)
  renderer.setSize(rect.width, rect.height, false)
  bgCanvas.width = Math.max(1, Math.round(rect.width * dpr))
  bgCanvas.height = Math.max(1, Math.round(rect.height * dpr))
  paintBackground(bgCanvas.getContext('2d')!, bgCanvas.width, bgCanvas.height)
  requestRender()
}

function paintBackground(c: CanvasRenderingContext2D, w: number, h: number) {
  ;(BACKGROUNDS.find((b) => b.id === S.bg) ?? BACKGROUNDS[0]).paint(c, w, h)
}

function renderPreview() {
  needsRender = false
  const rect = frameEl.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  frameCamera(rect.width / rect.height)
  renderer.render(scene, camera)
}

new ResizeObserver(sizePreview).observe(frameEl)

// ---------- touch: drag to rotate / pan, pinch to zoom ----------

const pointers = new Map<number, { x: number; y: number }>()
let pinchStart = 0
let zoomStart = 1
frameEl.addEventListener('pointerdown', (e) => {
  frameEl.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]
    pinchStart = Math.hypot(a.x - b.x, a.y - b.y)
    zoomStart = S.zoom
  }
})
frameEl.addEventListener('pointermove', (e) => {
  const prev = pointers.get(e.pointerId)
  if (!prev) return
  const cur = { x: e.clientX, y: e.clientY }
  pointers.set(e.pointerId, cur)
  if (pointers.size === 1) {
    const rect = frameEl.getBoundingClientRect()
    const viewH = frameCamera(rect.width / rect.height)
    S.yaw = wrapYaw(S.yaw - (cur.x - prev.x) * 0.5)
    S.panY += ((cur.y - prev.y) / rect.height) * viewH
    clampPan()
  } else if (pointers.size === 2 && pinchStart > 0) {
    const [a, b] = [...pointers.values()]
    S.zoom = clampZoom((zoomStart * Math.hypot(a.x - b.x, a.y - b.y)) / pinchStart)
  }
  syncControls()
  requestRender()
})
const endPointer = (e: PointerEvent) => {
  pointers.delete(e.pointerId)
  if (pointers.size < 2) pinchStart = 0
  saveSettings()
}
frameEl.addEventListener('pointerup', endPointer)
frameEl.addEventListener('pointercancel', endPointer)
frameEl.addEventListener('wheel', (e) => {
  e.preventDefault()
  S.zoom = clampZoom(S.zoom * Math.exp(-e.deltaY * 0.0015))
  syncControls()
  requestRender()
  saveSettings()
}, { passive: false })

const wrapYaw = (y: number) => ((((y + 180) % 360) + 360) % 360) - 180
const clampZoom = (z: number) => Math.min(3, Math.max(0.6, z))
const clampPan = () => { S.panY = Math.min(0.9, Math.max(-0.9, S.panY)) }

// ---------- controls ----------

function chips<T>(hostId: string, items: readonly T[], render: (item: T, el: HTMLButtonElement) => void, onTap: (item: T) => void) {
  const host = $<HTMLDivElement>(hostId)
  host.innerHTML = ''
  return items.map((item) => {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = 'chip'
    render(item, el)
    el.addEventListener('click', () => { onTap(item); syncControls(); saveSettings() })
    host.appendChild(el)
    return { item, el }
  })
}
const dot = (color: string) => `<span class="dot" style="background:${color}"></span>`

const systemChips = chips('systems', SYSTEMS, (s, el) => (el.innerHTML = `${dot(s.color)}${s.label}`), (s) => {
  S.systems = S.systems.includes(s.id) ? S.systems.filter((x) => x !== s.id) : [...S.systems, s.id]
  if (!S.systems.length) S.systems = [s.id]
  syncScene()
})
const viewChips = chips('views', VIEWS, (v, el) => (el.textContent = v.label), (v) => {
  S.yaw = v.yaw
  requestRender()
})
const styleChips = chips('styles', STYLES, (s, el) => (el.textContent = s.label), (s) => {
  S.style = s.id
  if (s.id === 'glow' && BACKGROUNDS.find((b) => b.id === S.bg)?.light) S.bg = 'black'
  syncScene()
  sizePreview()
})
const bgChips = chips('backgrounds', BACKGROUNDS, (b, el) => {
  const c = document.createElement('canvas')
  c.width = c.height = 24
  b.paint(c.getContext('2d')!, 24, 24)
  el.innerHTML = `<span class="dot" style="background:url(${c.toDataURL()})"></span>${b.label}`
}, (b) => {
  S.bg = b.id
  sizePreview()
})
const accentChips = chips('accents', ACCENTS, (a, el) => {
  el.classList.add('swatch')
  el.innerHTML = dot(a)
  el.setAttribute('aria-label', `Colour ${a}`)
}, (a) => {
  S.accent = a
  syncScene()
})
const regionChips = chips('regions', REGIONS, (r, el) => (el.textContent = r.label), (r) => {
  S.region = r.id
  S.panY = 0
  S.zoom = 1
  requestRender()
})

const yawInput = $<HTMLInputElement>('yaw')
const zoomInput = $<HTMLInputElement>('zoom')
const clockInput = $<HTMLInputElement>('clockSpace')
const deviceSelect = $<HTMLSelectElement>('device')

yawInput.addEventListener('input', () => { S.yaw = Number(yawInput.value); syncControls(); requestRender() })
zoomInput.addEventListener('input', () => { S.zoom = Number(zoomInput.value); requestRender() })
clockInput.addEventListener('change', () => { S.clockSpace = clockInput.checked; syncControls(); requestRender() })
deviceSelect.addEventListener('change', () => { S.device = deviceSelect.value; sizePreview() })
for (const el of [yawInput, zoomInput, clockInput, deviceSelect]) el.addEventListener('change', saveSettings)

const auto = autoSize()
deviceSelect.innerHTML =
  `<option value="auto">${auto ? `This iPhone (${auto[0]}×${auto[1]})` : 'Auto (1206×2622)'}</option>` +
  DEVICES.map((d) => `<option value="${d.size}">${d.size.replace('x', '×')} · ${d.label}</option>`).join('')

function syncControls() {
  for (const { item, el } of systemChips) el.classList.toggle('on', S.systems.includes(item.id))
  for (const { item, el } of viewChips) el.classList.toggle('on', Math.abs(wrapYaw(S.yaw - item.yaw)) < 1)
  for (const { item, el } of styleChips) el.classList.toggle('on', S.style === item.id)
  for (const { item, el } of bgChips) el.classList.toggle('on', S.bg === item.id)
  for (const { item, el } of accentChips) el.classList.toggle('on', S.accent === item)
  for (const { item, el } of regionChips) el.classList.toggle('on', S.region === item.id)
  $<HTMLDivElement>('accents').classList.toggle('hidden', S.style !== 'glow' && S.style !== 'mono')
  yawInput.value = String(Math.round(S.yaw))
  zoomInput.value = String(S.zoom)
  clockInput.checked = S.clockSpace
  deviceSelect.value = S.device
  frameEl.classList.toggle('noclock', !S.clockSpace)
  frameEl.classList.toggle('light', !!BACKGROUNDS.find((b) => b.id === S.bg)?.light)
}

for (const tab of document.querySelectorAll<HTMLButtonElement>('.tab')) {
  tab.addEventListener('click', () => {
    for (const t of document.querySelectorAll('.tab')) t.classList.toggle('active', t === tab)
    for (const p of document.querySelectorAll<HTMLElement>('.pane')) p.classList.toggle('hidden', p.dataset.pane !== tab.dataset.tab)
  })
}

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]
$('surprise').addEventListener('click', () => {
  const combos: SystemId[][] = [['bone'], ['bone', 'artery', 'vein'], ['bone', 'organ'], ['bone', 'muscle'], ['cns', 'bone'], ['bone', 'nerve', 'artery'], ['artery', 'vein'], ['muscle']]
  S.systems = pick(combos)
  S.style = pick(STYLES).id
  S.bg = pick(BACKGROUNDS.filter((b) => !(S.style === 'glow' && b.light))).id
  S.accent = pick(ACCENTS)
  S.region = pick(REGIONS).id
  S.yaw = pick(VIEWS).yaw
  S.zoom = 1
  S.panY = 0
  syncControls()
  syncScene()
  sizePreview()
  saveSettings()
})

// ---------- export ----------

const resultEl = $<HTMLDivElement>('result')
const resultImg = $<HTMLImageElement>('resultImg')
const resultHint = $<HTMLParagraphElement>('resultHint')
const makeBtn = $<HTMLButtonElement>('make')
let resultFile: File | null = null
let resultUrl = ''

async function allLoaded() {
  await Promise.all(S.systems.map(ensureLoaded))
}

async function renderWallpaper(): Promise<Blob> {
  await allLoaded()
  syncScene() // visibility and materials always match the current settings
  const [W, H] = targetSize()
  const out = document.createElement('canvas')
  out.width = W
  out.height = H
  const ctx = out.getContext('2d')!
  paintBackground(ctx, W, H)

  const prevRatio = renderer.getPixelRatio()
  const prevSize = renderer.getSize(new THREE.Vector2())
  renderer.setPixelRatio(1)
  renderer.setSize(W, H, false)
  frameCamera(W / H)
  renderer.render(scene, camera)
  ctx.drawImage(renderer.domElement, 0, 0, W, H) // same task as render(), so the drawing buffer is still valid
  renderer.setPixelRatio(prevRatio)
  renderer.setSize(prevSize.x, prevSize.y, false)
  requestRender()

  return new Promise((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png'))
}

makeBtn.addEventListener('click', async () => {
  makeBtn.disabled = true
  makeBtn.textContent = 'Rendering…'
  try {
    const blob = await renderWallpaper()
    const [W, H] = targetSize()
    const name = `anatomy-wallpaper-${S.systems.join('-')}-${W}x${H}.png`
    resultFile = new File([blob], name, { type: 'image/png' })
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    resultUrl = URL.createObjectURL(blob)
    resultImg.src = resultUrl
    const canShare = !!navigator.canShare?.({ files: [resultFile] })
    resultHint.textContent = canShare
      ? 'Tap Save to Photos, then choose “Save Image” (or touch and hold the picture). In Photos, tap Share → Use as Wallpaper.'
      : 'Save downloads a PNG. On iPhone you can also touch and hold the picture and choose “Save to Photos”.'
    resultEl.classList.remove('hidden')
  } catch (err) {
    alert(`Couldn't make the wallpaper: ${(err as Error).message}`)
  } finally {
    makeBtn.disabled = false
    makeBtn.textContent = 'Create wallpaper'
  }
})

// share() must run directly in the tap handler, so the PNG is prepared beforehand by "Create wallpaper".
$('save').addEventListener('click', async () => {
  if (!resultFile) return
  if (navigator.canShare?.({ files: [resultFile] })) {
    try {
      await navigator.share({ files: [resultFile] })
      return
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
    }
  }
  const a = document.createElement('a')
  a.href = resultUrl
  a.download = resultFile.name
  document.body.appendChild(a)
  a.click()
  a.remove()
})
$('close').addEventListener('click', () => resultEl.classList.add('hidden'))

// ---------- credit, offline support, start ----------

$('credit').innerHTML = `Models: ${ATTRIBUTION.replace(/</g, '&lt;')}. <a href="https://github.com/BenNorbom/AnatomyViz">AnatomyViz</a>`

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined)
}

syncControls()
syncScene()
sizePreview()
;(window as any).__wallpaper = { S, renderWallpaper, groups, ensureLoaded }
