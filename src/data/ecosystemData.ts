import type { BranchColorId, BranchIconKey, BranchPalette } from '../types/mindmap'

export const BRANCH_PALETTES: Record<BranchColorId, BranchPalette> = {
  blue: {
    id: 'blue',
    name: 'Royal Blue',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    surface: '#EFF6FF',
    surfaceAlt: 'rgba(37, 99, 235, 0.045)',
    border: '#93C5FD',
    borderStrong: '#2563EB',
    text: '#1E3A8A',
    badgeBg: '#DBEAFE',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    primary: '#059669',
    primaryHover: '#047857',
    surface: '#ECFDF5',
    surfaceAlt: 'rgba(5, 150, 105, 0.045)',
    border: '#6EE7B7',
    borderStrong: '#059669',
    text: '#064E3B',
    badgeBg: '#D1FAE5',
  },
  violet: {
    id: 'violet',
    name: 'Electric Violet',
    primary: '#7C3AED',
    primaryHover: '#6D28D9',
    surface: '#F5F3FF',
    surfaceAlt: 'rgba(124, 58, 237, 0.045)',
    border: '#C4B5FD',
    borderStrong: '#7C3AED',
    text: '#4C1D95',
    badgeBg: '#EDE9FE',
  },
  amber: {
    id: 'amber',
    name: 'Amber Gold',
    primary: '#D97706',
    primaryHover: '#B45309',
    surface: '#FFFBEB',
    surfaceAlt: 'rgba(217, 119, 6, 0.05)',
    border: '#FCD34D',
    borderStrong: '#D97706',
    text: '#78350F',
    badgeBg: '#FEF3C7',
  },
  cyan: {
    id: 'cyan',
    name: 'Cerulean Cyan',
    primary: '#0284C7',
    primaryHover: '#0369A1',
    surface: '#F0F9FF',
    surfaceAlt: 'rgba(2, 132, 199, 0.045)',
    border: '#7DD3FC',
    borderStrong: '#0284C7',
    text: '#0C4A6E',
    badgeBg: '#E0F2FE',
  },
  rose: {
    id: 'rose',
    name: 'Crimson Rose',
    primary: '#E11D48',
    primaryHover: '#BE123C',
    surface: '#FFF1F2',
    surfaceAlt: 'rgba(225, 29, 72, 0.045)',
    border: '#FDA4AF',
    borderStrong: '#E11D48',
    text: '#881337',
    badgeBg: '#FFE4E6',
  },
  teal: {
    id: 'teal',
    name: 'Deep Teal',
    primary: '#0D9488',
    primaryHover: '#0F766E',
    surface: '#F0FDFA',
    surfaceAlt: 'rgba(13, 148, 136, 0.045)',
    border: '#5EEAD4',
    borderStrong: '#0D9488',
    text: '#134E4A',
    badgeBg: '#CCFBF1',
  },
  fuchsia: {
    id: 'fuchsia',
    name: 'Vivid Fuchsia',
    primary: '#C026D3',
    primaryHover: '#A21CAF',
    surface: '#FDF4FF',
    surfaceAlt: 'rgba(192, 38, 211, 0.045)',
    border: '#F0ABFC',
    borderStrong: '#C026D3',
    text: '#701A75',
    badgeBg: '#FAE8FF',
  },
  indigo: {
    id: 'indigo',
    name: 'Deep Indigo',
    primary: '#4338CA',
    primaryHover: '#3730A3',
    surface: '#EEF2FF',
    surfaceAlt: 'rgba(67, 56, 202, 0.045)',
    border: '#A5B4FC',
    borderStrong: '#4338CA',
    text: '#312E81',
    badgeBg: '#E0E7FF',
  },
  orange: {
    id: 'orange',
    name: 'Burnt Orange',
    primary: '#EA580C',
    primaryHover: '#C2410C',
    surface: '#FFF7ED',
    surfaceAlt: 'rgba(234, 88, 12, 0.045)',
    border: '#FDBA74',
    borderStrong: '#EA580C',
    text: '#7C2D12',
    badgeBg: '#FFEDD5',
  },
}

export const PALETTE_ORDER: BranchColorId[] = [
  'blue',
  'emerald',
  'violet',
  'amber',
  'cyan',
  'rose',
  'teal',
  'fuchsia',
  'indigo',
  'orange',
]

export interface SubcategorySeed {
  id: string
  label: string
  items: string[]
}

export interface BranchSeed {
  id: string
  number: number
  label: string
  colorId: BranchColorId
  iconKey: BranchIconKey
  subcategories: SubcategorySeed[]
}

export const CENTRAL_NODE_TITLE = 'SOFTWARE DEVELOPMENT ECOSYSTEM'

export const ECOSYSTEM_BRANCHES: BranchSeed[] = [
  {
    id: 'frontend',
    number: 1,
    label: 'FRONTEND DEVELOPMENT',
    colorId: 'blue',
    iconKey: 'layout',
    subcategories: [
      {
        id: 'fe-core',
        label: 'Core Web Languages',
        items: ['HTML', 'CSS', 'JavaScript', 'TypeScript'],
      },
      {
        id: 'fe-frameworks',
        label: 'UI Frameworks',
        items: ['React', 'Vue', 'Angular', 'Svelte'],
      },
      {
        id: 'fe-meta',
        label: 'Meta-Frameworks',
        items: ['Next.js', 'Nuxt', 'SvelteKit', 'Astro'],
      },
      {
        id: 'fe-styling',
        label: 'Styling & UI Systems',
        items: ['Tailwind CSS', 'Bootstrap', 'Material UI', 'shadcn/ui'],
      },
      {
        id: 'fe-state',
        label: 'State & Data Fetching',
        items: ['Redux Toolkit', 'Zustand', 'TanStack Query'],
      },
      {
        id: 'fe-motion',
        label: 'Animation & Motion',
        items: ['Framer Motion', 'GSAP'],
      },
      {
        id: 'fe-build',
        label: 'Build Tools & Bundlers',
        items: ['Vite', 'Webpack', 'Turbopack'],
      },
      {
        id: 'fe-testing',
        label: 'Frontend Testing',
        items: ['Jest', 'Vitest', 'Playwright', 'Cypress'],
      },
    ],
  },
  {
    id: 'backend',
    number: 2,
    label: 'BACKEND DEVELOPMENT',
    colorId: 'emerald',
    iconKey: 'server',
    subcategories: [
      {
        id: 'be-runtimes',
        label: 'JS/TS Runtimes',
        items: ['Node.js', 'Bun', 'Deno'],
      },
      {
        id: 'be-languages',
        label: 'Backend Languages',
        items: ['TypeScript', 'Python', 'Go', 'Java', 'PHP', 'Rust'],
      },
      {
        id: 'be-node-fw',
        label: 'Node.js Frameworks',
        items: ['Express', 'NestJS', 'Fastify', 'Hono'],
      },
      {
        id: 'be-python-fw',
        label: 'Python Frameworks',
        items: ['Django', 'FastAPI', 'Flask'],
      },
      {
        id: 'be-enterprise-fw',
        label: 'Multi-Language Frameworks',
        items: ['Spring Boot', 'Laravel', 'Gin'],
      },
      {
        id: 'be-apis',
        label: 'API Protocols',
        items: ['REST', 'GraphQL', 'gRPC', 'WebSocket'],
      },
      {
        id: 'be-auth',
        label: 'Auth & Identity Standards',
        items: ['JWT', 'OAuth', 'OpenID Connect'],
      },
      {
        id: 'be-orms',
        label: 'ORMs & Data Access',
        items: ['Prisma', 'Drizzle', 'TypeORM', 'SQLAlchemy'],
      },
    ],
  },
  {
    id: 'mobile',
    number: 3,
    label: 'MOBILE DEVELOPMENT',
    colorId: 'violet',
    iconKey: 'smartphone',
    subcategories: [
      {
        id: 'mob-rn',
        label: 'React Native Stack',
        items: ['React Native', 'Expo'],
      },
      {
        id: 'mob-flutter',
        label: 'Flutter Stack',
        items: ['Flutter', 'Dart'],
      },
      {
        id: 'mob-android',
        label: 'Native Android',
        items: ['Kotlin', 'Jetpack Compose'],
      },
      {
        id: 'mob-ios',
        label: 'Native iOS',
        items: ['Swift', 'SwiftUI'],
      },
      {
        id: 'mob-hybrid',
        label: 'Hybrid Web-to-Native',
        items: ['Ionic', 'Capacitor'],
      },
      {
        id: 'mob-nav',
        label: 'Navigation & Routing',
        items: ['Expo Router', 'React Navigation'],
      },
      {
        id: 'mob-state',
        label: 'Mobile State Management',
        items: ['Riverpod', 'Bloc', 'Zustand'],
      },
    ],
  },
  {
    id: 'database',
    number: 4,
    label: 'DATABASE ENGINEERING',
    colorId: 'amber',
    iconKey: 'database',
    subcategories: [
      {
        id: 'db-sql',
        label: 'Relational (SQL)',
        items: ['PostgreSQL', 'MySQL', 'SQLite'],
      },
      {
        id: 'db-nosql',
        label: 'Document & NoSQL',
        items: ['MongoDB', 'Firestore', 'DynamoDB'],
      },
      {
        id: 'db-cache',
        label: 'In-Memory & Caching',
        items: ['Redis', 'Valkey'],
      },
      {
        id: 'db-search',
        label: 'Search Engines',
        items: ['Elasticsearch', 'OpenSearch'],
      },
      {
        id: 'db-vector',
        label: 'Vector Databases',
        items: ['Qdrant', 'Pinecone', 'Weaviate', 'pgvector'],
      },
    ],
  },
  {
    id: 'cloud',
    number: 5,
    label: 'CLOUD AND SERVICES',
    colorId: 'cyan',
    iconKey: 'cloud',
    subcategories: [
      {
        id: 'cl-providers',
        label: 'Cloud Providers',
        items: ['AWS', 'Google Cloud', 'Azure'],
      },
      {
        id: 'cl-baas',
        label: 'Backend-as-a-Service',
        items: ['Supabase', 'Firebase', 'Appwrite'],
      },
      {
        id: 'cl-serverless',
        label: 'Serverless & Edge Compute',
        items: ['Cloudflare Workers', 'AWS Lambda'],
      },
      {
        id: 'cl-storage',
        label: 'Object & Media Storage',
        items: ['S3', 'Cloudflare R2', 'Cloudinary'],
      },
      {
        id: 'cl-auth',
        label: 'Auth Providers',
        items: ['Clerk', 'Auth0', 'Keycloak'],
      },
      {
        id: 'cl-payments',
        label: 'Payments & Billing',
        items: ['Stripe', 'Midtrans', 'Xendit'],
      },
      {
        id: 'cl-comms',
        label: 'Email & Messaging',
        items: ['Resend', 'SendGrid', 'Twilio'],
      },
    ],
  },
  {
    id: 'devops',
    number: 6,
    label: 'DEVOPS AND INFRASTRUCTURE',
    colorId: 'rose',
    iconKey: 'container',
    subcategories: [
      {
        id: 'do-os',
        label: 'Operating Systems',
        items: ['Linux'],
      },
      {
        id: 'do-containers',
        label: 'Containerization',
        items: ['Docker', 'Podman'],
      },
      {
        id: 'do-orchestration',
        label: 'Orchestration',
        items: ['Kubernetes'],
      },
      {
        id: 'do-cicd',
        label: 'CI/CD Automation',
        items: ['GitHub Actions', 'GitLab CI', 'Jenkins'],
      },
      {
        id: 'do-proxy',
        label: 'Reverse Proxies & Ingress',
        items: ['Nginx', 'Caddy', 'Traefik'],
      },
      {
        id: 'do-iac',
        label: 'Infrastructure as Code',
        items: ['Terraform', 'Ansible', 'Pulumi'],
      },
      {
        id: 'do-obs',
        label: 'Observability & Monitoring',
        items: ['Prometheus', 'Grafana', 'Sentry'],
      },
      {
        id: 'do-messaging',
        label: 'Message Brokers & Streaming',
        items: ['RabbitMQ', 'Kafka', 'NATS'],
      },
    ],
  },
  {
    id: 'ml',
    number: 7,
    label: 'MACHINE LEARNING',
    colorId: 'teal',
    iconKey: 'brain',
    subcategories: [
      {
        id: 'ml-core',
        label: 'Data Science Core',
        items: ['Python', 'NumPy', 'Pandas'],
      },
      {
        id: 'ml-math',
        label: 'Math & Statistics',
        items: ['Linear Algebra', 'Statistics', 'Probability'],
      },
      {
        id: 'ml-classical',
        label: 'Classical ML',
        items: ['Scikit-learn', 'XGBoost'],
      },
      {
        id: 'ml-dl',
        label: 'Deep Learning Frameworks',
        items: ['PyTorch', 'TensorFlow', 'Keras'],
      },
      {
        id: 'ml-vision',
        label: 'Vision Libraries',
        items: ['OpenCV', 'YOLO'],
      },
      {
        id: 'ml-domains',
        label: 'Applied ML Domains',
        items: ['NLP', 'Computer Vision'],
      },
      {
        id: 'ml-ops',
        label: 'MLOps & Pipelines',
        items: ['MLflow', 'Kubeflow', 'DVC'],
      },
    ],
  },
  {
    id: 'ai-llm',
    number: 8,
    label: 'AI AND LLM ENGINEERING',
    colorId: 'fuchsia',
    iconKey: 'sparkles',
    subcategories: [
      {
        id: 'ai-models',
        label: 'Foundation Models',
        items: ['OpenAI', 'Claude', 'Gemini', 'Llama', 'Qwen'],
      },
      {
        id: 'ai-orchestration',
        label: 'LLM Frameworks',
        items: ['LangChain', 'LangGraph', 'LlamaIndex'],
      },
      {
        id: 'ai-agents-fw',
        label: 'Agent Frameworks',
        items: ['CrewAI', 'AutoGen', 'Pydantic AI'],
      },
      {
        id: 'ai-inference',
        label: 'Local Inference & Serving',
        items: ['Ollama', 'vLLM', 'llama.cpp'],
      },
      {
        id: 'ai-foundations',
        label: 'Core Architecture',
        items: ['Embeddings', 'Transformers'],
      },
      {
        id: 'ai-retrieval',
        label: 'Retrieval & Search',
        items: ['RAG', 'Vector Search', 'Reranking'],
      },
      {
        id: 'ai-capabilities',
        label: 'Agent Capabilities',
        items: ['AI Agents', 'Tool Calling', 'Function Calling'],
      },
      {
        id: 'ai-evals',
        label: 'LLM Observability',
        items: ['LangSmith', 'Langfuse'],
      },
    ],
  },
  {
    id: 'software-eng',
    number: 9,
    label: 'SOFTWARE ENGINEERING',
    colorId: 'indigo',
    iconKey: 'code',
    subcategories: [
      {
        id: 'se-dsa',
        label: 'CS Fundamentals',
        items: ['Data Structures and Algorithms'],
      },
      {
        id: 'se-oop',
        label: 'Object-Oriented Paradigm',
        items: ['Object Oriented Programming'],
      },
      {
        id: 'se-fp',
        label: 'Functional Paradigm',
        items: ['Functional Programming'],
      },
      {
        id: 'se-craft',
        label: 'Code Craftsmanship',
        items: ['SOLID', 'Clean Code', 'Design Patterns'],
      },
      {
        id: 'se-arch',
        label: 'Architecture Patterns',
        items: ['Clean Architecture', 'DDD', 'CQRS'],
      },
      {
        id: 'se-distributed',
        label: 'Distributed Systems',
        items: ['Microservices', 'Event Driven Architecture'],
      },
      {
        id: 'se-testing',
        label: 'Quality Assurance',
        items: ['Unit Testing', 'Integration Testing', 'E2E Testing'],
      },
      {
        id: 'se-security',
        label: 'Application Security',
        items: ['OWASP', 'API Security'],
      },
      {
        id: 'se-workflow',
        label: 'Version Control & Specs',
        items: ['Git', 'GitHub', 'OpenAPI'],
      },
    ],
  },
  {
    id: 'emerging',
    number: 10,
    label: 'EMERGING TECHNOLOGIES',
    colorId: 'orange',
    iconKey: 'cpu',
    subcategories: [
      {
        id: 'em-web3',
        label: 'Web3 & Distributed Ledger',
        items: ['Blockchain', 'Solidity', 'Web3'],
      },
      {
        id: 'em-iot',
        label: 'Embedded & IoT',
        items: ['IoT', 'MQTT', 'ESP32'],
      },
      {
        id: 'em-robotics',
        label: 'Autonomous Robotics',
        items: ['Robotics', 'ROS 2'],
      },
      {
        id: 'em-spatial',
        label: 'Spatial Computing',
        items: ['AR', 'VR', 'WebXR'],
      },
      {
        id: 'em-wasm',
        label: 'Portable Bytecode',
        items: ['WebAssembly'],
      },
      {
        id: 'em-edge',
        label: 'Distributed Edge',
        items: ['Edge Computing'],
      },
      {
        id: 'em-serverless',
        label: 'Event-Driven Compute',
        items: ['Serverless Computing'],
      },
    ],
  },
]
