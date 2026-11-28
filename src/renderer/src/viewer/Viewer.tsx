import { forwardRef, Suspense, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { CameraControls, Html, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { BOUNDS, MESHES, bboxOf, type MeshInfo, type V3 } from '../data/catalog'
import type { View } from '@shared/curriculum'

export type StyleMode = 'normal' | 'dim' | 'ghost' | 'highlight' | 'select' | 'good' | 'bad' | 'hidden'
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
  reset(animate?: boolean): Promise<void>
  /** a point on each target mesh that is visible from the current camera (falls back to the stored anchor) */
  visibleAnchors(files: string[], minSep?: number): Record<string, { pos: V3; visible: boolean }>
}

interface Props {
  styleFn: StyleFn
  styleKey: string | number
  onPick?: (file: string | null) => void
  onHover?: (file: string | null) => void
  pins?: Pin[]
  children?: ReactNode
}

const COLORS = {
  bone: new THREE.Color('#e6dcc4'),
  muscle: new THREE.Color('#a9473d'),
  highlight: new THREE.Color('#ffc93c'),
  select: new THREE.Color('#5aa9ff'),
  good: new THREE.Color('#3ecf8e'),
  bad: new THREE.Color('#ff6b6b'),
  gray: new THREE.Color('#6d717a')
}

const VIEW_DIR: Record<View, V3> = {
  anterior: [0, 0.05, 1],
  posterior: [0, 0.05, -1],
  left: [1, 0.05, 0], // patient's left side faces +X
  right: [-1, 0.05, 0],
  superior: [0, 1, 0.25],
  inferior: [0, -1, 0.25]
}

function Models({ styleFn, styleKey, onPick, onHover, registry }: Props & { registry: React.MutableRefObject<Map<string, THREE.Mesh>> }) {
  const bones = useGLTF('./models/bones.glb', false, true)
  const muscles = useGLTF('./models/muscles.glb', false, true)
  const hovered = useRef<string | null>(null)

  useMemo(() => {
    for (const g of [bones.scene, muscles.scene]) {
      g.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        const file = mesh.name || mesh.parent?.name || ''
        const info = MESHES[file]
        if (!info) return
        mesh.userData.file = file
        mesh.material = new THREE.MeshStandardMaterial({
          color: info.system === 'bone' ? COLORS.bone : COLORS.muscle,
          roughness: info.system === 'bone' ? 0.75 : 0.6,
          metalness: 0,
          side: THREE.DoubleSide
        })
        registry.current.set(file, mesh)
      })
    }
  }, [bones.scene, muscles.scene, registry])

  useLayoutEffect(() => {
    for (const [file, mesh] of registry.current) {
      const info = MESHES[file]
      const mode = styleFn(file, info)
      const mat = mesh.material as THREE.MeshStandardMaterial
      const base = info.system === 'bone' ? COLORS.bone : COLORS.muscle
      mesh.visible = mode !== 'hidden'
      mesh.userData.pickable = mode !== 'hidden' && mode !== 'ghost'
      mat.transparent = mode === 'ghost'
      mat.opacity = mode === 'ghost' ? 0.1 : 1
      mat.depthWrite = mode !== 'ghost'
      mat.emissive.setRGB(0, 0, 0)
      switch (mode) {
        case 'dim':
          mat.color.copy(base).lerp(COLORS.gray, 0.55)
          break
        case 'highlight':
          mat.color.copy(COLORS.highlight)
          mat.emissive.copy(COLORS.highlight).multiplyScalar(0.25)
          break
        case 'select':
          mat.color.copy(COLORS.select)
          mat.emissive.copy(COLORS.select).multiplyScalar(0.2)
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
      mesh.userData.baseEmissive = mat.emissive.clone()
    }
    hovered.current = null
  }, [styleFn, styleKey, registry])

  const pickFrom = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const hit = e.intersections.find((i) => i.object.visible && i.object.userData.pickable)
    return (hit?.object.userData.file as string | undefined) ?? null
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
      onPointerMove={(e) => {
        if (!onHover) return
        e.stopPropagation()
        setHover(pickFrom(e))
      }}
      onPointerOut={() => onHover && setHover(null)}
      onClick={(e) => {
        if (!onPick || e.delta > 5) return
        e.stopPropagation()
        onPick(pickFrom(e))
      }}
    >
      <primitive object={bones.scene} />
      <primitive object={muscles.scene} />
    </group>
  )
}

function Rig({ handleRef, registry }: { handleRef: React.Ref<ViewerHandle>; registry: React.MutableRefObject<Map<string, THREE.Mesh>> }) {
  const controls = useRef<CameraControls>(null)
  const { camera, scene } = useThree()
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

  /** visible anchor per file; anchors in one call keep >= minSep metres apart so pins never overlap */
  const anchors = (files: string[], minSep = 0.03) => {
      const out: Record<string, { pos: V3; visible: boolean }> = {}
      const chosen: THREE.Vector3[] = []
      const blockers = [...registry.current.values()].filter((m) => m.visible && m.userData.pickable)
      const camPos = camera.getWorldPosition(new THREE.Vector3())
      for (const file of files) {
        const info = MESHES[file]
        out[file] = { pos: info.anchor, visible: false }
        const mesh = registry.current.get(file)
        if (!mesh) continue
        const pos = mesh.geometry.getAttribute('position')
        mesh.updateWorldMatrix(true, false)
        const centroid = new THREE.Vector3(...info.centroid)
        const cand: { v: THREE.Vector3; d: number }[] = []
        const step = Math.max(1, Math.floor(pos.count / 400))
        for (let i = 0; i < pos.count; i += step) {
          const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld)
          cand.push({ v, d: v.distanceToSquared(centroid) })
        }
        cand.sort((a, b) => a.d - b.d)
        for (const { v } of cand.slice(0, 160)) {
          if (chosen.some((c) => c.distanceTo(v) < minSep)) continue
          raycaster.set(camPos, v.clone().sub(camPos).normalize())
          const hit = raycaster.intersectObjects(blockers, false)[0]
          if (hit && hit.object === mesh) {
            out[file] = { pos: [hit.point.x, hit.point.y, hit.point.z], visible: true }
            chosen.push(hit.point.clone())
            break
          }
        }
      }
      return out
  }

  ;(window as any).__avView = { anchors, focus, controls }
  useImperativeHandle(handleRef, () => ({
    whenReady: async () => {
      for (let i = 0; i < 600 && !(controls.current && registry.current.size > 0); i++) await new Promise((r) => setTimeout(r, 50))
      await new Promise((r) => setTimeout(r, 50))
    },
    focus,
    bestView(files, preferred) {
      const c = controls.current
      if (!c) return preferred
      const order: View[] = [preferred, ...(['anterior', 'posterior', 'left', 'right', 'superior', 'inferior'] as View[]).filter((v) => v !== preferred)]
      const big = files.slice().sort((a, b) => MESHES[b].nv - MESHES[a].nv)[0]
      for (const v of order) {
        focus(files, v, false, 2.2)
        c.update(0)
        camera.updateMatrixWorld()
        if (anchors([big])[big].visible) return v
      }
      return preferred
    },
    visibleAnchors: anchors,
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
  void scene
  return <CameraControls ref={controls} makeDefault minDistance={0.05} maxDistance={6} dollySpeed={0.6} smoothTime={0.35} />
}

export const Viewer = forwardRef<ViewerHandle, Props>(function Viewer(props, ref) {
  const registry = useRef(new Map<string, THREE.Mesh>())
  const [ready, setReady] = useState(false)
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {!ready && <div className="loading">Loading 3D anatomy…</div>}
      <Canvas camera={{ fov: 30, near: 0.01, far: 50 }} dpr={[1, 2]} gl={{ antialias: true }} onCreated={() => undefined}>
        <color attach="background" args={['#14161a']} />
        <hemisphereLight args={['#ffffff', '#3a3f4a', 0.9]} />
        <directionalLight position={[2, 4, 3]} intensity={1.6} />
        <directionalLight position={[-3, 2, -2]} intensity={0.7} />
        <directionalLight position={[0, -3, 1]} intensity={0.25} />
        <Suspense fallback={null}>
          <Models {...props} registry={registry} />
          <ReadySignal onReady={() => setReady(true)} />
        </Suspense>
        <Rig handleRef={ref} registry={registry} />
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
