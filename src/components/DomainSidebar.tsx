import { useState } from 'react'
import { ChevronRight, Compass, Maximize2, PanelRightClose } from 'lucide-react'
import { BRANCH_PALETTES } from '../data/ecosystemData'
import type { MindMapNode } from '../types/mindmap'
import BranchIcon from './BranchIcon'

interface DomainSidebarProps {
  branches: MindMapNode[]
  techCountByBranch: Record<string, number>
  activeBranchId: string | null
  onSelectBranch: (branchId: string) => void
  onFitAll: () => void
}

export default function DomainSidebar({
  branches,
  techCountByBranch,
  activeBranchId,
  onSelectBranch,
  onFitAll,
}: DomainSidebarProps) {
  const [open, setOpen] = useState(true)

  if (!open) {
    return (
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setOpen(true)}
        title="Open 10 Domains navigator"
        className="fixed top-4 right-4 z-30 flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 text-xs font-semibold text-slate-800 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.14)] backdrop-blur-md transition hover:bg-slate-50"
      >
        <Compass size={15} className="text-slate-600" />
        <span>10 Domains</span>
      </button>
    )
  }

  return (
    <aside
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed top-4 right-4 z-30 flex w-64 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.15)] backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Compass size={14} className="text-slate-500" />
          <span className="text-xs font-bold tracking-tight text-slate-900">
            10 Primary Domains
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFitAll}
            title="Fit full ecosystem (0)"
            className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Maximize2 size={12.5} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            title="Collapse domain navigator"
            className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <PanelRightClose size={13.5} />
          </button>
        </div>
      </div>

      <div className="figjam-scroll max-h-[calc(100vh-260px)] overflow-y-auto p-1.5">
        {branches.map((branch) => {
          const pal = BRANCH_PALETTES[branch.colorId]
          const isActive = activeBranchId === branch.id
          const count = techCountByBranch[branch.id] ?? 0
          return (
            <button
              key={branch.id}
              type="button"
              onClick={() => onSelectBranch(branch.id)}
              style={
                isActive
                  ? { backgroundColor: pal.surface, color: pal.text }
                  : undefined
              }
              className={`group flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition ${
                isActive ? 'font-semibold' : 'text-slate-700 hover:bg-slate-100/80'
              }`}
            >
              <span
                style={{ backgroundColor: pal.primary }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
              >
                <BranchIcon iconKey={branch.iconKey} size={12.5} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[11.5px] leading-tight font-medium">
                {branch.label
                  .toLowerCase()
                  .replace(/\b\w/g, (c) => c.toUpperCase())
                  .replace(/\bAi\b/g, 'AI')
                  .replace(/\bLlm\b/g, 'LLM')
                  .replace(/\bDevops\b/g, 'DevOps')
                  .replace(/\bAnd\b/g, '&')}
              </span>
              <span className="font-[var(--font-mono)] text-[10px] text-slate-400">
                {count}
              </span>
              <ChevronRight
                size={12}
                className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500"
              />
            </button>
          )
        })}
      </div>
    </aside>
  )
}
