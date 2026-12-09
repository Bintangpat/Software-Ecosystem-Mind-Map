import {
  Brain,
  Cloud,
  Code2,
  Container,
  Cpu,
  Database,
  Layout,
  Server,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import type { BranchIconKey } from '../types/mindmap'

interface BranchIconProps {
  iconKey?: BranchIconKey
  className?: string
  size?: number
}

export default function BranchIcon({
  iconKey,
  className = '',
  size = 16,
}: BranchIconProps) {
  const props = { size, className, strokeWidth: 2.2 }
  switch (iconKey) {
    case 'layout':
      return <Layout {...props} />
    case 'server':
      return <Server {...props} />
    case 'smartphone':
      return <Smartphone {...props} />
    case 'database':
      return <Database {...props} />
    case 'cloud':
      return <Cloud {...props} />
    case 'container':
      return <Container {...props} />
    case 'brain':
      return <Brain {...props} />
    case 'sparkles':
      return <Sparkles {...props} />
    case 'code':
      return <Code2 {...props} />
    case 'cpu':
      return <Cpu {...props} />
    default:
      return <Code2 {...props} />
  }
}
