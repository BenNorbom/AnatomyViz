declare module 'virtual:anatomy-colors' {
  export const SYSTEMS: readonly { id: 'bone' | 'muscle' | 'organ' | 'artery' | 'vein' | 'nerve' | 'cns' | 'connective'; label: string; bundle: string; color: string; roughness: number }[]
  /** mesh file name -> hex, only for meshes whose colour differs from their system colour */
  export const TINTS: Record<string, string>
  export const ATTRIBUTION: string
}
