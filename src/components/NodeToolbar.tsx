import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
  GitBranchPlus,
  Move,
  Palette,
  Pencil,
  Trash2,
} from 'lucide-react'
import { BRANCH_PALETTES, PALETTE_ORDER } from '../data/ecosystemData'
import type { BranchColorId, MindMapNode, Viewport } from '../types/mindmap'

interface NodeToolbarProps {
  node: MindMapNode
  childCount: number
  viewport: Viewport
  moveSubtree: boolean
  onToggleMoveSubtree: () => void
  onStartEdit: (nodeId: string) => void
  onAddChild: (parentId: string) => void
  onChangeColor: (nodeId: string, colorId: BranchColorId) => void
  onToggleCollapse: (nodeId: string) => void
  onFocusNode: (nodeId: string) => void
  onDeleteNode: (nodeId: string) => void
}

export default function NodeToolbar({
  node,
  childCount,
  viewport,
  moveSubtree,
  onToggleMoveSubtree,
  onStartEdit,
  onAddChild,
  onChangeColor,
  onToggleCollapse,
  onFocusNode,
  onDeleteNode,
}: NodeToolbarProps) {
  const [showColors, setShowColors] = useState(false)

  // Convert node top-center world coords to screen coordinates
  const screenX = node.x * viewport.zoom + viewport.x
  const screenY = (node.y - node.height / 2) * viewport.zoom + viewport.y - 16

  // Keep toolbar safely inside the viewport
  const clampedX = Math.max(190, Math.min(window.innerWidth - 190, screenX))
  const clampedY = Math.max(76, Math.min(window.innerHeight - 110, screenY))

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        left: clampedX,
        top: clampedY,
        transform: 'translate(-50%, -100%)',
      }}
      className="fixed z-30 flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] backdrop-blur-md"
    >
      <button
        type="button"
        onClick={() => onStartEdit(node.id)}
        title="Rename node (Enter or double-click)"
        className="flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
      >
        <Pencil size={13.5} />
        <span>Edit</span>
      </button>

      <button
        type="button"
        onClick={() => onAddChild(node.id)}
        title="Add child node (Tab)"
        className="flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
      >
        <GitBranchPlus size={14} />
        <span>Add Child</span>
      </button>

      <div className="mx-0.5 h-5 w-px bg-slate-200" />

      {/* Color swatch picker */}
      {node.level > 0 && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowColors((v) => !v)}
            title="Change node / branch color"
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              showColors
                ? 'bg-slate-100 text-slate-950'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <span
              className="flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-slate-200"
              style={{ backgroundColor: BRANCH_PALETTES[node.colorId].primary }}
            >
              <Palette size={9} className="text-white opacity-90" />
            </span>
          </button>
          {showColors && (
            <div className="absolute bottom-full left-1/2 mb-2.5 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              {PALETTE_ORDER.map((cid) => {
                const pal = BRANCH_PALETTES[cid]
                const active = cid === node.colorId
                return (
                  <button
                    key={cid}
                    type="button"
                    title={pal.name}
                    onClick={() => {
                      onChangeColor(node.id, cid)
                      setShowColors(false)
                    }}
                    style={{ backgroundColor: pal.primary }}
                    className={`h-5 w-5 rounded-full transition hover:scale-110 ${
                      active ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                    }`}
                  />
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Move single node vs move entire subtree toggle */}
      {childCount > 0 && (
        <button
          type="button"
          onClick={onToggleMoveSubtree}
          title={
            moveSubtree
              ? 'Dragging moves node + all descendants (click to move single node)'
              : 'Dragging moves single node (click to move entire subtree)'
          }
          className={`flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-medium transition ${
            moveSubtree
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
          }`}
        >
          <Move size={13} />
          <span className="hidden sm:inline">
            {moveSubtree ? 'Subtree' : 'Single'}
          </span>
        </button>
      )}

      {/* Collapse/Expand children */}
      {childCount > 0 && node.level > 0 && (
        <button
          type="button"
          onClick={() => onToggleCollapse(node.id)}
          title={node.collapsed ? 'Expand children' : 'Collapse children'}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
        >
          {node.collapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
        </button>
      )}

      <button
        type="button"
        onClick={() => onFocusNode(node.id)}
        title="Center & zoom on this node"
        className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
      >
        <Crosshair size={14} />
      </button>

      {node.level > 0 && (
        <>
          <div className="mx-0.5 h-5 w-px bg-slate-200" />
          <button
            type="button"
            onClick={() => onDeleteNode(node.id)}
            title="Delete node (Delete / Backspace)"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 size={14} />
          </button>
        </>
      )}
    </div>
  )
}
