import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Keyboard, Layers, Search, X } from 'lucide-react'
import BottomDock from './components/BottomDock'
import CanvasNode from './components/CanvasNode'
import ConnectorLayer from './components/ConnectorLayer'
import DomainSidebar from './components/DomainSidebar'
import Minimap from './components/Minimap'
import NodeToolbar from './components/NodeToolbar'
import SearchModal from './components/SearchModal'
import type {
  BranchColorId,
  LayoutMode,
  MindMapNode,
  NodeLevel,
  RadialSectorMeta,
  ToolMode,
  Viewport,
} from './types/mindmap'
import {
  downloadFile,
  generateMarkdownOutline,
  generateMindMapSvg,
} from './utils/exportUtils'
import {
  computeBounds,
  computeLayout,
  createInitialNodeMap,
  getChildrenMap,
  getVisibleNodeIds,
  measureNodeSize,
} from './utils/layoutEngine'

const MIN_ZOOM = 0.08
const MAX_ZOOM = 2.4
const MAX_HISTORY = 40

function clampZoom(z: number) {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z))
}

export default function App() {
  const initialLayout = useMemo(
    () => computeLayout(createInitialNodeMap(), 'radial', false),
    [],
  )

  const [nodes, setNodes] = useState<Record<string, MindMapNode>>(
    initialLayout.nodes,
  )
  const [sectors, setSectors] = useState<RadialSectorMeta[]>(
    initialLayout.sectors,
  )
  const [rings, setRings] = useState<[number, number, number]>(
    initialLayout.rings,
  )
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('radial')
  const [toolMode, setToolMode] = useState<ToolMode>('select')
  const [spacePressed, setSpacePressed] = useState(false)
  const [showGuides, setShowGuides] = useState(true)
  const [moveSubtree, setMoveSubtree] = useState(true)
  const [showHint, setShowHint] = useState(true)
  const [searchOpen, setSearchOpen] = useState(false)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Undo / Redo history stacks
  const [past, setPast] = useState<Array<Record<string, MindMapNode>>>([])
  const [future, setFuture] = useState<Array<Record<string, MindMapNode>>>([])

  // Viewport state & container dimensions
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  })
  const [viewport, setViewport] = useState<Viewport>({
    x: 720,
    y: 450,
    zoom: 0.14,
  })

  const viewportRef = useRef(viewport)
  viewportRef.current = viewport

  const nodesRef = useRef(nodes)
  nodesRef.current = nodes

  const animFrameRef = useRef<number | null>(null)

  // Cancel any in-flight smooth camera animation
  const cancelCameraAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
  }, [])

  const animateViewportTo = useCallback(
    (target: Viewport, durationMs = 380) => {
      cancelCameraAnimation()
      const start = { ...viewportRef.current }
      const startTime = performance.now()

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs)
        // Smooth cubic ease-out
        const ease = 1 - Math.pow(1 - t, 3)
        setViewport({
          x: start.x + (target.x - start.x) * ease,
          y: start.y + (target.y - start.y) * ease,
          zoom: start.zoom + (target.zoom - start.zoom) * ease,
        })
        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(step)
        } else {
          animFrameRef.current = null
        }
      }
      animFrameRef.current = requestAnimationFrame(step)
    },
    [cancelCameraAnimation],
  )

  // Derived hierarchy maps
  const childrenMap = useMemo(() => getChildrenMap(nodes), [nodes])
  const visibleIds = useMemo(() => getVisibleNodeIds(nodes), [nodes])
  const bounds = useMemo(() => {
    const visibleMap: Record<string, MindMapNode> = {}
    for (const id of visibleIds) {
      if (nodes[id]) visibleMap[id] = nodes[id]
    }
    return computeBounds(visibleMap)
  }, [nodes, visibleIds])

  // Compute descendant leaf counts for every branch & node
  const { primaryBranches, techCountByBranch, totalTechCount } = useMemo(() => {
    const primaries = childrenMap['root'] ?? []
    const counts: Record<string, number> = {}
    let total = 0
    for (const branch of primaries) {
      let bCount = 0
      const subs = childrenMap[branch.id] ?? []
      for (const sub of subs) {
        const leaves = childrenMap[sub.id] ?? []
        bCount += leaves.length
      }
      counts[branch.id] = bCount
      total += bCount
    }
    return {
      primaryBranches: primaries,
      techCountByBranch: counts,
      totalTechCount: total,
    }
  }, [childrenMap])

  const anyCollapsed = useMemo(
    () => Object.values(nodes).some((n) => n.collapsed),
    [nodes],
  )

  // Highlighted lineage set (selected or hovered node -> ancestors + descendants)
  const highlightedIds = useMemo(() => {
    const focusId = hoveredId ?? selectedId
    if (!focusId || !nodes[focusId] || focusId === 'root') return null
    const set = new Set<string>()
    // Ancestors up to root
    let cur: MindMapNode | undefined = nodes[focusId]
    while (cur) {
      set.add(cur.id)
      cur = cur.parentId ? nodes[cur.parentId] : undefined
    }
    // All descendants
    const stack = [focusId]
    while (stack.length > 0) {
      const id = stack.pop()!
      set.add(id)
      for (const child of childrenMap[id] ?? []) {
        stack.push(child.id)
      }
    }
    return set
  }, [hoveredId, selectedId, nodes, childrenMap])

  // History helper
  const pushHistory = useCallback((snapshot: Record<string, MindMapNode>) => {
    setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snapshot])
    setFuture([])
  }, [])

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev
      const previous = prev[prev.length - 1]
      setFuture((f) => [nodesRef.current, ...f.slice(0, MAX_HISTORY - 1)])
      setNodes(previous)
      setEditingId(null)
      return prev.slice(0, -1)
    })
  }, [])

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev
      const next = prev[0]
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), nodesRef.current])
      setNodes(next)
      setEditingId(null)
      return prev.slice(1)
    })
  }, [])

  // Fit entire visible graph cleanly inside the viewport
  const fitAll = useCallback(
    (animate = true, customBounds = bounds) => {
      const el = containerRef.current
      const w = el ? el.clientWidth : containerSize.width
      const h = el ? el.clientHeight : containerSize.height
      const padLeft = 40
      const padRight = w > 900 ? 280 : 40
      const padTop = 76
      const padBottom = 96
      const availW = Math.max(260, w - padLeft - padRight)
      const availH = Math.max(260, h - padTop - padBottom)

      const zoom = clampZoom(
        Math.min(
          availW / Math.max(customBounds.width, 1),
          availH / Math.max(customBounds.height, 1),
        ),
      )
      const centerX = (customBounds.minX + customBounds.maxX) / 2
      const centerY = (customBounds.minY + customBounds.maxY) / 2
      const target: Viewport = {
        zoom,
        x: padLeft + availW / 2 - centerX * zoom,
        y: padTop + availH / 2 - centerY * zoom,
      }
      if (animate) animateViewportTo(target, 420)
      else setViewport(target)
    },
    [bounds, containerSize, animateViewportTo],
  )

  // Fit initial view on mount + track container resize
  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return
      setContainerSize({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      })
    }
    updateSize()
    fitAll(false, initialLayout.bounds)
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Focus smoothly on any node (or entire branch bounding box if it's a primary branch)
  const focusOnNode = useCallback(
    (nodeId: string, zoomForBranch = false) => {
      const curNodes = nodesRef.current
      const node = curNodes[nodeId]
      if (!node) return

      // Ensure all ancestors are expanded so the target node is visible
      let needsExpand = false
      let anc: MindMapNode | undefined = node.parentId
        ? curNodes[node.parentId]
        : undefined
      while (anc) {
        if (anc.collapsed) needsExpand = true
        anc = anc.parentId ? curNodes[anc.parentId] : undefined
      }
      if (needsExpand) {
        setNodes((prev) => {
          const copy = { ...prev }
          let c: MindMapNode | undefined = copy[nodeId]?.parentId
            ? copy[copy[nodeId].parentId!]
            : undefined
          while (c) {
            if (c.collapsed) copy[c.id] = { ...c, collapsed: false }
            c = c.parentId ? copy[c.parentId] : undefined
          }
          return copy
        })
      }

      setSelectedId(nodeId)

      const el = containerRef.current
      const w = el ? el.clientWidth : containerSize.width
      const h = el ? el.clientHeight : containerSize.height
      const usableW = w > 900 ? w - 260 : w

      if (zoomForBranch && node.level === 1) {
        // Fit the entire primary branch + all its subcategories and leaves cleanly into view!
        const branchNodes: MindMapNode[] = [node]
        const cmap = getChildrenMap(curNodes)
        const stack = [node.id]
        while (stack.length > 0) {
          const id = stack.pop()!
          for (const ch of cmap[id] ?? []) {
            branchNodes.push(ch)
            stack.push(ch.id)
          }
        }
        const bBounds = computeBounds(
          Object.fromEntries(branchNodes.map((n) => [n.id, n])),
        )
        const targetZoom = clampZoom(
          Math.min(
            (usableW - 100) / Math.max(bBounds.width, 1),
            (h - 160) / Math.max(bBounds.height, 1),
            0.95,
          ),
        )
        const cx = (bBounds.minX + bBounds.maxX) / 2
        const cy = (bBounds.minY + bBounds.maxY) / 2
        animateViewportTo({
          zoom: targetZoom,
          x: usableW / 2 - cx * targetZoom,
          y: h / 2 - cy * targetZoom,
        })
        return
      }

      const targetZoom =
        node.level === 0 ? 0.65 : node.level === 1 ? 0.72 : 0.98
      animateViewportTo({
        zoom: targetZoom,
        x: usableW / 2 - node.x * targetZoom,
        y: h / 2 - node.y * targetZoom,
      })
    },
    [containerSize, animateViewportTo],
  )

  // Zoom helper around a specific screen point
  const zoomAtPoint = useCallback(
    (factor: number, screenX: number, screenY: number) => {
      cancelCameraAnimation()
      setViewport((prev) => {
        const nextZoom = clampZoom(prev.zoom * factor)
        const ratio = nextZoom / prev.zoom
        return {
          zoom: nextZoom,
          x: screenX - (screenX - prev.x) * ratio,
          y: screenY - (screenY - prev.y) * ratio,
        }
      })
    },
    [cancelCameraAnimation],
  )

  const handleZoomIn = useCallback(() => {
    zoomAtPoint(1.28, containerSize.width / 2, containerSize.height / 2)
  }, [zoomAtPoint, containerSize])

  const handleZoomOut = useCallback(() => {
    zoomAtPoint(1 / 1.28, containerSize.width / 2, containerSize.height / 2)
  }, [zoomAtPoint, containerSize])

  const handleResetZoom100 = useCallback(() => {
    const focus = selectedId ? nodesRef.current[selectedId] : nodesRef.current['root']
    const tx = focus ? focus.x : 0
    const ty = focus ? focus.y : 0
    animateViewportTo({
      zoom: 1,
      x: containerSize.width / 2 - tx,
      y: containerSize.height / 2 - ty,
    })
  }, [selectedId, containerSize, animateViewportTo])

  // Non-passive wheel listener for smooth zoom toward cursor
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const intensity = e.ctrlKey ? 0.0085 : 0.0018
      const factor = Math.exp(-e.deltaY * intensity)
      zoomAtPoint(factor, sx, sy)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAtPoint])

  // Drag state (either canvas pan or node drag)
  const dragStateRef = useRef<
    | {
        kind: 'pan'
        startClientX: number
        startClientY: number
        startVpX: number
        startVpY: number
      }
    | {
        kind: 'node'
        nodeId: string
        affectedIds: string[]
        startClientX: number
        startClientY: number
        startPositions: Record<string, { x: number; y: number }>
        moved: boolean
        snapshot: Record<string, MindMapNode>
      }
    | null
  >(null)

  const [isPanning, setIsPanning] = useState(false)

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return
    cancelCameraAnimation()
    setEditingId(null)
    setSelectedId(null)
    setIsPanning(true)
    dragStateRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startVpX: viewportRef.current.x,
      startVpY: viewportRef.current.y,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleNodePointerDown = useCallback(
    (e: React.PointerEvent, nodeId: string) => {
      if (e.button !== 0) return
      e.stopPropagation()
      cancelCameraAnimation()

      if (toolMode === 'pan' || spacePressed) {
        setIsPanning(true)
        dragStateRef.current = {
          kind: 'pan',
          startClientX: e.clientX,
          startClientY: e.clientY,
          startVpX: viewportRef.current.x,
          startVpY: viewportRef.current.y,
        }
        containerRef.current?.setPointerCapture(e.pointerId)
        return
      }

      if (editingId && editingId !== nodeId) {
        setEditingId(null)
      }
      setSelectedId(nodeId)

      const curNodes = nodesRef.current
      const shouldMoveSubtree = (moveSubtree && !e.altKey) || (!moveSubtree && e.altKey)
      const affectedIds: string[] = [nodeId]
      if (shouldMoveSubtree) {
        const cmap = getChildrenMap(curNodes)
        const stack = [nodeId]
        while (stack.length > 0) {
          const id = stack.pop()!
          for (const child of cmap[id] ?? []) {
            affectedIds.push(child.id)
            stack.push(child.id)
          }
        }
      }

      const startPositions: Record<string, { x: number; y: number }> = {}
      for (const id of affectedIds) {
        const n = curNodes[id]
        if (n) startPositions[id] = { x: n.x, y: n.y }
      }

      dragStateRef.current = {
        kind: 'node',
        nodeId,
        affectedIds,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPositions,
        moved: false,
        snapshot: curNodes,
      }
      containerRef.current?.setPointerCapture(e.pointerId)
    },
    [cancelCameraAnimation, toolMode, spacePressed, editingId, moveSubtree],
  )

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag) return

    if (drag.kind === 'pan') {
      const dx = e.clientX - drag.startClientX
      const dy = e.clientY - drag.startClientY
      setViewport((prev) => ({
        ...prev,
        x: drag.startVpX + dx,
        y: drag.startVpY + dy,
      }))
      return
    }

    if (drag.kind === 'node') {
      const dxScreen = e.clientX - drag.startClientX
      const dyScreen = e.clientY - drag.startClientY
      if (!drag.moved && Math.hypot(dxScreen, dyScreen) < 3) return
      if (!drag.moved) {
        drag.moved = true
        pushHistory(drag.snapshot)
      }
      const dxWorld = dxScreen / viewportRef.current.zoom
      const dyWorld = dyScreen / viewportRef.current.zoom

      setNodes((prev) => {
        const next = { ...prev }
        for (const id of drag.affectedIds) {
          const orig = drag.startPositions[id]
          const existing = next[id]
          if (!orig || !existing) continue
          next[id] = {
            ...existing,
            x: Math.round(orig.x + dxWorld),
            y: Math.round(orig.y + dyWorld),
            manuallyMoved: true,
          }
        }
        return next
      })
    }
  }

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = null
    setIsPanning(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  // Editable node actions
  const handleDoubleClickNode = useCallback(
    (e: React.MouseEvent, nodeId: string) => {
      e.stopPropagation()
      setSelectedId(nodeId)
      setEditingId(nodeId)
    },
    [],
  )

  const handleCommitEdit = useCallback(
    (nodeId: string, rawLabel: string) => {
      const trimmed = rawLabel.trim()
      setEditingId(null)
      if (!trimmed) return
      setNodes((prev) => {
        const target = prev[nodeId]
        if (!target || target.label === trimmed) return prev
        pushHistory(prev)
        const measured = measureNodeSize(trimmed, target.level)
        return {
          ...prev,
          [nodeId]: {
            ...target,
            label: trimmed,
            width: measured.width,
            height: measured.height,
          },
        }
      })
    },
    [pushHistory],
  )

  const handleCancelEdit = useCallback(() => {
    setEditingId(null)
  }, [])

  const handleToggleCollapse = useCallback(
    (e: React.MouseEvent | null, nodeId: string) => {
      e?.stopPropagation()
      setNodes((prev) => {
        const target = prev[nodeId]
        if (!target) return prev
        pushHistory(prev)
        return {
          ...prev,
          [nodeId]: { ...target, collapsed: !target.collapsed },
        }
      })
    },
    [pushHistory],
  )

  const handleAddChild = useCallback(
    (parentId: string) => {
      const cur = nodesRef.current
      const parent = cur[parentId]
      if (!parent) return
      pushHistory(cur)

      const existingChildren = getChildrenMap(cur)[parentId] ?? []
      const nextLevel = Math.min(3, parent.level + 1) as NodeLevel
      const defaultLabel =
        nextLevel === 1
          ? 'NEW DOMAIN'
          : nextLevel === 2
            ? 'New Category'
            : 'New Technology'
      const size = measureNodeSize(defaultLabel, nextLevel)
      const newId = `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`

      // Position cleanly outside parent along radial ray (or right/left in bilateral mode)
      let nx: number
      let ny: number
      let angle = parent.angle
      if (layoutMode === 'bilateral') {
        const dir = parent.x >= 0 ? 1 : -1
        nx = Math.round(parent.x + dir * (parent.width / 2 + size.width / 2 + 120))
        ny = Math.round(parent.y + (existingChildren.length % 2 === 0 ? 1 : -1) * 52)
      } else {
        const baseDist = Math.hypot(parent.x, parent.y)
        const stepDist = parent.level === 0 ? 780 : 340
        angle =
          parent.level === 0
            ? existingChildren.length * 0.62
            : parent.angle + ((existingChildren.length % 5) - 2) * 0.035
        nx = Math.round((baseDist + stepDist) * Math.cos(angle))
        ny = Math.round((baseDist + stepDist) * Math.sin(angle))
      }

      const newNode: MindMapNode = {
        id: newId,
        label: defaultLabel,
        level: nextLevel,
        parentId,
        branchId: parent.level === 0 ? newId : parent.branchId,
        colorId: parent.colorId,
        order: existingChildren.length,
        x: nx,
        y: ny,
        width: size.width,
        height: size.height,
        angle,
        collapsed: false,
        manuallyMoved: true,
      }

      setNodes((prev) => ({
        ...prev,
        [parentId]: { ...prev[parentId], collapsed: false },
        [newId]: newNode,
      }))
      setSelectedId(newId)
      setEditingId(newId)
    },
    [layoutMode, pushHistory],
  )

  const handleChangeColor = useCallback(
    (nodeId: string, colorId: BranchColorId) => {
      const cur = nodesRef.current
      const target = cur[nodeId]
      if (!target) return
      pushHistory(cur)

      // Cascade color to descendants so the branch remains visually coherent
      const cmap = getChildrenMap(cur)
      const idsToColor = new Set<string>([nodeId])
      const stack = [nodeId]
      while (stack.length > 0) {
        const id = stack.pop()!
        for (const child of cmap[id] ?? []) {
          idsToColor.add(child.id)
          stack.push(child.id)
        }
      }

      setNodes((prev) => {
        const next = { ...prev }
        for (const id of idsToColor) {
          if (next[id]) next[id] = { ...next[id], colorId }
        }
        return next
      })

      if (target.level === 1) {
        setSectors((prev) =>
          prev.map((s) => (s.branchId === nodeId ? { ...s, colorId } : s)),
        )
      }
    },
    [pushHistory],
  )

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      const cur = nodesRef.current
      const target = cur[nodeId]
      if (!target || target.level === 0) return
      pushHistory(cur)

      const cmap = getChildrenMap(cur)
      const toDelete = new Set<string>([nodeId])
      const stack = [nodeId]
      while (stack.length > 0) {
        const id = stack.pop()!
        for (const child of cmap[id] ?? []) {
          toDelete.add(child.id)
          stack.push(child.id)
        }
      }

      setNodes((prev) => {
        const next = { ...prev }
        for (const id of toDelete) delete next[id]
        return next
      })
      setSelectedId(null)
      setEditingId(null)
    },
    [pushHistory],
  )

  // Layout switching & auto-tidy reset
  const applyFreshLayout = useCallback(
    (mode: LayoutMode) => {
      pushHistory(nodesRef.current)
      const res = computeLayout(nodesRef.current, mode, false)
      setLayoutMode(mode)
      setNodes(res.nodes)
      setSectors(res.sectors)
      setRings(res.rings)
      fitAll(true, res.bounds)
    },
    [pushHistory, fitAll],
  )

  const handleExpandAll = useCallback(() => {
    pushHistory(nodesRef.current)
    setNodes((prev) => {
      const next: Record<string, MindMapNode> = {}
      for (const [id, n] of Object.entries(prev)) {
        next[id] = n.collapsed ? { ...n, collapsed: false } : n
      }
      return next
    })
  }, [pushHistory])

  const handleCollapseToCategories = useCallback(() => {
    pushHistory(nodesRef.current)
    setNodes((prev) => {
      const next: Record<string, MindMapNode> = {}
      for (const [id, n] of Object.entries(prev)) {
        next[id] = n.level === 2 ? { ...n, collapsed: true } : { ...n, collapsed: false }
      }
      return next
    })
  }, [pushHistory])

  // Export handlers
  const handleExportSvg = useCallback(() => {
    const svg = generateMindMapSvg(nodesRef.current, layoutMode, sectors, rings)
    downloadFile(
      svg,
      'software-development-ecosystem-mindmap.svg',
      'image/svg+xml;charset=utf-8',
    )
  }, [layoutMode, sectors, rings])

  const handleExportJson = useCallback(() => {
    const payload = JSON.stringify(
      {
        title: 'Software Development Ecosystem',
        layoutMode,
        exportedAt: new Date().toISOString(),
        nodes: Object.values(nodesRef.current),
      },
      null,
      2,
    )
    downloadFile(
      payload,
      'software-development-ecosystem-mindmap.json',
      'application/json;charset=utf-8',
    )
  }, [layoutMode])

  const handleCopyOutline = useCallback(() => {
    const md = generateMarkdownOutline(nodesRef.current)
    navigator.clipboard?.writeText(md).catch(() => {})
  }, [])

  // Global keyboard shortcuts (FigJam ergonomics)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA'

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
        return
      }
      if (isTyping || searchOpen) return

      if (e.code === 'Space') {
        e.preventDefault()
        setSpacePressed(true)
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) handleRedo()
        else handleUndo()
      } else if (e.key.toLowerCase() === 'v') {
        setToolMode('select')
      } else if (e.key.toLowerCase() === 'h') {
        setToolMode('pan')
      } else if (e.key === '0') {
        e.preventDefault()
        fitAll(true)
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault()
        handleZoomIn()
      } else if (e.key === '-') {
        e.preventDefault()
        handleZoomOut()
      } else if (e.key === 'Escape') {
        setSelectedId(null)
        setEditingId(null)
      } else if (e.key === 'Enter' && selectedId) {
        e.preventDefault()
        setEditingId(selectedId)
      } else if (e.key === 'Tab' && selectedId) {
        e.preventDefault()
        handleAddChild(selectedId)
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedId &&
        selectedId !== 'root'
      ) {
        e.preventDefault()
        handleDeleteNode(selectedId)
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [
    searchOpen,
    selectedId,
    handleUndo,
    handleRedo,
    fitAll,
    handleZoomIn,
    handleZoomOut,
    handleAddChild,
    handleDeleteNode,
  ])

  // FigJam dynamic dot-grid background synchronized with pan & zoom
  const gridStep = useMemo(() => {
    let step = 28 * viewport.zoom
    while (step < 18) step *= 2
    while (step > 56) step /= 2
    return step
  }, [viewport.zoom])

  const dotOpacity = Math.min(0.85, Math.max(0.25, viewport.zoom * 1.1))

  const selectedNode =
    selectedId && visibleIds.has(selectedId) ? nodes[selectedId] : null

  const activeBranchId = selectedNode
    ? selectedNode.level === 0
      ? null
      : selectedNode.branchId
    : null

  const effectiveCursor =
    isPanning
      ? 'cursor-grabbing'
      : toolMode === 'pan' || spacePressed
        ? 'cursor-grab'
        : 'cursor-default'

  return (
    <div
      ref={containerRef}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      className={`relative h-screen w-screen overflow-hidden bg-[#F8F9FB] ${effectiveCursor}`}
      style={{
        backgroundImage: `radial-gradient(circle, rgba(148, 163, 184, ${dotOpacity.toFixed(2)}) 1.25px, transparent 1.25px)`,
        backgroundSize: `${gridStep}px ${gridStep}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`,
      }}
    >
      {/* Infinite World Layer */}
      <div
        className="absolute top-0 left-0 origin-top-left will-change-transform"
        style={{
          transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
        }}
      >
        <ConnectorLayer
          nodes={nodes}
          visibleIds={visibleIds}
          sectors={sectors}
          rings={rings}
          layoutMode={layoutMode}
          showGuides={showGuides}
          highlightedIds={highlightedIds}
        />

        {Array.from(visibleIds).map((id) => {
          const node = nodes[id]
          if (!node) return null
          const directChildren = childrenMap[id]?.length ?? 0
          const isHighlighted = highlightedIds ? highlightedIds.has(id) : false
          const isDimmed = highlightedIds !== null && !isHighlighted
          return (
            <CanvasNode
              key={id}
              node={node}
              childCount={directChildren}
              descendantTechCount={techCountByBranch[id] ?? directChildren}
              isSelected={selectedId === id}
              isEditing={editingId === id}
              isHighlighted={isHighlighted}
              isDimmed={isDimmed}
              toolMode={spacePressed ? 'pan' : toolMode}
              onPointerDown={handleNodePointerDown}
              onDoubleClick={handleDoubleClickNode}
              onMouseEnter={setHoveredId}
              onMouseLeave={() => setHoveredId(null)}
              onToggleCollapse={handleToggleCollapse}
              onCommitEdit={handleCommitEdit}
              onCancelEdit={handleCancelEdit}
            />
          )
        })}
      </div>

      {/* Top-Left FigJam Board Header + Quick Search */}
      <header
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed top-4 left-4 z-30 flex items-center gap-2"
      >
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.14)] backdrop-blur-md">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Layers size={16} />
          </div>
          <div>
            <h1 className="font-[var(--font-display)] text-xs leading-tight font-bold tracking-tight text-slate-900 sm:text-[13px]">
              Software Development Ecosystem
            </h1>
            <p className="font-[var(--font-mono)] text-[10px] text-slate-500">
              {primaryBranches.length} domains · {totalTechCount} technologies ·{' '}
              {Object.keys(nodes).length} editable nodes
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-12 items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 text-xs font-medium text-slate-500 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.14)] backdrop-blur-md transition hover:border-slate-300 hover:text-slate-800"
        >
          <Search size={14} />
          <span className="hidden sm:inline">Search stack...</span>
          <kbd className="rounded-md bg-slate-100 px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] font-semibold text-slate-500">
            ⌘K
          </kbd>
        </button>
      </header>

      {/* Top-Right Collapsible 10-Domain Navigator */}
      <DomainSidebar
        branches={primaryBranches}
        techCountByBranch={techCountByBranch}
        activeBranchId={activeBranchId}
        onSelectBranch={(branchId) => focusOnNode(branchId, true)}
        onFitAll={() => fitAll(true)}
      />

      {/* Contextual Floating Node Toolbar */}
      {selectedNode && !editingId && (
        <NodeToolbar
          node={selectedNode}
          childCount={childrenMap[selectedNode.id]?.length ?? 0}
          viewport={viewport}
          moveSubtree={moveSubtree}
          onToggleMoveSubtree={() => setMoveSubtree((v) => !v)}
          onStartEdit={(id) => setEditingId(id)}
          onAddChild={handleAddChild}
          onChangeColor={handleChangeColor}
          onToggleCollapse={(id) => handleToggleCollapse(null, id)}
          onFocusNode={(id) => focusOnNode(id, false)}
          onDeleteNode={handleDeleteNode}
        />
      )}

      {/* Bottom-Left Subtle Interaction Hint */}
      {showHint && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed bottom-4 left-4 z-20 hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-1.5 text-[11px] text-slate-500 shadow-xs backdrop-blur-sm xl:flex"
        >
          <Keyboard size={13} className="text-slate-400" />
          <span>
            Scroll to zoom · Drag to move · Double-click to edit · Tab to add child
          </span>
          <button
            type="button"
            onClick={() => setShowHint(false)}
            className="ml-1 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Bottom-Center FigJam Dock */}
      <BottomDock
        toolMode={spacePressed ? 'pan' : toolMode}
        onChangeTool={setToolMode}
        layoutMode={layoutMode}
        onChangeLayout={applyFreshLayout}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        showGuides={showGuides}
        onToggleGuides={() => setShowGuides((v) => !v)}
        anyCollapsed={anyCollapsed}
        onExpandAll={handleExpandAll}
        onCollapseToCategories={handleCollapseToCategories}
        onResetLayout={() => applyFreshLayout(layoutMode)}
        onExportSvg={handleExportSvg}
        onExportJson={handleExportJson}
        onCopyOutline={handleCopyOutline}
      />

      {/* Bottom-Right Radar Minimap & Zoom HUD */}
      <Minimap
        nodes={nodes}
        visibleIds={visibleIds}
        bounds={bounds}
        viewport={viewport}
        containerSize={containerSize}
        onNavigateToWorld={(wx, wy) => {
          cancelCameraAnimation()
          setViewport((prev) => ({
            ...prev,
            x: containerSize.width / 2 - wx * prev.zoom,
            y: containerSize.height / 2 - wy * prev.zoom,
          }))
        }}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitAll={() => fitAll(true)}
        onResetZoom100={handleResetZoom100}
      />

      {/* Spotlight Search Modal (Cmd+K) */}
      <SearchModal
        open={searchOpen}
        nodes={nodes}
        onClose={() => setSearchOpen(false)}
        onSelectNode={(id) => focusOnNode(id, nodes[id]?.level === 1)}
      />
    </div>
  )
}
