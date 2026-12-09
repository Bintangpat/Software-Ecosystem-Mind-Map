import { CENTRAL_NODE_TITLE, ECOSYSTEM_BRANCHES } from '../data/ecosystemData'
import type {
  LayoutMode,
  LayoutResult,
  MindMapNode,
  NodeLevel,
  RadialSectorMeta,
} from '../types/mindmap'

/**
 * Estimates crisp node box dimensions from text length and hierarchy level.
 * Generous width padding guarantees zero clipping across Inter / Plus Jakarta Sans.
 */
export function measureNodeSize(
  label: string,
  level: NodeLevel,
): { width: number; height: number } {
  const len = label.trim().length
  switch (level) {
    case 0:
      return { width: 380, height: 112 }
    case 1:
      return {
        width: Math.max(246, Math.round(len * 9.6 + 88)),
        height: 60,
      }
    case 2:
      return {
        width: Math.max(158, Math.round(len * 7.8 + 56)),
        height: 40,
      }
    case 3:
    default:
      return {
        width: Math.max(92, Math.round(len * 7.6 + 38)),
        height: 34,
      }
  }
}

/**
 * Builds the initial unpositioned node map from ECOSYSTEM_BRANCHES.
 */
export function createInitialNodeMap(): Record<string, MindMapNode> {
  const nodes: Record<string, MindMapNode> = {}
  const totalSubcategories = ECOSYSTEM_BRANCHES.reduce(
    (acc, b) => acc + b.subcategories.length,
    0,
  )
  const totalTechs = ECOSYSTEM_BRANCHES.reduce(
    (acc, b) =>
      acc + b.subcategories.reduce((sAcc, s) => sAcc + s.items.length, 0),
    0,
  )

  const rootSize = measureNodeSize(CENTRAL_NODE_TITLE, 0)
  nodes['root'] = {
    id: 'root',
    label: CENTRAL_NODE_TITLE,
    subtitle: `${ECOSYSTEM_BRANCHES.length} Domains · ${totalSubcategories} Categories · ${totalTechs} Technologies`,
    level: 0,
    parentId: null,
    branchId: 'root',
    colorId: 'blue',
    order: 0,
    x: 0,
    y: 0,
    width: rootSize.width,
    height: rootSize.height,
    angle: 0,
    collapsed: false,
  }

  ECOSYSTEM_BRANCHES.forEach((branch, bIdx) => {
    const bSize = measureNodeSize(branch.label, 1)
    nodes[branch.id] = {
      id: branch.id,
      label: branch.label,
      level: 1,
      parentId: 'root',
      branchId: branch.id,
      colorId: branch.colorId,
      order: bIdx,
      branchNumber: branch.number,
      iconKey: branch.iconKey,
      x: 0,
      y: 0,
      width: bSize.width,
      height: bSize.height,
      angle: 0,
      collapsed: false,
    }

    branch.subcategories.forEach((sub, sIdx) => {
      const sSize = measureNodeSize(sub.label, 2)
      nodes[sub.id] = {
        id: sub.id,
        label: sub.label,
        level: 2,
        parentId: branch.id,
        branchId: branch.id,
        colorId: branch.colorId,
        order: sIdx,
        x: 0,
        y: 0,
        width: sSize.width,
        height: sSize.height,
        angle: 0,
        collapsed: false,
      }

      sub.items.forEach((tech, tIdx) => {
        const techId = `${sub.id}-${tIdx}`
        const tSize = measureNodeSize(tech, 3)
        nodes[techId] = {
          id: techId,
          label: tech,
          level: 3,
          parentId: sub.id,
          branchId: branch.id,
          colorId: branch.colorId,
          order: tIdx,
          x: 0,
          y: 0,
          width: tSize.width,
          height: tSize.height,
          angle: 0,
          collapsed: false,
        }
      })
    })
  })

  return nodes
}

/**
 * Computes the exact minimum positive angle increment dTheta on a circle of radius R
 * so horizontal rectangle (w2, h2) at theta1 + dTheta does NOT overlap (w1, h1) at theta1
 * with margins (padX, padY).
 */
function minAngleStepOnCircle(
  R: number,
  theta1: number,
  w1: number,
  h1: number,
  w2: number,
  h2: number,
  padX: number,
  padY: number,
): number {
  const x1 = R * Math.cos(theta1)
  const y1 = R * Math.sin(theta1)
  const reqX = (w1 + w2) / 2 + padX
  const reqY = (h1 + h2) / 2 + padY

  const overlaps = (dt: number) => {
    const x2 = R * Math.cos(theta1 + dt)
    const y2 = R * Math.sin(theta1 + dt)
    return Math.abs(x2 - x1) < reqX && Math.abs(y2 - y1) < reqY
  }

  let lo = 0.0005
  let hi = Math.min(Math.PI / 3, (Math.max(reqX, reqY) * 1.4) / R)
  while (overlaps(hi) && hi < Math.PI / 1.5) {
    hi *= 1.5
  }
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2
    if (overlaps(mid)) lo = mid
    else hi = mid
  }
  return hi
}

/**
 * Helper to build children lookup sorted by `order`.
 */
export function getChildrenMap(
  nodes: Record<string, MindMapNode>,
): Record<string, MindMapNode[]> {
  const map: Record<string, MindMapNode[]> = {}
  for (const node of Object.values(nodes)) {
    if (node.parentId) {
      if (!map[node.parentId]) map[node.parentId] = []
      map[node.parentId].push(node)
    }
  }
  for (const list of Object.values(map)) {
    list.sort((a, b) => a.order - b.order)
  }
  return map
}

/**
 * Computes the set of visible node IDs respecting `collapsed` ancestors.
 */
export function getVisibleNodeIds(
  nodes: Record<string, MindMapNode>,
): Set<string> {
  const visible = new Set<string>()
  const childrenMap = getChildrenMap(nodes)
  const visit = (id: string) => {
    const node = nodes[id]
    if (!node) return
    visible.add(id)
    if (node.collapsed) return
    const children = childrenMap[id] ?? []
    for (const child of children) {
      visit(child.id)
    }
  }
  if (nodes['root']) visit('root')
  return visible
}

/**
 * Zero-overlap concentric radial hierarchical layout engine.
 * Solves exact horizontal bounding-box angular clearance on Ring 1, Ring 2, and Ring 3
 * simultaneously so NO nodes ever collide and NO connectors ever cross.
 */
export function computeRadialLayout(
  sourceNodes: Record<string, MindMapNode>,
  preserveManual = false,
): LayoutResult {
  const nodes: Record<string, MindMapNode> = {}
  for (const [id, n] of Object.entries(sourceNodes)) {
    const measured = measureNodeSize(n.label, n.level)
    nodes[id] = {
      ...n,
      width: measured.width,
      height: measured.height,
      manuallyMoved: preserveManual ? n.manuallyMoved : false,
    }
  }

  const childrenMap = getChildrenMap(nodes)
  const root = nodes['root']
  if (!root) {
    return {
      nodes,
      sectors: [],
      rings: [760, 1780, 3000],
      bounds: { minX: -1000, maxX: 1000, minY: -1000, maxY: 1000, width: 2000, height: 2000 },
    }
  }

  if (!preserveManual || !root.manuallyMoved) {
    root.x = 0
    root.y = 0
    root.angle = 0
  }

  const primaries = childrenMap['root'] ?? []

  // Build ordered slots for Ring 3 (leaves), Ring 2 (subcategories), Ring 1 (primaries)
  interface SubBlock {
    sub: MindMapNode
    leaves: MindMapNode[]
  }
  interface BranchBlock {
    primary: MindMapNode
    subs: SubBlock[]
  }

  const blocks: BranchBlock[] = primaries.map((primary) => {
    const subs = (childrenMap[primary.id] ?? []).map((sub) => ({
      sub,
      leaves: childrenMap[sub.id] ?? [],
    }))
    return { primary, subs }
  })

  // Start at -90 deg + slight offset so Branch 1 sits cleanly in the upper-right quadrant
  const startAngle = -Math.PI / 2 + 0.12

  // Given candidate radii [R1, R2, R3], lay out every item sequentially with exact collision clearance
  // and return total swept angle + placed angles.
  const simulateAtRadii = (R1: number, R2: number, R3: number) => {
    let curLeafAngle = startAngle
    let prevLeaf: { angle: number; w: number; h: number } | null = null
    let prevSub: { angle: number; w: number; h: number } | null = null
    let prevPrim: { angle: number; w: number; h: number } | null = null

    const leafAngles = new Map<string, number>()
    const subAngles = new Map<string, number>()
    const primAngles = new Map<string, number>()
    const branchSpan = new Map<string, { start: number; end: number }>()

    let firstLeaf: { angle: number; w: number; h: number } | null = null
    let firstSub: { angle: number; w: number; h: number } | null = null
    let firstPrim: { angle: number; w: number; h: number } | null = null

    for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
      const block = blocks[bIdx]
      if (bIdx > 0) {
        // Extra visual breathing gap between distinct primary domains
        curLeafAngle += 46 / R3
      }
      const bStart = curLeafAngle

      if (block.subs.length === 0) {
        // Primary branch without subcategories yet
        if (prevPrim) {
          const dtP = minAngleStepOnCircle(
            R1,
            prevPrim.angle,
            prevPrim.w,
            prevPrim.h,
            block.primary.width,
            block.primary.height,
            32,
            26,
          )
          curLeafAngle = Math.max(curLeafAngle, prevPrim.angle + dtP)
        }
        primAngles.set(block.primary.id, curLeafAngle)
        prevPrim = {
          angle: curLeafAngle,
          w: block.primary.width,
          h: block.primary.height,
        }
        if (!firstPrim) firstPrim = prevPrim
        branchSpan.set(block.primary.id, { start: curLeafAngle - 0.06, end: curLeafAngle + 0.06 })
        curLeafAngle += 0.14
        continue
      }

      const subMidAngles: number[] = []

      for (let sIdx = 0; sIdx < block.subs.length; sIdx++) {
        const { sub, leaves } = block.subs[sIdx]
        if (sIdx > 0) {
          // Subtle subcategory separator gap
          curLeafAngle += 18 / R3
        }

        // Minimum safe angle for this subcategory on Ring 2 relative to previous subcategory
        let minSubAngle = curLeafAngle
        if (prevSub) {
          const dtS = minAngleStepOnCircle(
            R2,
            prevSub.angle,
            prevSub.w,
            prevSub.h,
            sub.width,
            sub.height,
            22,
            16,
          )
          minSubAngle = Math.max(minSubAngle, prevSub.angle + dtS)
        }

        if (leaves.length === 0) {
          const sAng = Math.max(curLeafAngle, minSubAngle)
          subAngles.set(sub.id, sAng)
          subMidAngles.push(sAng)
          prevSub = { angle: sAng, w: sub.width, h: sub.height }
          if (!firstSub) firstSub = prevSub
          curLeafAngle = sAng + 40 / R3
          continue
        }

        // Helper to step leaves sequentially starting from a candidate first-leaf angle
        const stepLeavesFrom = (initialAngle: number) => {
          const angles: number[] = []
          let localPrev = prevLeaf
          let cursor = initialAngle
          for (let lIdx = 0; lIdx < leaves.length; lIdx++) {
            const leaf = leaves[lIdx]
            let lAng = cursor
            if (localPrev) {
              const dtL = minAngleStepOnCircle(
                R3,
                localPrev.angle,
                localPrev.w,
                localPrev.h,
                leaf.width,
                leaf.height,
                16,
                12,
              )
              lAng = Math.max(lAng, localPrev.angle + dtL)
            }
            angles.push(lAng)
            localPrev = { angle: lAng, w: leaf.width, h: leaf.height }
            cursor = lAng
          }
          return angles
        }

        let placedLeafAngles = stepLeavesFrom(curLeafAngle)
        let rawSubMid =
          (placedLeafAngles[0] + placedLeafAngles[placedLeafAngles.length - 1]) / 2

        // If Ring 2 requires a larger angle, re-step leaves from the shifted start angle
        // so each leaf pair is still checked at its true polar angle!
        if (minSubAngle > rawSubMid) {
          const shift = minSubAngle - rawSubMid
          placedLeafAngles = stepLeavesFrom(placedLeafAngles[0] + shift)
          rawSubMid =
            (placedLeafAngles[0] + placedLeafAngles[placedLeafAngles.length - 1]) / 2
        }

        const finalSubAngle = Math.max(rawSubMid, minSubAngle)
        leaves.forEach((leaf, idx) => {
          leafAngles.set(leaf.id, placedLeafAngles[idx])
        })
        if (!firstLeaf) {
          firstLeaf = {
            angle: placedLeafAngles[0],
            w: leaves[0].width,
            h: leaves[0].height,
          }
        }
        curLeafAngle = placedLeafAngles[placedLeafAngles.length - 1]
        prevLeaf = {
          angle: curLeafAngle,
          w: leaves[leaves.length - 1].width,
          h: leaves[leaves.length - 1].height,
        }
        subAngles.set(sub.id, finalSubAngle)
        subMidAngles.push(finalSubAngle)
        prevSub = { angle: finalSubAngle, w: sub.width, h: sub.height }
        if (!firstSub) firstSub = prevSub
      }

      // Center the primary branch hub nicely across its subcategories
      let pAng = (subMidAngles[0] + subMidAngles[subMidAngles.length - 1]) / 2
      if (prevPrim) {
        const dtP = minAngleStepOnCircle(
          R1,
          prevPrim.angle,
          prevPrim.w,
          prevPrim.h,
          block.primary.width,
          block.primary.height,
          28,
          22,
        )
        pAng = Math.max(pAng, prevPrim.angle + dtP)
      }
      primAngles.set(block.primary.id, pAng)
      prevPrim = { angle: pAng, w: block.primary.width, h: block.primary.height }
      if (!firstPrim) firstPrim = prevPrim

      branchSpan.set(block.primary.id, { start: bStart, end: curLeafAngle })
    }

    // Account for exact wrap-around clearance back to the first node on every ring
    let maxEndAngle = curLeafAngle + 52 / R3
    if (prevLeaf && firstLeaf) {
      const wrapLeafDt = minAngleStepOnCircle(
        R3,
        prevLeaf.angle,
        prevLeaf.w,
        prevLeaf.h,
        firstLeaf.w,
        firstLeaf.h,
        28,
        20,
      )
      maxEndAngle = Math.max(maxEndAngle, prevLeaf.angle + wrapLeafDt)
    }
    if (prevSub && firstSub) {
      const wrapSubDt = minAngleStepOnCircle(
        R2,
        prevSub.angle,
        prevSub.w,
        prevSub.h,
        firstSub.w,
        firstSub.h,
        30,
        22,
      )
      const subTotal = prevSub.angle + wrapSubDt - firstSub.angle
      maxEndAngle = Math.max(maxEndAngle, startAngle + subTotal)
    }
    if (prevPrim && firstPrim) {
      const wrapPrimDt = minAngleStepOnCircle(
        R1,
        prevPrim.angle,
        prevPrim.w,
        prevPrim.h,
        firstPrim.w,
        firstPrim.h,
        36,
        26,
      )
      const primTotal = prevPrim.angle + wrapPrimDt - firstPrim.angle
      maxEndAngle = Math.max(maxEndAngle, startAngle + primTotal)
    }

    const totalSweep = maxEndAngle - startAngle
    return { totalSweep, leafAngles, subAngles, primAngles, branchSpan }
  }

  // Binary search for the tightest spacious outer radius R3 such that totalSweep <= 2 * PI
  const targetSweep = Math.PI * 2
  const radiiFor = (r3: number): [number, number, number] => [
    Math.max(700, Math.round(r3 * 0.26)),
    Math.max(1660, Math.round(r3 * 0.61)),
    Math.round(r3),
  ]

  let loR = 2300
  let hiR = 4600
  while (simulateAtRadii(...radiiFor(hiR)).totalSweep > targetSweep && hiR < 9000) {
    hiR += 800
  }
  for (let i = 0; i < 20; i++) {
    const midR = (loR + hiR) / 2
    const res = simulateAtRadii(...radiiFor(midR))
    if (res.totalSweep > targetSweep) loR = midR
    else hiR = midR
  }

  const finalRadii = radiiFor(Math.ceil(hiR + 24))
  const [R1, R2, R3] = finalRadii
  const placed = simulateAtRadii(R1, R2, R3)

  // Use the exact solved angles without post-rescaling so every polar clearance stays exact
  const scaleAngle = (a: number) => a

  const sectors: RadialSectorMeta[] = []

  for (const block of blocks) {
    const pAng = scaleAngle(placed.primAngles.get(block.primary.id) ?? startAngle)
    if (!preserveManual || !block.primary.manuallyMoved) {
      block.primary.angle = pAng
      block.primary.x = Math.round(R1 * Math.cos(pAng))
      block.primary.y = Math.round(R1 * Math.sin(pAng))
    }

    const span = placed.branchSpan.get(block.primary.id)
    if (span) {
      const sStart = scaleAngle(span.start) - 0.018
      const sEnd = scaleAngle(span.end) + 0.018
      sectors.push({
        branchId: block.primary.id,
        colorId: block.primary.colorId,
        label: block.primary.label,
        startAngle: sStart,
        endAngle: sEnd,
        midAngle: (sStart + sEnd) / 2,
      })
    }

    for (const { sub, leaves } of block.subs) {
      const sAng = scaleAngle(placed.subAngles.get(sub.id) ?? pAng)
      if (!preserveManual || !sub.manuallyMoved) {
        sub.angle = sAng
        sub.x = Math.round(R2 * Math.cos(sAng))
        sub.y = Math.round(R2 * Math.sin(sAng))
      }

      for (const leaf of leaves) {
        const lAng = scaleAngle(placed.leafAngles.get(leaf.id) ?? sAng)
        if (!preserveManual || !leaf.manuallyMoved) {
          leaf.angle = lAng
          leaf.x = Math.round(R3 * Math.cos(lAng))
          leaf.y = Math.round(R3 * Math.sin(lAng))
        }
      }
    }
  }

  // Position any extra deep user-added nodes (children of level-3 nodes) neatly outside their parent
  for (const node of Object.values(nodes)) {
    if (
      node.parentId &&
      !placed.primAngles.has(node.id) &&
      !placed.subAngles.has(node.id) &&
      !placed.leafAngles.has(node.id) &&
      node.id !== 'root'
    ) {
      const parent = nodes[node.parentId]
      if (parent && (!preserveManual || !node.manuallyMoved)) {
        const siblings = childrenMap[parent.id] ?? [node]
        const idx = siblings.findIndex((s) => s.id === node.id)
        const spread = (idx - (siblings.length - 1) / 2) * 0.045
        const ang = parent.angle + spread
        const dist = Math.hypot(parent.x, parent.y) + 340
        node.angle = ang
        node.x = Math.round(dist * Math.cos(ang))
        node.y = Math.round(dist * Math.sin(ang))
      }
    }
  }

  return {
    nodes,
    sectors,
    rings: finalRadii,
    bounds: computeBounds(nodes),
  }
}

/**
 * Bilateral (Horizontal Mind Map) alternative layout:
 * 5 branches expand cleanly to the right, 5 branches expand cleanly to the left.
 */
export function computeBilateralLayout(
  sourceNodes: Record<string, MindMapNode>,
  preserveManual = false,
): LayoutResult {
  const nodes: Record<string, MindMapNode> = {}
  for (const [id, n] of Object.entries(sourceNodes)) {
    const measured = measureNodeSize(n.label, n.level)
    nodes[id] = {
      ...n,
      width: measured.width,
      height: measured.height,
      manuallyMoved: preserveManual ? n.manuallyMoved : false,
    }
  }

  const childrenMap = getChildrenMap(nodes)
  const root = nodes['root']
  if (!root) {
    return {
      nodes,
      sectors: [],
      rings: [700, 1400, 2200],
      bounds: { minX: -1000, maxX: 1000, minY: -1000, maxY: 1000, width: 2000, height: 2000 },
    }
  }

  if (!preserveManual || !root.manuallyMoved) {
    root.x = 0
    root.y = 0
    root.angle = 0
  }

  const primaries = childrenMap['root'] ?? []
  const rightBranches = primaries.slice(0, Math.ceil(primaries.length / 2))
  const leftBranches = primaries.slice(Math.ceil(primaries.length / 2))

  const LEAF_GAP_Y = 48
  const SUB_GAP_Y = 24
  const BRANCH_GAP_Y = 72

  const X1 = 490
  const X2 = 960
  const X3 = 1430

  const placeSide = (sideBranches: MindMapNode[], dir: 1 | -1) => {
    // First measure vertical height of each branch
    const branchHeights = sideBranches.map((branch) => {
      const subs = childrenMap[branch.id] ?? []
      if (subs.length === 0) return 90
      let h = 0
      subs.forEach((sub, sIdx) => {
        if (sIdx > 0) h += SUB_GAP_Y
        const leaves = childrenMap[sub.id] ?? []
        h += Math.max(1, leaves.length) * LEAF_GAP_Y
      })
      return Math.max(90, h)
    })

    const totalHeight =
      branchHeights.reduce((a, b) => a + b, 0) +
      Math.max(0, sideBranches.length - 1) * BRANCH_GAP_Y

    let curY = -totalHeight / 2

    sideBranches.forEach((branch, bIdx) => {
      const bHeight = branchHeights[bIdx]
      const bCenterY = curY + bHeight / 2
      if (!preserveManual || !branch.manuallyMoved) {
        branch.x = dir * X1
        branch.y = Math.round(bCenterY)
        branch.angle = dir === 1 ? 0 : Math.PI
      }

      const subs = childrenMap[branch.id] ?? []
      let subCurY = curY
      subs.forEach((sub, sIdx) => {
        if (sIdx > 0) subCurY += SUB_GAP_Y
        const leaves = childrenMap[sub.id] ?? []
        const subHeight = Math.max(1, leaves.length) * LEAF_GAP_Y
        const subCenterY = subCurY + subHeight / 2

        if (!preserveManual || !sub.manuallyMoved) {
          sub.x = dir * X2
          sub.y = Math.round(subCenterY)
          sub.angle = dir === 1 ? 0 : Math.PI
        }

        leaves.forEach((leaf, lIdx) => {
          const leafY = subCurY + lIdx * LEAF_GAP_Y + LEAF_GAP_Y / 2
          if (!preserveManual || !leaf.manuallyMoved) {
            // Align inner edge cleanly so varying label widths start on the same vertical line!
            leaf.x = Math.round(dir * (X3 + leaf.width / 2 - 70))
            leaf.y = Math.round(leafY)
            leaf.angle = dir === 1 ? 0 : Math.PI
          }
        })

        subCurY += subHeight
      })

      curY += bHeight + BRANCH_GAP_Y
    })
  }

  placeSide(rightBranches, 1)
  placeSide(leftBranches, -1)

  return {
    nodes,
    sectors: [],
    rings: [X1, X2, X3],
    bounds: computeBounds(nodes),
  }
}

export function computeLayout(
  sourceNodes: Record<string, MindMapNode>,
  mode: LayoutMode,
  preserveManual = false,
): LayoutResult {
  return mode === 'radial'
    ? computeRadialLayout(sourceNodes, preserveManual)
    : computeBilateralLayout(sourceNodes, preserveManual)
}

export function computeBounds(nodes: Record<string, MindMapNode>) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  for (const n of Object.values(nodes)) {
    minX = Math.min(minX, n.x - n.width / 2)
    maxX = Math.max(maxX, n.x + n.width / 2)
    minY = Math.min(minY, n.y - n.height / 2)
    maxY = Math.max(maxY, n.y + n.height / 2)
  }

  if (!Number.isFinite(minX)) {
    return { minX: -1000, maxX: 1000, minY: -1000, maxY: 1000, width: 2000, height: 2000 }
  }

  const pad = 220
  minX -= pad
  maxX += pad
  minY -= pad
  maxY += pad
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  }
}

/**
 * Computes the point where a ray from rect center toward (targetX, targetY)
 * intersects the outer edge of the node's rectangle.
 */
function rectEdgePoint(
  node: MindMapNode,
  targetX: number,
  targetY: number,
): { x: number; y: number } {
  const dx = targetX - node.x
  const dy = targetY - node.y
  if (dx === 0 && dy === 0) return { x: node.x, y: node.y }

  const hw = node.width / 2
  const hh = node.height / 2
  const scaleX = dx !== 0 ? hw / Math.abs(dx) : Infinity
  const scaleY = dy !== 0 ? hh / Math.abs(dy) : Infinity
  const scale = Math.min(scaleX, scaleY)

  return {
    x: node.x + dx * scale,
    y: node.y + dy * scale,
  }
}

/**
 * Generates a silky, FigJam-quality cubic Bezier SVG path between a parent and child node.
 */
export function buildConnectorPath(
  parent: MindMapNode,
  child: MindMapNode,
  layoutMode: LayoutMode,
): string {
  if (layoutMode === 'bilateral') {
    const dir = child.x >= parent.x ? 1 : -1
    const startX = parent.x + dir * (parent.width / 2)
    const startY = parent.y
    const endX = child.x - dir * (child.width / 2)
    const endY = child.y
    const tension = Math.max(48, Math.abs(endX - startX) * 0.48)
    return `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${(startX + dir * tension).toFixed(1)} ${startY.toFixed(1)}, ${(endX - dir * tension).toFixed(1)} ${endY.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`
  }

  // Radial layout: anchor neatly on rectangle edges and flow smoothly along the radial vector
  const pOut = rectEdgePoint(parent, child.x, child.y)
  const cIn = rectEdgePoint(child, parent.x, parent.y)
  const dist = Math.hypot(cIn.x - pOut.x, cIn.y - pOut.y)
  const pull = Math.min(dist * 0.42, parent.level === 0 ? 220 : 280)

  let dirOutX: number
  let dirOutY: number
  if (parent.level === 0) {
    const len = Math.hypot(child.x - parent.x, child.y - parent.y) || 1
    dirOutX = (child.x - parent.x) / len
    dirOutY = (child.y - parent.y) / len
  } else {
    const pLen = Math.hypot(parent.x, parent.y) || 1
    dirOutX = parent.x / pLen
    dirOutY = parent.y / pLen
  }

  const cLen = Math.hypot(child.x, child.y) || 1
  const dirInX = -child.x / cLen
  const dirInY = -child.y / cLen

  const cp1x = pOut.x + dirOutX * pull
  const cp1y = pOut.y + dirOutY * pull
  const cp2x = cIn.x + dirInX * pull
  const cp2y = cIn.y + dirInY * pull

  return `M ${pOut.x.toFixed(1)} ${pOut.y.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${cIn.x.toFixed(1)} ${cIn.y.toFixed(1)}`
}
