import React, { useRef } from 'react'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { BRANCH_PALETTES } from '../data/ecosystemData'
import type { MindMapNode, Viewport } from '../types/mindmap'

interface MinimapProps {
  nodes: Record<string, MindMapNode>
  visibleIds: Set<string>
  bounds: {
    minX: number
    maxX: number
    minY: number
    maxY: number
    width: number
    height: number
  }
  viewport: Viewport
  containerSize: { width: number; height: number }
  onNavigateToWorld: (worldX: number, worldY: number) => void
  onZoomIn: () => void
  onZoomOut: () => void
  onFitAll: () => void
  onResetZoom100: () => void
}

const MAP_W = 188
const MAP_H = 132

export default function Minimap({
  nodes,
  visibleIds,
  bounds,
  viewport,
  containerSize,
  onNavigateToWorld,
  onZoomIn,
  onZoomOut,
  onFitAll,
  onResetZoom100,
}: MinimapProps) {
  const draggingRef = useRef(false)
  const svgRef = useRef<SVGSVGElement>(null)

  const scale = Math.min(
    (MAP_W - 14) / Math.max(bounds.width, 1),
    (MAP_H - 14) / Math.max(bounds.height, 1),
  )
  const offsetX =
    (MAP_W - bounds.width * scale) / 2 - bounds.minX * scale
  const offsetY =
    (MAP_H - bounds.height * scale) / 2 - bounds.minY * scale

  // Current visible world rectangle
  const worldLeft = -viewport.x / viewport.zoom
  const worldTop = -viewport.y / viewport.zoom
  const worldW = containerSize.width / viewport.zoom
  const worldH = containerSize.height / viewport.zoom

  const rectX = worldLeft * scale + offsetX
  const rectY = worldTop * scale + offsetY
  const rectW = Math.max(10, worldW * scale)
  const rectH = Math.max(8, worldH * scale)

  const jumpFromPointer = (clientX: number, clientY: number) => {
    const el = svgRef.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const mx = clientX - box.left
    const my = clientY - box.top
    const wx = (mx - offsetX) / scale
    const wy = (my - offsetY) / scale
    onNavigateToWorld(wx, wy)
  }

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation()
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    jumpFromPointer(e.clientX, e.clientY)
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return
    e.stopPropagation()
    jumpFromPointer(e.clientX, e.clientY)
  }

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed right-4 bottom-4 z-30 flex flex-col gap-2"
    >
      {/* Radar Minimap */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)] backdrop-blur-md sm:block">
        <svg
          ref={svgRef}
          width={MAP_W}
          height={MAP_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="cursor-crosshair rounded-xl bg-slate-50/90"
        >
          {Array.from(visibleIds).map((id) => {
            const n = nodes[id]
            if (!n) return null
            const cx = n.x * scale + offsetX
            const cy = n.y * scale + offsetY
            const fill =
              n.level === 0 ? '#0F172A' : BRANCH_PALETTES[n.colorId].primary
            const r =
              n.level === 0 ? 4.2 : n.level === 1 ? 3 : n.level === 2 ? 1.8 : 1.15
            return (
              <circle
                key={n.id}
                cx={cx}
                cy={cy}
                r={r}
                fill={fill}
                fillOpacity={n.level <= 1 ? 1 : 0.72}
              />
            )
          })}

          {/* Live Viewport Frame */}
          <rect
            x={rectX}
            y={rectY}
            width={rectW}
            height={rectH}
            rx={3}
            fill="rgba(37, 99, 235, 0.10)"
            stroke="#2563EB"
            strokeWidth={1.5}
          />
        </svg>
      </div>

      {/* Zoom Controls Pill */}
      <div className="flex items-center justify-between gap-1 rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-1.5 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.14)] backdrop-blur-md">
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom out (-)"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          onClick={onResetZoom100}
          title="Zoom to 100%"
          className="min-w-[50px] rounded-lg px-1.5 py-1 text-center font-[var(--font-mono)] text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          {Math.round(viewport.zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom in (+)"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
        >
          <Plus size={14} />
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={onFitAll}
          title="Fit full mind map (0)"
          className="flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
        >
          <Maximize2 size={12} />
          <span>Fit</span>
        </button>
      </div>
    </div>
  )
}
