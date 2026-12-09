import React from 'react'
import { BRANCH_PALETTES } from '../data/ecosystemData'
import type {
  LayoutMode,
  MindMapNode,
  RadialSectorMeta,
} from '../types/mindmap'
import { buildConnectorPath } from '../utils/layoutEngine'

interface ConnectorLayerProps {
  nodes: Record<string, MindMapNode>
  visibleIds: Set<string>
  sectors: RadialSectorMeta[]
  rings: [number, number, number]
  layoutMode: LayoutMode
  showGuides: boolean
  highlightedIds: Set<string> | null
}

function buildSectorArc(
  startAngle: number,
  endAngle: number,
  innerR: number,
  outerR: number,
): string {
  const x1 = outerR * Math.cos(startAngle)
  const y1 = outerR * Math.sin(startAngle)
  const x2 = outerR * Math.cos(endAngle)
  const y2 = outerR * Math.sin(endAngle)
  const x3 = innerR * Math.cos(endAngle)
  const y3 = innerR * Math.sin(endAngle)
  const x4 = innerR * Math.cos(startAngle)
  const y4 = innerR * Math.sin(startAngle)
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`
}

const ConnectorLayer = React.memo(function ConnectorLayer({
  nodes,
  visibleIds,
  sectors,
  rings,
  layoutMode,
  showGuides,
  highlightedIds,
}: ConnectorLayerProps) {
  const edges: Array<{
    id: string
    d: string
    color: string
    width: number
    opacity: number
    isHighlighted: boolean
  }> = []

  const hasHighlight = highlightedIds !== null && highlightedIds.size > 0

  for (const id of visibleIds) {
    const child = nodes[id]
    if (!child || !child.parentId || !visibleIds.has(child.parentId)) continue
    const parent = nodes[child.parentId]
    if (!parent) continue

    const pal = BRANCH_PALETTES[child.colorId]
    const isHighlighted =
      hasHighlight &&
      highlightedIds.has(child.id) &&
      highlightedIds.has(parent.id)

    const baseWidth = child.level === 1 ? 3.5 : child.level === 2 ? 2.2 : 1.5
    const baseOpacity =
      child.level === 1 ? 0.9 : child.level === 2 ? 0.68 : 0.48

    edges.push({
      id: `${parent.id}->${child.id}`,
      d: buildConnectorPath(parent, child, layoutMode),
      color: pal.primary,
      width: isHighlighted ? baseWidth + 1.2 : baseWidth,
      opacity: hasHighlight ? (isHighlighted ? 1 : 0.14) : baseOpacity,
      isHighlighted,
    })
  }

  // Sort so highlighted connectors draw on top
  edges.sort((a, b) => Number(a.isHighlighted) - Number(b.isHighlighted))

  return (
    <svg
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
      width={1}
      height={1}
      style={{ overflow: 'visible' }}
    >
      {/* Radial territory washes & concentric architectural rings */}
      {showGuides && layoutMode === 'radial' && sectors.length > 0 && (
        <g>
          {sectors.map((sec) => {
            const pal = BRANCH_PALETTES[sec.colorId]
            return (
              <path
                key={sec.branchId}
                d={buildSectorArc(
                  sec.startAngle,
                  sec.endAngle,
                  150,
                  rings[2] + 210,
                )}
                fill={pal.primary}
                fillOpacity={0.038}
              />
            )
          })}
          {rings.map((r, idx) => (
            <circle
              key={r}
              cx={0}
              cy={0}
              r={r}
              fill="none"
              stroke="#CBD5E1"
              strokeOpacity={idx === 0 ? 0.52 : 0.38}
              strokeWidth={1.5}
              strokeDasharray={idx === 0 ? '6 6' : '10 10'}
            />
          ))}
          {/* Subtle ring labels along the north axis */}
          <text
            x={0}
            y={-(rings[0] - 18)}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize={11}
            fontWeight={600}
            letterSpacing={1.4}
          >
            PRIMARY DOMAINS
          </text>
          <text
            x={0}
            y={-(rings[1] - 18)}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize={11}
            fontWeight={600}
            letterSpacing={1.4}
          >
            SUBCATEGORIES
          </text>
          <text
            x={0}
            y={-(rings[2] - 18)}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize={11}
            fontWeight={600}
            letterSpacing={1.4}
          >
            TECHNOLOGIES & TOOLS
          </text>
        </g>
      )}

      {/* Curved hierarchical parent-child connectors */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {edges.map((edge) => (
          <path
            key={edge.id}
            d={edge.d}
            stroke={edge.color}
            strokeWidth={edge.width}
            strokeOpacity={edge.opacity}
          />
        ))}
      </g>
    </svg>
  )
})

export default ConnectorLayer
