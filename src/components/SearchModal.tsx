import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import { BRANCH_PALETTES } from '../data/ecosystemData'
import type { MindMapNode } from '../types/mindmap'

interface SearchModalProps {
  open: boolean
  nodes: Record<string, MindMapNode>
  onClose: () => void
  onSelectNode: (nodeId: string) => void
}

export default function SearchModal({
  open,
  nodes,
  onClose,
  onSelectNode,
}: SearchModalProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = Object.values(nodes)
    if (!q) {
      // Show primary branches + notable technologies by default
      return list.filter((n) => n.level === 1).slice(0, 12)
    }
    return list
      .filter((n) => n.label.toLowerCase().includes(q))
      .sort((a, b) => {
        const aStarts = a.label.toLowerCase().startsWith(q) ? 0 : 1
        const bStarts = b.label.toLowerCase().startsWith(q) ? 0 : 1
        if (aStarts !== bStarts) return aStarts - bStarts
        return a.level - b.level
      })
      .slice(0, 28)
  }, [nodes, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!open) return null

  const getBreadcrumb = (node: MindMapNode): string => {
    const trail: string[] = []
    let cur: MindMapNode | undefined = node.parentId
      ? nodes[node.parentId]
      : undefined
    while (cur && cur.level > 0) {
      trail.unshift(cur.label)
      cur = cur.parentId ? nodes[cur.parentId] : undefined
    }
    return trail.join(' → ')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(results.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault()
      onSelectNode(results[activeIndex].id)
      onClose()
    }
  }

  return (
    <div
      onPointerDown={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/25 pt-[12vh] backdrop-blur-[2px]"
    >
      <div
        onKeyDown={handleKeyDown}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <Search size={17} className="shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any technology, category, or domain (e.g. pgvector, Hono, ROS 2)..."
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={15} />
          </button>
        </div>

        <div className="figjam-scroll max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-400">
              No matching nodes found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            results.map((node, idx) => {
              const pal = BRANCH_PALETTES[node.colorId]
              const crumb = getBreadcrumb(node)
              const isActive = idx === activeIndex
              return (
                <button
                  key={node.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectNode(node.id)
                    onClose()
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                    isActive ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        node.level === 0 ? '#0F172A' : pal.primary,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {node.label}
                    </div>
                    {crumb && (
                      <div className="truncate text-[11px] text-slate-400">
                        {crumb}
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] text-slate-500">
                    {node.level === 0
                      ? 'Root'
                      : node.level === 1
                        ? 'Domain'
                        : node.level === 2
                          ? 'Category'
                          : 'Tech'}
                  </span>
                  <ArrowRight
                    size={13}
                    className={`shrink-0 transition ${
                      isActive ? 'text-slate-700' : 'text-transparent'
                    }`}
                  />
                </button>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px] text-slate-400">
          <span>Use ↑↓ to navigate, Enter to zoom to node</span>
          <span className="font-[var(--font-mono)]">{results.length} shown</span>
        </div>
      </div>
    </div>
  )
}
