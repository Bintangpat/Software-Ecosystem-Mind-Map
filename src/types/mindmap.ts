export type NodeLevel = 0 | 1 | 2 | 3

export type LayoutMode = 'radial' | 'bilateral'

export type ToolMode = 'select' | 'pan'

export type BranchColorId =
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'cyan'
  | 'rose'
  | 'teal'
  | 'fuchsia'
  | 'indigo'
  | 'orange'

export type BranchIconKey =
  | 'layout'
  | 'server'
  | 'smartphone'
  | 'database'
  | 'cloud'
  | 'container'
  | 'brain'
  | 'sparkles'
  | 'code'
  | 'cpu'

export interface BranchPalette {
  id: BranchColorId
  name: string
  primary: string       // Solid hub fill & strong stroke
  primaryHover: string  // Hover shade
  surface: string       // Soft subcategory fill
  surfaceAlt: string    // Subtle sector wash
  border: string        // Subcategory / leaf border
  borderStrong: string  // Selected / active border
  text: string          // Dark accessible text on surface
  badgeBg: string       // Count pill on subcategory
}

export interface MindMapNode {
  id: string
  label: string
  level: NodeLevel
  parentId: string | null
  branchId: string // 'root' for root, or primary branch id
  colorId: BranchColorId
  order: number
  branchNumber?: number
  iconKey?: BranchIconKey
  subtitle?: string
  // World coordinates (center of node)
  x: number
  y: number
  width: number
  height: number
  angle: number // Radial angle in radians
  collapsed: boolean
  manuallyMoved?: boolean
}

export interface RadialSectorMeta {
  branchId: string
  colorId: BranchColorId
  label: string
  startAngle: number
  endAngle: number
  midAngle: number
}

export interface LayoutResult {
  nodes: Record<string, MindMapNode>
  sectors: RadialSectorMeta[]
  rings: [number, number, number] // R1, R2, R3
  bounds: {
    minX: number
    maxX: number
    minY: number
    maxY: number
    width: number
    height: number
  }
}

export interface Viewport {
  x: number // Screen-space translation X
  y: number // Screen-space translation Y
  zoom: number
}
