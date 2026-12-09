import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Compass,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FoldVertical,
  GitFork,
  Hand,
  MousePointer2,
  Orbit,
  Redo2,
  RotateCcw,
  Undo2,
  UnfoldVertical,
} from 'lucide-react'
import type { LayoutMode, ToolMode } from '../types/mindmap'

interface BottomDockProps {
  toolMode: ToolMode
  onChangeTool: (mode: ToolMode) => void
  layoutMode: LayoutMode
  onChangeLayout: (mode: LayoutMode) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  showGuides: boolean
  onToggleGuides: () => void
  anyCollapsed: boolean
  onExpandAll: () => void
  onCollapseToCategories: () => void
  onResetLayout: () => void
  onExportSvg: () => void
  onExportJson: () => void
  onCopyOutline: () => void
}

export default function BottomDock({
  toolMode,
  onChangeTool,
  layoutMode,
  onChangeLayout,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showGuides,
  onToggleGuides,
  anyCollapsed,
  onExpandAll,
  onCollapseToCategories,
  onResetLayout,
  onExportSvg,
  onExportJson,
  onCopyOutline,
}: BottomDockProps) {
  const [exportOpen, setExportOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!exportOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false)
      }
    }
    window.addEventListener('mousedown', handleClickOutside)
    return () => window.removeEventListener('mousedown', handleClickOutside)
  }, [exportOpen])

  const handleCopy = () => {
    onCopyOutline()
    setCopied(true)
    setTimeout(() => {
      setCopied(false)
      setExportOpen(false)
    }, 1100)
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white/95 px-2.5 py-2 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.18)] backdrop-blur-md"
    >
      {/* Tool Switcher: Select (V) / Pan (H) */}
      <div className="flex items-center gap-0.5 rounded-xl bg-slate-100/90 p-0.5">
        <button
          type="button"
          onClick={() => onChangeTool('select')}
          title="Select & drag nodes (V)"
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
            toolMode === 'select'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          <MousePointer2 size={15} />
        </button>
        <button
          type="button"
          onClick={() => onChangeTool('pan')}
          title="Hand pan tool (H or hold Space)"
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
            toolMode === 'pan'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          <Hand size={15} />
        </button>
      </div>

      <div className="mx-0.5 h-6 w-px bg-slate-200" />

      {/* Undo / Redo */}
      <button
        type="button"
        disabled={!canUndo}
        onClick={onUndo}
        title="Undo (Cmd/Ctrl+Z)"
        className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 disabled:opacity-35 disabled:hover:bg-transparent"
      >
        <Undo2 size={15} />
      </button>
      <button
        type="button"
        disabled={!canRedo}
        onClick={onRedo}
        title="Redo (Cmd/Ctrl+Shift+Z)"
        className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 disabled:opacity-35 disabled:hover:bg-transparent"
      >
        <Redo2 size={15} />
      </button>

      <div className="mx-0.5 h-6 w-px bg-slate-200" />

      {/* Layout Mode Switcher */}
      <div className="flex items-center gap-0.5 rounded-xl bg-slate-100/90 p-0.5">
        <button
          type="button"
          onClick={() => onChangeLayout('radial')}
          title="Radial hierarchical mind map"
          className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
            layoutMode === 'radial'
              ? 'bg-white text-slate-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          <Orbit size={14} />
          <span>Radial</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeLayout('bilateral')}
          title="Bilateral tree mind map"
          className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
            layoutMode === 'bilateral'
              ? 'bg-white text-slate-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          <GitFork size={14} />
          <span>Tree</span>
        </button>
      </div>

      {/* Guides toggle (Radial) */}
      {layoutMode === 'radial' && (
        <button
          type="button"
          onClick={onToggleGuides}
          title={showGuides ? 'Hide radial guide rings' : 'Show radial guide rings'}
          className={`flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition ${
            showGuides
              ? 'bg-sky-50 text-sky-700'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
          }`}
        >
          <Compass size={14} />
          <span className="hidden md:inline">Guides</span>
        </button>
      )}

      {/* Collapse / Expand All */}
      <button
        type="button"
        onClick={anyCollapsed ? onExpandAll : onCollapseToCategories}
        title={
          anyCollapsed
            ? 'Expand all nodes'
            : 'Collapse leaf technologies to subcategories'
        }
        className="flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
      >
        {anyCollapsed ? (
          <>
            <UnfoldVertical size={14} />
            <span className="hidden md:inline">Expand All</span>
          </>
        ) : (
          <>
            <FoldVertical size={14} />
            <span className="hidden md:inline">Fold Leaves</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onResetLayout}
        title="Auto-tidy & reset positions"
        className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
      >
        <RotateCcw size={14} />
      </button>

      <div className="mx-0.5 h-6 w-px bg-slate-200" />

      {/* Export Dropdown */}
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setExportOpen((v) => !v)}
          className="flex h-8 items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          <Download size={13.5} />
          <span>Export</span>
        </button>

        {exportOpen && (
          <div className="absolute right-0 bottom-full mb-2.5 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl">
            <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Export Editable Mind Map
            </div>
            <button
              type="button"
              onClick={() => {
                onExportSvg()
                setExportOpen(false)
              }}
              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100"
            >
              <FileCode2 size={16} className="mt-0.5 shrink-0 text-blue-600" />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Download Vector SVG
                </div>
                <div className="text-[11px] text-slate-500">
                  Drop directly onto FigJam or Figma for editable layers
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                onExportJson()
                setExportOpen(false)
              }}
              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100"
            >
              <FileJson size={16} className="mt-0.5 shrink-0 text-emerald-600" />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Download JSON Graph
                </div>
                <div className="text-[11px] text-slate-500">
                  Full node coordinates, colors &amp; hierarchy
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100"
            >
              {copied ? (
                <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />
              ) : (
                <Copy size={16} className="mt-0.5 shrink-0 text-violet-600" />
              )}
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  {copied ? 'Copied Markdown Outline' : 'Copy Markdown Outline'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Structured hierarchy of all 10 domains
                </div>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
