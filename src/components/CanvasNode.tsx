import React, { useEffect, useRef } from 'react'
import { ChevronDown, ChevronRight, Layers } from 'lucide-react'
import { BRANCH_PALETTES } from '../data/ecosystemData'
import type { MindMapNode, ToolMode } from '../types/mindmap'
import BranchIcon from './BranchIcon'

interface CanvasNodeProps {
  node: MindMapNode
  childCount: number
  descendantTechCount: number
  isSelected: boolean
  isEditing: boolean
  isHighlighted: boolean
  isDimmed: boolean
  toolMode: ToolMode
  onPointerDown: (e: React.PointerEvent, nodeId: string) => void
  onDoubleClick: (e: React.MouseEvent, nodeId: string) => void
  onMouseEnter: (nodeId: string) => void
  onMouseLeave: () => void
  onToggleCollapse: (e: React.MouseEvent, nodeId: string) => void
  onCommitEdit: (nodeId: string, nextLabel: string) => void
  onCancelEdit: () => void
}

const CanvasNode = React.memo(function CanvasNode({
  node,
  childCount,
  descendantTechCount,
  isSelected,
  isEditing,
  isHighlighted,
  isDimmed,
  toolMode,
  onPointerDown,
  onDoubleClick,
  onMouseEnter,
  onMouseLeave,
  onToggleCollapse,
  onCommitEdit,
  onCancelEdit,
}: CanvasNodeProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const pal = BRANCH_PALETTES[node.colorId]

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation()
    if (e.key === 'Enter') {
      onCommitEdit(node.id, e.currentTarget.value)
    } else if (e.key === 'Escape') {
      onCancelEdit()
    }
  }

  const cursorClass =
    toolMode === 'pan'
      ? 'cursor-grab active:cursor-grabbing'
      : isEditing
        ? 'cursor-text'
        : 'cursor-grab active:cursor-grabbing'

  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: node.x - node.width / 2,
    top: node.y - node.height / 2,
    width: node.width,
    height: node.height,
    opacity: isDimmed ? 0.28 : 1,
    transition: 'opacity 140ms ease, box-shadow 140ms ease',
  }

  // LEVEL 0: CENTRAL HUB
  if (node.level === 0) {
    return (
      <div
        data-node-id={node.id}
        style={baseStyle}
        onPointerDown={(e) => onPointerDown(e, node.id)}
        onDoubleClick={(e) => onDoubleClick(e, node.id)}
        onMouseEnter={() => onMouseEnter(node.id)}
        onMouseLeave={onMouseLeave}
        className={`group flex flex-col items-center justify-center rounded-[22px] bg-[#0F172A] px-6 text-white select-none ${cursorClass} ${
          isSelected
            ? 'ring-[3px] ring-[#3B82F6] ring-offset-4 ring-offset-[#F8F9FB]'
            : 'ring-1 ring-slate-700/80'
        }`}
      >
        {/* Multi-domain rainbow top accent bar */}
        <div
          className="pointer-events-none absolute top-0 right-5 left-5 h-[3.5px] rounded-b-full"
          style={{
            background:
              'linear-gradient(90deg, #2563EB, #059669, #7C3AED, #D97706, #0284C7, #E11D48, #0D9488, #C026D3, #4338CA, #EA580C)',
          }}
        />
        <div className="mb-1 flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
          <Layers size={12} className="text-sky-400" />
          <span>Interactive Architecture Map</span>
        </div>
        {isEditing ? (
          <input
            ref={inputRef}
            defaultValue={node.label}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            onBlur={(e) => onCommitEdit(node.id, e.currentTarget.value)}
            className="w-full rounded-md bg-slate-800 px-2 py-0.5 text-center font-[var(--font-display)] text-[17px] font-extrabold tracking-wide text-white outline-none ring-2 ring-sky-400"
          />
        ) : (
          <div className="text-center font-[var(--font-display)] text-[18px] leading-tight font-extrabold tracking-[0.04em] text-white">
            {node.label}
          </div>
        )}
        {node.subtitle && (
          <div className="mt-1.5 rounded-full bg-slate-800/90 px-3 py-0.5 font-[var(--font-mono)] text-[11px] font-medium text-slate-300">
            {node.subtitle}
          </div>
        )}
      </div>
    )
  }

  // LEVEL 1: PRIMARY BRANCH HUB
  if (node.level === 1) {
    return (
      <div
        data-node-id={node.id}
        style={{
          ...baseStyle,
          backgroundColor: pal.primary,
          boxShadow: isSelected
            ? `0 0 0 3px #FFFFFF, 0 0 0 6px ${pal.primary}, 0 14px 30px -8px ${pal.primary}66`
            : isHighlighted
              ? `0 14px 28px -6px ${pal.primary}66`
              : `0 8px 20px -6px ${pal.primary}4D`,
        }}
        onPointerDown={(e) => onPointerDown(e, node.id)}
        onDoubleClick={(e) => onDoubleClick(e, node.id)}
        onMouseEnter={() => onMouseEnter(node.id)}
        onMouseLeave={onMouseLeave}
        className={`group flex items-center gap-2.5 rounded-2xl px-4 text-white select-none ${cursorClass}`}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/18 backdrop-blur-xs">
          <BranchIcon iconKey={node.iconKey} size={17} className="text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {node.branchNumber !== undefined && (
              <span className="font-[var(--font-mono)] text-[10px] font-semibold tracking-wider text-white/75">
                {String(node.branchNumber).padStart(2, '0')}
              </span>
            )}
            <span className="text-[10px] font-medium text-white/75">
              {descendantTechCount} tools
            </span>
          </div>
          {isEditing ? (
            <input
              ref={inputRef}
              defaultValue={node.label}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={handleKeyDown}
              onBlur={(e) => onCommitEdit(node.id, e.currentTarget.value)}
              className="w-full rounded bg-black/25 px-1.5 py-0.5 font-[var(--font-display)] text-[13px] font-bold text-white outline-none ring-1 ring-white/80"
            />
          ) : (
            <div className="truncate font-[var(--font-display)] text-[13.5px] leading-tight font-bold tracking-[0.02em] text-white">
              {node.label}
            </div>
          )}
        </div>

        {childCount > 0 && (
          <button
            type="button"
            title={node.collapsed ? 'Expand branch' : 'Collapse branch'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => onToggleCollapse(e, node.id)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/35"
          >
            {node.collapsed ? (
              <ChevronRight size={14} />
            ) : (
              <ChevronDown size={14} />
            )}
          </button>
        )}
      </div>
    )
  }

  // LEVEL 2: LOGICAL SUBCATEGORY
  if (node.level === 2) {
    return (
      <div
        data-node-id={node.id}
        style={{
          ...baseStyle,
          backgroundColor: pal.surface,
          borderColor: isSelected || isHighlighted ? pal.primary : pal.border,
          color: pal.text,
          boxShadow: isSelected
            ? `0 0 0 2.5px #FFFFFF, 0 0 0 4.5px ${pal.primary}, 0 6px 14px -4px rgba(15,23,42,0.12)`
            : '0 2px 8px -2px rgba(15, 23, 42, 0.06)',
        }}
        onPointerDown={(e) => onPointerDown(e, node.id)}
        onDoubleClick={(e) => onDoubleClick(e, node.id)}
        onMouseEnter={() => onMouseEnter(node.id)}
        onMouseLeave={onMouseLeave}
        className={`group flex items-center gap-2 rounded-xl border-[1.5px] px-3 select-none ${cursorClass}`}
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: pal.primary }}
        />
        {isEditing ? (
          <input
            ref={inputRef}
            defaultValue={node.label}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            onBlur={(e) => onCommitEdit(node.id, e.currentTarget.value)}
            className="min-w-0 flex-1 rounded bg-white px-1.5 py-0.5 text-[12.5px] font-semibold text-slate-900 outline-none ring-1 ring-slate-400"
          />
        ) : (
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold tracking-[-0.01em]">
            {node.label}
          </span>
        )}
        {childCount > 0 && (
          <button
            type="button"
            title={node.collapsed ? 'Expand technologies' : 'Collapse technologies'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => onToggleCollapse(e, node.id)}
            style={{ backgroundColor: pal.badgeBg, color: pal.text }}
            className="flex h-5 items-center gap-0.5 rounded-full px-1.5 font-[var(--font-mono)] text-[10px] font-semibold transition hover:brightness-95"
          >
            <span>{childCount}</span>
            {node.collapsed ? (
              <ChevronRight size={11} />
            ) : (
              <ChevronDown size={11} />
            )}
          </button>
        )}
      </div>
    )
  }

  // LEVEL 3: TECHNOLOGY LEAF NODE
  return (
    <div
      data-node-id={node.id}
      style={{
        ...baseStyle,
        borderColor: isSelected || isHighlighted ? pal.primary : pal.border,
        boxShadow: isSelected
          ? `0 0 0 2px #FFFFFF, 0 0 0 4px ${pal.primary}, 0 6px 14px -4px rgba(15,23,42,0.12)`
          : isHighlighted
            ? `0 4px 12px -2px ${pal.primary}2B`
            : '0 1.5px 4px rgba(15, 23, 42, 0.05)',
      }}
      onPointerDown={(e) => onPointerDown(e, node.id)}
      onDoubleClick={(e) => onDoubleClick(e, node.id)}
      onMouseEnter={() => onMouseEnter(node.id)}
      onMouseLeave={onMouseLeave}
      className={`group flex items-center gap-2 rounded-[10px] border-[1.4px] bg-white px-3 text-slate-800 select-none hover:bg-slate-50/70 ${cursorClass}`}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: pal.primary }}
      />
      {isEditing ? (
        <input
          ref={inputRef}
          defaultValue={node.label}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={handleKeyDown}
          onBlur={(e) => onCommitEdit(node.id, e.currentTarget.value)}
          className="min-w-0 flex-1 rounded bg-slate-50 px-1 py-0.5 text-[12px] font-medium text-slate-900 outline-none ring-1 ring-slate-400"
        />
      ) : (
        <span className="truncate text-[12px] font-medium tracking-[-0.01em] text-slate-800">
          {node.label}
        </span>
      )}
    </div>
  )
})

export default CanvasNode
