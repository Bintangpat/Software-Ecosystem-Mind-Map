import { BRANCH_PALETTES } from '../data/ecosystemData'
import type { LayoutMode, MindMapNode, RadialSectorMeta } from '../types/mindmap'
import {
  buildConnectorPath,
  computeBounds,
  getChildrenMap,
  getVisibleNodeIds,
} from './layoutEngine'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function sectorPath(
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

/**
 * Generates a crisp, self-contained vector SVG file of the entire mind map.
 * Importing this SVG into FigJam or Figma creates editable vector shapes, paths, and text.
 */
export function generateMindMapSvg(
  nodes: Record<string, MindMapNode>,
  layoutMode: LayoutMode,
  sectors: RadialSectorMeta[],
  rings: [number, number, number],
): string {
  const visibleIds = getVisibleNodeIds(nodes)
  const visibleNodes = Object.values(nodes).filter((n) => visibleIds.has(n.id))
  const bounds = computeBounds(
    Object.fromEntries(visibleNodes.map((n) => [n.id, n])),
  )

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bounds.minX.toFixed(0)} ${bounds.minY.toFixed(0)} ${bounds.width.toFixed(0)} ${bounds.height.toFixed(0)}" width="${Math.round(bounds.width)}" height="${Math.round(bounds.height)}" style="background:#F8F9FB;font-family:Inter,system-ui,-apple-system,sans-serif">`,
  )

  // Optional radial sector washes and guide rings
  if (layoutMode === 'radial' && sectors.length > 0) {
    parts.push('<g id="radial-guides">')
    for (const sec of sectors) {
      const pal = BRANCH_PALETTES[sec.colorId]
      parts.push(
        `<path d="${sectorPath(sec.startAngle, sec.endAngle, 160, rings[2] + 190)}" fill="${pal.primary}" fill-opacity="0.04" />`,
      )
    }
    for (const r of rings) {
      parts.push(
        `<circle cx="0" cy="0" r="${r}" fill="none" stroke="#CBD5E1" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="8 8" />`,
      )
    }
    parts.push('</g>')
  }

  // Connectors
  parts.push('<g id="connectors" fill="none" stroke-linecap="round">')
  for (const node of visibleNodes) {
    if (!node.parentId || !visibleIds.has(node.parentId)) continue
    const parent = nodes[node.parentId]
    if (!parent) continue
    const pal = BRANCH_PALETTES[node.colorId]
    const d = buildConnectorPath(parent, node, layoutMode)
    const sw = node.level === 1 ? 3.5 : node.level === 2 ? 2.2 : 1.5
    const op = node.level === 1 ? 0.92 : node.level === 2 ? 0.72 : 0.52
    parts.push(
      `<path d="${d}" stroke="${pal.primary}" stroke-width="${sw}" stroke-opacity="${op}" />`,
    )
  }
  parts.push('</g>')

  // Nodes
  parts.push('<g id="nodes">')
  for (const node of visibleNodes) {
    const pal = BRANCH_PALETTES[node.colorId]
    const rx = node.x - node.width / 2
    const ry = node.y - node.height / 2

    if (node.level === 0) {
      parts.push(`<g id="node-${escapeXml(node.id)}">`)
      parts.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${node.width}" height="${node.height}" rx="22" fill="#0F172A" stroke="#334155" stroke-width="2" />`,
      )
      parts.push(
        `<text x="${node.x.toFixed(1)}" y="${(node.y - 6).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-size="18" font-weight="800" letter-spacing="0.6">${escapeXml(node.label)}</text>`,
      )
      if (node.subtitle) {
        parts.push(
          `<text x="${node.x.toFixed(1)}" y="${(node.y + 22).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#94A3B8" font-size="12" font-weight="500">${escapeXml(node.subtitle)}</text>`,
        )
      }
      parts.push('</g>')
    } else if (node.level === 1) {
      parts.push(`<g id="node-${escapeXml(node.id)}">`)
      parts.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${node.width}" height="${node.height}" rx="16" fill="${pal.primary}" />`,
      )
      const numPrefix = node.branchNumber
        ? `${String(node.branchNumber).padStart(2, '0')} · `
        : ''
      parts.push(
        `<text x="${node.x.toFixed(1)}" y="${(node.y + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-size="13.5" font-weight="700" letter-spacing="0.35">${escapeXml(numPrefix + node.label)}</text>`,
      )
      parts.push('</g>')
    } else if (node.level === 2) {
      parts.push(`<g id="node-${escapeXml(node.id)}">`)
      parts.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${node.width}" height="${node.height}" rx="11" fill="${pal.surface}" stroke="${pal.border}" stroke-width="1.6" />`,
      )
      parts.push(
        `<text x="${node.x.toFixed(1)}" y="${(node.y + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${pal.text}" font-size="12.5" font-weight="600">${escapeXml(node.label)}</text>`,
      )
      parts.push('</g>')
    } else {
      parts.push(`<g id="node-${escapeXml(node.id)}">`)
      parts.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${node.width}" height="${node.height}" rx="9" fill="#FFFFFF" stroke="${pal.border}" stroke-width="1.4" />`,
      )
      parts.push(
        `<circle cx="${(rx + 14).toFixed(1)}" cy="${node.y.toFixed(1)}" r="3.5" fill="${pal.primary}" />`,
      )
      parts.push(
        `<text x="${(node.x + 5).toFixed(1)}" y="${(node.y + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#0F172A" font-size="12" font-weight="500">${escapeXml(node.label)}</text>`,
      )
      parts.push('</g>')
    }
  }
  parts.push('</g>')
  parts.push('</svg>')
  return parts.join('\n')
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Generates an indented Markdown hierarchy outline of the mind map.
 */
export function generateMarkdownOutline(
  nodes: Record<string, MindMapNode>,
): string {
  const childrenMap = getChildrenMap(nodes)
  const lines: string[] = []
  const root = nodes['root']
  if (!root) return ''

  lines.push(`# ${root.label}`)
  const primaries = childrenMap['root'] ?? []
  for (const primary of primaries) {
    const prefix = primary.branchNumber ? `${primary.branchNumber}. ` : ''
    lines.push(`\n## ${prefix}${primary.label}`)
    const subs = childrenMap[primary.id] ?? []
    for (const sub of subs) {
      const leaves = childrenMap[sub.id] ?? []
      if (leaves.length > 0) {
        lines.push(`- **${sub.label}**: ${leaves.map((l) => l.label).join(', ')}`)
      } else {
        lines.push(`- **${sub.label}**`)
      }
    }
  }
  return lines.join('\n')
}
