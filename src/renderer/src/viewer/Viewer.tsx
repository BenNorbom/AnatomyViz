import { forwardRef, Suspense, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { CameraControls, Html, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh'

// BVH-accelerated raycasting: hover/click picks and pin-visibility checks become ~100x cheaper.
;(THREE.BufferGeometry.prototype as any).computeBoundsTree = computeBoundsTree
;(THREE.BufferGeometry.prototype as any).disposeBoundsTree = disposeBoundsTree
THREE.Mesh.prototype.raycast = acceleratedRaycast
import { BOUNDS, MESHES, STRUCTURES, bboxOf, type MeshInfo, type V3 } from '../data/catalog'
import type { View } from '@shared/curriculum'
import { SYSTEMS, SYSTEM_BY_ID, colorOf, type System } from '@shared/systems'

const EAGER_BUNDLES = SYSTEMS.filter((s) => s.eager).map((s) => s.bundle)
/** thin structures that clicks snap to when they land on nothing selectable */
const THIN = new Set<System | undefined>(['nerve', 'artery', 'vein'])

/**
 * normal/dim/ghost/hidden: visibility styles. highlight: static yellow; pulse: breathing yellow;
 * enter: fades in (then pulses); exit: fades out then hides (dissection); select: blue;
 * origin/insertion: green/purple bone tints for attachments; good/bad: answer feedback.
 */
export type StyleMode =
  | 'normal'
  | 'dim'
  | 'ghost'
  | 'highlight'
  | 'pulse'
  | 'enter'
  | 'exit'
  | 'select'
  | 'origin'
  | 'insertion'
  | 'good'
  | 'bad'
  | 'hidden'
export type StyleFn = (file: string, info: MeshInfo) => StyleMode

export interface Pin {
  id: string
  position: V3
  content: ReactNode
}

export interface ViewerHandle {
  /** resolves once models are loaded and camera controls exist */
  whenReady(): Promise<void>
  focus(files: string[], view?: View, animate?: boolean, pad?: number): Promise<void>
  /** pick a view (preferred first) from which the target is actually visible */
  bestView(files: string[], preferred: View): View
  /** the standard view in which the largest share of `files`' surface is directly visible (leaves the camera moved) */
  mostExposedView(files: string[], pad?: number): { view: View; exposed: number }
  reset(animate?: boolean): Promise<void>
  /** a point on each target mesh that is visible from the current camera (falls back to the stored anchor) */
  visibleAnchors(files: string[], minSep?: number): Record<string, { pos: V3; visible: boolean }>
  /** for pin questions: picks the standard view (framing `frame`) where most groups have a visible,
   *  non-overlapping spot; leaves the camera there. One anchor per group, in order. */
  pinAnchors(frame: string[], groups: string[][], preferred: View): { view: View; anchors: { pos: V3; visible: boolean; file: string }[] }
  /** fraction of each group's surface visible from the camera, and what hides the rest */
  exposure(groups: Record<string, string[]>, samples?: number): Record<string, { exposed: number; occluder?: string; occludedBy: number }>
}

interface Props {
  styleFn: StyleFn
  styleKey: string | number
  onPick?: (file: string | null) => void
  onHover?: (file: string | null) => void
  pins?: Pin[]
  /** body systems this view needs; bones + muscles always load, others load on first request */
  systems?: System[]
  children?: ReactNode
}

const COLORS = {
  highlight: new THREE.Color('#ffc93c'),
  select: new THREE.Color('#5aa9ff'),
  good: new THREE.Color('#3ecf8e'),
  bad: new THREE.Color('#ff6b6b'),
  gray: new THREE.Color('#6d717a'),
  origin: new THREE.Color('#4cc38a'),
  insertion: new THREE.Color('#a77bf3')
}

const VIEW_DIR: Record<View, V3> = {
  anterior: [0, 0.05, 1],
  posterior: [0, 0.05, -1],
  left: [1, 0.05, 0], // patient's left side faces +X
  right: [-1, 0.05, 0],
  superior: [0, 1, 0.25],
  inferior: [0, -1, 0.25]
}

interface Shared {
  registry: React.MutableRefObject<Map<string, THREE.Mesh>>
  anims: React.MutableRefObject<Map<string, { from: number; to: number; t0: number; dur: number; hideAfter: boolean }>>
  pulses: React.MutableRefObject<Set<string>>
  hovered: React.MutableRefObject<string | null>
}

const BASE_COLOR = new Map<string, THREE.Color>()
function baseColor(info: MeshInfo): THREE.Color {
  let c = BASE_COLOR.get(info.structureId)
  if (!c) {
    c = new THREE.Color(colorOf(info.system, STRUCTURES[info.structureId]?.name ?? ''))
    // Neighbouring muscles (and bones) share one system colour, which hides where one ends and the next
    // begins. A small fixed per-structure lightness shift makes boundaries visible without encoding anything.
    const spread = info.system === 'muscle' ? 0.26 : info.system === 'bone' ? 0.1 : 0
    if (spread) {
      let h = 2166136261
      for (let i = 0; i < info.structureId.length; i++) h = Math.imul(h ^ info.structureId.charCodeAt(i), 16777619)
      const hsl = { h: 0, s: 0, l: 0 }
      c.getHSL(hsl)
      c.setHSL(hsl.h, hsl.s, Math.min(0.9, Math.max(0.1, hsl.l + (((h >>> 0) % 1000) / 999 - 0.5) * spread)))
    }
    BASE_COLOR.set(info.structureId, c)
  }
  return c
}

function applyStyle(file: string, mesh: THREE.Mesh, mode: StyleMode, sh: Shared) {
  const info = MESHES[file]
  const prev: StyleMode | undefined = mesh.userData.mode
  mesh.userData.mode = mode
  const mat = mesh.material as THREE.MeshStandardMaterial
  const base = baseColor(info)
  const wasShown = prev !== undefined && prev !== 'hidden' && prev !== 'exit'
  sh.pulses.current.delete(file)
  mesh.visible = mode !== 'hidden' && !(mode === 'exit' && !wasShown && !sh.anims.current.has(file))
  mesh.userData.pickable = mode !== 'hidden' && mode !== 'ghost' && mode !== 'exit'
  mat.transparent = mode === 'ghost'
  mat.opacity = mode === 'ghost' ? 0.1 : 1
  mat.depthWrite = mode !== 'ghost'
  mat.emissive.setRGB(0, 0, 0)
  switch (mode) {
    case 'dim':
      mat.color.copy(base).lerp(COLORS.gray, 0.55)
      break
    case 'highlight':
    case 'pulse':
    case 'enter':
      mat.color.copy(COLORS.highlight)
      mat.emissive.copy(COLORS.highlight).multiplyScalar(0.25)
      if (mode !== 'highlight') sh.pulses.current.add(file)
      break
    case 'select':
      mat.color.copy(COLORS.select)
      mat.emissive.copy(COLORS.select).multiplyScalar(0.2)
      break
    case 'origin':
      mat.color.copy(COLORS.origin)
      mat.emissive.copy(COLORS.origin).multiplyScalar(0.15)
      break
    case 'insertion':
      mat.color.copy(COLORS.insertion)
      mat.emissive.copy(COLORS.insertion).multiplyScalar(0.15)
      break
    case 'good':
      mat.color.copy(COLORS.good)
      break
    case 'bad':
      mat.color.copy(COLORS.bad)
      break
    default:
      mat.color.copy(base)
  }
  // fade in newly revealed structures; fade out removed ones (dissection)
  if (mode === 'enter' && !wasShown) sh.anims.current.set(file, { from: 0, to: 1, t0: performance.now(), dur: 900, hideAfter: false })
  if (mode === 'exit' && wasShown) sh.anims.current.set(file, { from: 1, to: 0, t0: performance.now(), dur: 700, hideAfter: true })
  const a = sh.anims.current.get(file)
  if (a) {
    mat.transparent = true
    mat.opacity = a.from
  }
  mesh.userData.baseEmissive = mat.emissive.clone()
}

/** One body-system GLB. Suspends while loading; styles only its own meshes. */
function Bundle({ bundle, styleFn, styleKey, sh, onLoaded }: { bundle: string; styleFn: StyleFn; styleKey: string | number; sh: Shared; onLoaded: (b: string) => void }) {
  // The phone build caches models offline; a content-hash query makes changed models new URLs.
  const rev = import.meta.env.VITE_MODELS_REV
  const gltf = useGLTF(`./models/${bundle}.glb${rev ? `?v=${rev}` : ''}`, false, true)
  const files = useMemo(() => {
    const out: [string, THREE.Mesh][] = []
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const file = mesh.name || mesh.parent?.name || ''
      const info = MESHES[file]
      if (!info) return
      mesh.userData.file = file
      if (!(mesh.geometry as any).boundsTree) (mesh.geometry as any).computeBoundsTree()
      mesh.material = new THREE.MeshStandardMaterial({
        color: baseColor(info),
        roughness: SYSTEM_BY_ID[info.system].roughness,
        metalness: 0,
        side: THREE.DoubleSide
      })
      sh.registry.current.set(file, mesh)
      out.push([file, mesh])
    })
    return out
  }, [gltf.scene, sh])
  useLayoutEffect(() => {
    for (const [file, mesh] of files) applyStyle(file, mesh, styleFn(file, MESHES[file]), sh)
    sh.hovered.current = null
  }, [styleFn, styleKey, files, sh])
  useEffect(() => onLoaded(bundle), [bundle, onLoaded])
  return <primitive object={gltf.scene} />
}

function Models({ styleFn, styleKey, onPick, onHover, registry, bundles, onLoaded }: Props & { registry: React.MutableRefObject<Map<string, THREE.Mesh>>; bundles: string[]; onLoaded: (b: string) => void }) {
  const hovered = useRef<string | null>(null)
  // fades: file -> animation; pulses: files whose highlight breathes
  const anims = useRef(new Map<string, { from: number; to: number; t0: number; dur: number; hideAfter: boolean }>())
  const pulses = useRef(new Set<string>())
  const sh = useMemo<Shared>(() => ({ registry, anims, pulses, hovered }), [registry])
  const { camera, gl } = useThree()
  const snapRay = useMemo(() => new THREE.Raycaster(), [])
  const downAt = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    const el = gl.domElement
    const down = (e: PointerEvent) => (downAt.current = { x: e.clientX, y: e.clientY })
    el.addEventListener('pointerdown', down)
    return () => el.removeEventListener('pointerdown', down)
  }, [gl])

  /**
   * Nerves and small vessels are only a few pixels wide on screen. When a click lands on nothing
   * selectable (background, or a see-through context bone), look in a small ring around the pointer and
   * take the nearest nerve/artery/vein there. A click directly on any selectable structure is unchanged.
   */
  const snapThin = (clientX: number, clientY: number, touch: boolean): string | null => {
    const rect = gl.domElement.getBoundingClientRect()
    const pickable = [...registry.current.values()].filter((m) => m.visible && m.userData.pickable)
    const ndc = new THREE.Vector2()
    // rings from 1 px outward, so the NEAREST thin structure wins (median and ulnar nerves run side by side)
    for (const r of touch ? [2, 4, 6, 8, 11, 14, 17, 20] : [1, 2, 3, 4, 6, 8, 10, 12]) {
      for (let k = 0; k < 12; k++) {
        const t = (k * Math.PI) / 6
        ndc.set(((clientX + r * Math.cos(t) - rect.left) / rect.width) * 2 - 1, -((clientY + r * Math.sin(t) - rect.top) / rect.height) * 2 + 1)
        snapRay.setFromCamera(ndc, camera)
        const hit = snapRay.intersectObjects(pickable, false)[0]
        const file = hit?.object.userData.file as string | undefined
        if (file && THIN.has(MESHES[file]?.system)) return file
      }
    }
    return null
  }
  const isDrag = (x: number, y: number) => !!downAt.current && Math.hypot(x - downAt.current.x, y - downAt.current.y) > 5

  useFrame(() => {
    const now = performance.now()
    for (const [file, a] of anims.current) {
      const mesh = registry.current.get(file)
      if (!mesh) continue
      const mat = mesh.material as THREE.MeshStandardMaterial
      const k = Math.min(1, (now - a.t0) / a.dur)
      const e = k * k * (3 - 2 * k)
      mat.opacity = a.from + (a.to - a.from) * e
      mat.transparent = true
      if (k >= 1) {
        anims.current.delete(file)
        if (a.hideAfter) mesh.visible = false
        mat.transparent = false
        mat.opacity = 1
      }
    }
    if (pulses.current.size) {
      const s = 0.18 + 0.17 * Math.sin(now / 260)
      for (const file of pulses.current) {
        const mesh = registry.current.get(file)
        if (mesh) (mesh.material as THREE.MeshStandardMaterial).emissive.copy(COLORS.highlight).multiplyScalar(s)
      }
    }
  })

  const pickFrom = (e: ThreeEvent<PointerEvent | MouseEvent>, snap = false) => {
    const hit = e.intersections.find((i) => i.object.visible && i.object.userData.pickable)
    const file = (hit?.object.userData.file as string | undefined) ?? null
    if (file || !snap) return file
    return snapThin(e.nativeEvent.clientX, e.nativeEvent.clientY, (e.nativeEvent as PointerEvent).pointerType === 'touch')
  }

  const setHover = (file: string | null) => {
    if (hovered.current === file) return
    const prev = hovered.current && registry.current.get(hovered.current)
    if (prev) (prev.material as THREE.MeshStandardMaterial).emissive.copy(prev.userData.baseEmissive)
    hovered.current = file
    const cur = file && registry.current.get(file)
    if (cur) (cur.material as THREE.MeshStandardMaterial).emissive.add(new THREE.Color('#2a2a2a'))
    onHover?.(file)
  }

  return (
    <group
      onPointerMove={
        onHover
          ? (e) => {
              e.stopPropagation()
              setHover(pickFrom(e))
            }
          : undefined
      }
      onPointerOut={onHover ? () => setHover(null) : undefined}
      onClick={(e) => {
        if (!onPick || e.delta > 5) return
        e.stopPropagation()
        onPick(pickFrom(e, true))
      }}
      onPointerMissed={(e) => {
        // click on empty background (no mesh at all under the pointer): only a nearby thin structure counts
        if (!onPick || isDrag(e.clientX, e.clientY)) return
        const file = snapThin(e.clientX, e.clientY, (e as PointerEvent).pointerType === 'touch')
        if (file) onPick(file)
      }}
    >
      {/* eager bundles suspend the whole scene (first paint); lazy ones load in the background */}
      {EAGER_BUNDLES.map((b) => (
        <Bundle key={b} bundle={b} styleFn={styleFn} styleKey={styleKey} sh={sh} onLoaded={onLoaded} />
      ))}
      {bundles
        .filter((b) => !EAGER_BUNDLES.includes(b))
        .map((b) => (
          <Suspense key={b} fallback={null}>
            <Bundle bundle={b} styleFn={styleFn} styleKey={styleKey} sh={sh} onLoaded={onLoaded} />
          </Suspense>
        ))}
    </group>
  )
}

function Rig({ handleRef, registry, pending }: { handleRef: React.Ref<ViewerHandle>; registry: React.MutableRefObject<Map<string, THREE.Mesh>>; pending: React.MutableRefObject<() => boolean> }) {
  const controls = useRef<CameraControls>(null)
  const { camera, scene, size } = useThree()
  const raycaster = useMemo(() => new THREE.Raycaster(), [])

  const focus = async (files: string[], view: View = 'anterior', animate = true, pad = 1.08) => {
    const c = controls.current
    if (!c || files.length === 0) return
    const { center, radius } = bboxOf(files)
    const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180
    const dist = Math.max(0.18, (radius / Math.sin(fov / 2)) * pad)
    const d = new THREE.Vector3(...VIEW_DIR[view]).normalize()
    await c.setLookAt(center[0] + d.x * dist, center[1] + d.y * dist, center[2] + d.z * dist, center[0], center[1], center[2], animate)
  }

  /** visible anchor per file; anchors in one call keep >= minSep metres apart, and >= minPx apart on
   *  screen (points far apart in depth can project onto each other), so pins never overlap */
  const anchors = (files: string[], minSep = 0.03, minPx = 30) => {
    const res = groupAnchors(
      files.map((f) => [f]),
      minSep,
      minPx
    )
    return Object.fromEntries(files.map((f, i) => [f, res[i]]))
  }

  /**
   * One visible anchor per group of meshes, placed in the visual middle of what the learner sees:
   *  1. sample every mesh's surface and keep the points directly visible from the camera (all part meshes
   *     of a structure on one side count as one region);
   *  2. place the smallest visible structures first (fewest good spots), larger ones adapt around them;
   *     a paired structure goes on whichever side shows a fair share of surface and is least crowded;
   *  3. candidates are ordered by distance from the 2D centre of the visible region on screen, and the
   *     first that sits well inside the silhouette (rays through 8 surrounding pixels also hit this structure)
   *     and keeps clear of earlier pins (>= minSep metres, >= minPx pixels) wins.
   * Falls back to the most interior free candidate, then to any visible one, so a visible structure
   * always gets a pin on its own surface. `quick` only tests visibility (used when choosing a view).
   */
  const groupAnchors = (groups: string[][], minSep = 0.03, minPx = 30, quick = false) => {
    const out: { pos: V3; visible: boolean; file: string }[] = []
    const chosen: THREE.Vector3[] = []
    const chosenPx: THREE.Vector2[] = []
    const toPx = (v: THREE.Vector3) => {
      const c = v.clone().project(camera)
      return new THREE.Vector2(((c.x + 1) / 2) * size.width, ((1 - c.y) / 2) * size.height)
    }
    const blockers = [...registry.current.values()].filter((m) => m.visible && m.userData.pickable)
    const camPos = camera.getWorldPosition(new THREE.Vector3())
    const ndc = new THREE.Vector2()
    /** first pickable mesh under a screen pixel */
    const atPixel = (px: number, py: number) => {
      ndc.set((px / size.width) * 2 - 1, -(py / size.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      return raycaster.intersectObjects(blockers, false)[0]?.object
    }
    type Pt = { p: THREE.Vector3; px: THREE.Vector2 }
    // one unit per side: a structure split into part meshes (deltoid: clavicular/acromial/spinal) is centred as a whole
    type Vis = { file: string; files: Set<string>; pts: Pt[] }
    // 1. visible surface samples for every mesh of every group
    const vis: Vis[][] = groups.map((group) => {
      out.push({ pos: MESHES[group[0]].anchor, visible: false, file: group[0] })
      const res: Vis[] = []
      const unitOf = new Map<string, Vis>()
      for (const file of group) {
        const mesh = registry.current.get(file)
        if (!mesh || !mesh.visible) continue
        const pos = mesh.geometry.getAttribute('position')
        mesh.updateWorldMatrix(true, false)
        const step = Math.max(1, Math.floor(pos.count / 300))
        const pts: Pt[] = []
        for (let i = 0; i < pos.count; i += step) {
          const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld)
          raycaster.set(camPos, v.clone().sub(camPos).normalize())
          const hit = raycaster.intersectObjects(blockers, false)[0]
          if (!hit || hit.object !== mesh) continue
          const px = toPx(hit.point)
          if (px.x < 0 || px.y < 0 || px.x > size.width || px.y > size.height) continue
          pts.push({ p: hit.point.clone(), px })
          if (quick) break // visibility test only: the first visible point is enough
        }
        const side = MESHES[file]?.side ?? 'mid'
        let u = unitOf.get(side)
        if (!u) { u = { file, files: new Set(), pts: [] }; unitOf.set(side, u) }
        u.files.add(file)
        if (pts.length > 0 && !u.pts.length) u.file = file
        u.pts.push(...pts)
        if (quick && pts.length) break
      }
      for (const u of unitOf.values()) if (u.pts.length) res.push(u)
      return res
    })
    if (quick) {
      vis.forEach((res, gi) => {
        if (res.length) out[gi] = { pos: [res[0].pts[0].p.x, res[0].pts[0].p.y, res[0].pts[0].p.z], visible: true, file: res[0].file }
      })
      return out
    }
    const centreOf = (pts: Pt[]) => pts.reduce((c, q) => c.add(q.px), new THREE.Vector2()).divideScalar(pts.length)
    const crowd = (px: THREE.Vector2) => (chosenPx.length ? Math.min(...chosenPx.map((c) => c.distanceTo(px))) : Infinity)
    // 2. smallest visible structures first: they have the fewest good spots, big ones adapt around them
    const order = vis.map((res, gi) => ({ gi, n: Math.max(0, ...res.map((r) => r.pts.length)) })).filter((x) => x.n > 0).sort((x, y) => x.n - y.n)
    for (const { gi } of order) {
      const res = vis[gi]
      // a paired structure may be pinned on either side: among sides showing a fair share of surface,
      // use the one whose visible centre is least crowded by pins already placed
      const most = Math.max(...res.map((r) => r.pts.length))
      const best = res
        .filter((r) => r.pts.length >= 0.5 * most)
        .map((r) => ({ r, room: crowd(centreOf(r.pts)) }))
        .sort((x, y) => y.room - x.room || y.r.pts.length - x.r.pts.length)[0].r
      // 3. candidates by distance from the 2D centre of the visible region; must be interior and clear of other pins
      const centre = centreOf(best.pts)
      let ext = 0
      for (const q of best.pts) ext = Math.max(ext, q.px.distanceTo(centre))
      const cand = best.pts.slice().sort((x, y) => x.px.distanceToSquared(centre) - y.px.distanceToSquared(centre))
      const r = Math.max(4, Math.min(14, ext * 0.3))
      const interior = (px: THREE.Vector2) => {
        let n = 0
        for (let k = 0; k < 8; k++) {
          const t = (k * Math.PI) / 4
          if (best.files.has(atPixel(px.x + r * Math.cos(t), px.y + r * Math.sin(t))?.userData.file)) n++
        }
        return n
      }
      const free = (q: Pt) => !chosen.some((c) => c.distanceTo(q.p) < minSep) && !chosenPx.some((c) => c.distanceTo(q.px) < minPx)
      let pick: Pt | null = null
      let fallback: { q: Pt; n: number } | null = null
      for (const q of cand.slice(0, 60)) {
        if (!free(q)) continue
        const n = interior(q.px)
        if (n === 8) { pick = q; break }
        if (!fallback || n > fallback.n) fallback = { q, n }
      }
      pick ??= fallback?.q ?? cand.find(free) ?? null
      if (!pick) continue
      chosen.push(pick.p)
      chosenPx.push(pick.px)
      out[gi] = { pos: [pick.p.x, pick.p.y, pick.p.z], visible: true, file: best.file }
    }
    raycaster.far = Infinity
    return out
  }

  /** first standard view (preferred first) from which some part of `files` is directly visible; null if none */
  const findView = (files: string[], preferred: View, pad = 2.2, anyPart = true): View | null => {
    if (!controls.current || files.length === 0) return null
    const order: View[] = [preferred, ...(['anterior', 'posterior', 'left', 'right', 'superior', 'inferior'] as View[]).filter((v) => v !== preferred)]
    const bySize = files.slice().sort((a, b) => MESHES[b].nv - MESHES[a].nv)
    for (const v of order) {
      jumpTo(files, v, pad)
      if (groupAnchors([anyPart ? bySize : bySize.slice(0, 1)], 0.03, 30, true)[0].visible) return v
    }
    return null
  }

  /** jump (no animation) to a standard view and bring the camera matrices up to date */
  const jumpTo = (files: string[], v: View, pad?: number) => {
    focus(files, v, false, pad)
    controls.current?.update(0)
    camera.updateMatrixWorld()
  }

  ;(window as any).__avView = { anchors, focus, controls }
  useImperativeHandle(handleRef, () => ({
    whenReady: async () => {
      // waits for the camera, the eager bundles and every bundle the current mode asked for
      for (let i = 0; i < 1200 && !(controls.current && registry.current.size > 0 && !pending.current()); i++) await new Promise((r) => setTimeout(r, 50))
      await new Promise((r) => setTimeout(r, 50))
    },
    focus,
    bestView(files, preferred) {
      return findView(files, preferred, 2.2, false) ?? preferred
    },
    mostExposedView(files, pad = 2.4) {
      let best: { view: View; exposed: number } = { view: 'anterior', exposed: -1 }
      for (const v of ['anterior', 'posterior', 'left', 'right', 'superior', 'inferior'] as View[]) {
        jumpTo(files, v, pad)
        const e = this.exposure({ t: files }).t.exposed
        if (e > best.exposed + 0.02) best = { view: v, exposed: e } // ties keep the earlier (more familiar) view
      }
      return best
    },
    visibleAnchors: anchors,
    pinAnchors(frame, groups, preferred) {
      // the standard view showing the most groups; anchors computed for that view's resting camera
      let best: { view: View; n: number } = { view: preferred, n: -1 }
      for (const v of [preferred, ...(['anterior', 'posterior', 'left', 'right'] as View[]).filter((x) => x !== preferred)]) {
        jumpTo(frame, v)
        const n = groupAnchors(groups, 0.03, 30, true).filter((a) => a.visible).length
        if (n > best.n) best = { view: v, n }
        if (n === groups.length) break
      }
      jumpTo(frame, best.view)
      return { view: best.view, anchors: groupAnchors(groups) }
    },
    exposure(groups, samples = 48) {
      // From the current camera: what fraction of each group's surface samples are directly visible,
      // and which structure hides the most of the rest. Purely geometric, from the model itself.
      scene.updateMatrixWorld(true)
      camera.updateMatrixWorld()
      const blockers = [...registry.current.values()].filter((m) => m.visible && m.userData.pickable)
      const camPos = camera.getWorldPosition(new THREE.Vector3())
      const groupOfFile = new Map<string, string>()
      for (const [g, files] of Object.entries(groups)) for (const f of files) groupOfFile.set(f, g)
      const out: Record<string, { exposed: number; occluder?: string; occludedBy: number }> = {}
      for (const [g, files] of Object.entries(groups)) {
        const meshes = files.map((f) => registry.current.get(f)).filter((m): m is THREE.Mesh => !!m)
        const total = meshes.reduce((a, m) => a + m.geometry.getAttribute('position').count, 0)
        let seen = 0
        let n = 0
        const blockedBy = new Map<string, number>()
        for (const mesh of meshes) {
          mesh.updateWorldMatrix(true, false)
          const pos = mesh.geometry.getAttribute('position')
          const k = Math.max(1, Math.round((samples * pos.count) / Math.max(1, total)))
          const step = Math.max(1, Math.floor(pos.count / k))
          for (let i = 0; i < pos.count; i += step) {
            const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld)
            const dir = v.clone().sub(camPos)
            const dist = dir.length()
            raycaster.set(camPos, dir.normalize())
            raycaster.far = dist + 0.002
            const hit = raycaster.intersectObjects(blockers, false)[0]
            n++
            const hf = hit?.object.userData.file as string | undefined
            if (!hit || (hf && groupOfFile.get(hf) === g)) seen++
            else if (hf) {
              const by = groupOfFile.get(hf) ?? MESHES[hf].structureId
              blockedBy.set(by, (blockedBy.get(by) ?? 0) + 1)
            }
          }
        }
        raycaster.far = Infinity
        const top = [...blockedBy.entries()].sort((a, b) => b[1] - a[1])[0]
        out[g] = { exposed: n ? seen / n : 0, occluder: top?.[0], occludedBy: top && n ? top[1] / n : 0 }
      }
      return out
    },
    reset: async (animate = true) => {
      const h = BOUNDS.max[1]
      await controls.current?.setLookAt(0, h * 0.5, (h * 0.56) / Math.tan((15 * Math.PI) / 180), 0, h * 0.5, 0, animate)
    },
  }))

  useEffect(() => {
    const h = BOUNDS.max[1]
    controls.current?.setLookAt(0, h * 0.5, (h * 0.56) / Math.tan((15 * Math.PI) / 180), 0, h * 0.5, 0, false)
    // test/debug hook (used by the e2e suite to verify geometry and camera)
    ;(window as any).__av = { camera, controls: controls.current, registry: registry.current, THREE }
  }, [])
  // Wheel/touchpad zoom. camera-controls' built-in handler is tuned for mouse wheels: a touchpad pinch
  // (ctrlKey wheel events with tiny deltas) becomes a weak FOV zoom and two-finger scrolls barely move.
  // We handle it ourselves with an exponential dolly; a mouse notch (deltaY≈100) feels exactly as before.
  const { gl } = useThree()
  useEffect(() => {
    const c = controls.current
    const el = gl.domElement
    if (!c) return
    const prevWheel = c.mouseButtons.wheel
    c.mouseButtons.wheel = 0 // ACTION.NONE
    const K = 0.01026 // ln(zoom factor) per deltaY unit — matches the old mouse-wheel feel
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      let dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY
      // Touchpad input: pinch (ctrlKey) or small continuous scroll deltas (a mouse notch is ≥ ~100).
      if (e.ctrlKey) dy *= 4
      else if (Math.abs(dy) < 60) dy *= 3
      const lnScale = Math.max(-1.2, Math.min(1.2, dy * K))
      const end = (c as any)._sphericalEnd?.radius ?? c.distance
      c.dollyTo(Math.min(6, Math.max(0.05, end * Math.exp(lnScale))), true)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      c.mouseButtons.wheel = prevWheel
    }
  }, [gl])
  void scene
  return <CameraControls ref={controls} makeDefault minDistance={0.05} maxDistance={6} dollySpeed={0.6} smoothTime={0.35} />
}

export const Viewer = forwardRef<ViewerHandle, Props>(function Viewer(props, ref) {
  const registry = useRef(new Map<string, THREE.Mesh>())
  const [ready, setReady] = useState(false)
  // Lazy bundles: once requested they stay loaded (cheap to keep, slow to re-fetch).
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set())
  const [requested, setRequested] = useState<string[]>([])
  const want = (props.systems ?? []).map((s) => SYSTEM_BY_ID[s].bundle)
  const wantKey = want.join(',')
  useEffect(() => {
    setRequested((r) => (want.every((b) => r.includes(b)) ? r : [...new Set([...r, ...want])]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantKey])
  const onLoaded = useCallback((b: string) => setLoaded((l) => (l.has(b) ? l : new Set([...l, b]))), [])
  const waiting = [...new Set([...EAGER_BUNDLES, ...want])].filter((b) => !loaded.has(b))
  const pending = useRef<() => boolean>(() => true)
  pending.current = () => waiting.length > 0
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {!ready && <div className="loading">Loading 3D anatomy…</div>}
      {ready && waiting.length > 0 && (
        <div className="loading small" style={{ top: 'auto', bottom: 16 }}>
          Loading {waiting.map((b) => SYSTEMS.find((s) => s.bundle === b)?.label.toLowerCase()).join(', ')}…
        </div>
      )}
      <Canvas camera={{ fov: 30, near: 0.01, far: 50 }} dpr={[1, 1.5]} gl={{ antialias: true }} onCreated={() => undefined}>
        <color attach="background" args={['#14161a']} />
        <hemisphereLight args={['#ffffff', '#3a3f4a', 0.9]} />
        <directionalLight position={[2, 4, 3]} intensity={1.6} />
        <directionalLight position={[-3, 2, -2]} intensity={0.7} />
        <directionalLight position={[0, -3, 1]} intensity={0.25} />
        <Suspense fallback={null}>
          <Models {...props} registry={registry} bundles={requested} onLoaded={onLoaded} />
          <ReadySignal onReady={() => setReady(true)} />
        </Suspense>
        <Rig handleRef={ref} registry={registry} pending={pending} />
        {props.pins?.map((p) => (
          <Html key={p.id} position={p.position} zIndexRange={[30, 10]} style={{ pointerEvents: 'none' }}>
            {p.content}
          </Html>
        ))}
        {props.children}
        <Orientation />
      </Canvas>
      <div className="gizmo" id="orient" />
    </div>
  )
})

/** Live patient-orientation readout (accuracy aid: always know which side is the patient's left). */
function Orientation() {
  const last = useRef(0)
  useFrame(({ camera, clock }) => {
    if (clock.elapsedTime - last.current < 0.2) return
    last.current = clock.elapsedTime
    const el = document.getElementById('orient')
    if (!el) return
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
    const fwd = new THREE.Vector3()
    camera.getWorldDirection(fwd)
    const facing =
      Math.abs(fwd.y) > 0.75
        ? fwd.y < 0
          ? 'Looking down (superior view)'
          : 'Looking up (inferior view)'
        : Math.abs(fwd.z) >= Math.abs(fwd.x)
          ? fwd.z < 0
            ? 'Anterior view (facing the patient)'
            : 'Posterior view (behind the patient)'
          : fwd.x < 0
            ? "Lateral view of the patient's LEFT side"
            : "Lateral view of the patient's RIGHT side"
    const lr =
      right.x > 0.35
        ? "Patient's LEFT is on your right"
        : right.x < -0.35
          ? "Patient's LEFT is on your left"
          : right.z > 0
            ? 'Anterior is on your right'
            : 'Anterior is on your left'
    el.innerHTML = '<b>' + facing + '</b><br/>' + lr
  })
  return null
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady])
  return null
}

export const VIEW_LABEL: Record<View, string> = {
  anterior: 'Anterior view',
  posterior: 'Posterior view',
  left: 'Left lateral view',
  right: 'Right lateral view',
  superior: 'Superior view',
  inferior: 'Inferior view'
}
