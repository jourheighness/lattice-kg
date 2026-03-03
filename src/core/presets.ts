export interface Preset {
  name: string;
  description: string;
  nodeTypes: string[];
  edgeTypes: string[];
  filePatterns: string[];
  parserMap: Record<string, string>;
  features: {
    autoDetectConcepts: boolean;
    hypothesisTracking: boolean;
    fileWatching: boolean;
  };
  /** Heuristic: preset matches if project has ≥ threshold ratio of these extensions */
  signalExtensions: string[];
}

export const PRESETS: Record<string, Preset> = {
  research: {
    name: 'Research',
    description: 'Concepts, insights, hypotheses from markdown notes',
    nodeTypes: ['Concept', 'Framework', 'Principle', 'Insight', 'Finding', 'Source'],
    edgeTypes: ['SUPPORTS', 'CONTRADICTS', 'REFINES', 'ENABLES', 'EVIDENCES', 'CONTAINS', 'RELATES_TO'],
    filePatterns: ['**/*.md', '**/*.txt'],
    parserMap: { '*.md': 'markdown', '*.txt': 'markdown', '*': 'generic' },
    features: { autoDetectConcepts: true, hypothesisTracking: true, fileWatching: true },
    signalExtensions: ['.md', '.txt'],
  },
  writing: {
    name: 'Writing',
    description: 'Topics, themes, narrative from drafts & docs',
    nodeTypes: ['Topic', 'Chapter', 'Character', 'Theme', 'Reference', 'Note'],
    edgeTypes: ['RELATES_TO', 'REFERENCES', 'CONTAINS', 'PRECEDES', 'INSPIRES', 'CONTRADICTS'],
    filePatterns: ['**/*.md', '**/*.txt'],
    parserMap: { '*.md': 'markdown', '*.txt': 'markdown', '*': 'generic' },
    features: { autoDetectConcepts: true, hypothesisTracking: false, fileWatching: true },
    signalExtensions: ['.md', '.txt'],
  },
  code: {
    name: 'Code',
    description: 'Modules, patterns, decisions from source code',
    nodeTypes: ['Module', 'Component', 'Pattern', 'Decision', 'Concept', 'Interface'],
    edgeTypes: ['DEPENDS_ON', 'IMPLEMENTS', 'CONTAINS', 'RELATES_TO', 'ENABLES', 'REFINES'],
    filePatterns: ['**/*.ts', '**/*.js', '**/*.py', '**/*.rs', '**/*.go', '**/*.md'],
    parserMap: { '*.md': 'markdown', '*.json': 'json', '*.yaml': 'json', '*.yml': 'json', '*': 'generic' },
    features: { autoDetectConcepts: true, hypothesisTracking: false, fileWatching: true },
    signalExtensions: ['.ts', '.js', '.py', '.rs', '.go', '.java', '.rb', '.swift'],
  },
  data: {
    name: 'Data',
    description: 'Entities, schemas, relationships from structured data',
    nodeTypes: ['Entity', 'Schema', 'Field', 'Source', 'Transformation', 'Metric'],
    edgeTypes: ['CONTAINS', 'DEPENDS_ON', 'TRANSFORMS', 'RELATES_TO', 'VALIDATES', 'DERIVES_FROM'],
    filePatterns: ['**/*.json', '**/*.yaml', '**/*.yml', '**/*.csv', '**/*.md'],
    parserMap: { '*.json': 'json', '*.yaml': 'json', '*.yml': 'json', '*.md': 'markdown', '*': 'generic' },
    features: { autoDetectConcepts: true, hypothesisTracking: false, fileWatching: true },
    signalExtensions: ['.json', '.yaml', '.yml', '.csv', '.xml'],
  },
};

/** Score each preset against detected file extensions. Returns sorted [presetKey, score][] */
export function rankPresets(extensionCounts: Map<string, number>): [string, number][] {
  const total = [...extensionCounts.values()].reduce((a, b) => a + b, 0) || 1;
  return Object.entries(PRESETS)
    .map(([key, preset]) => {
      const matchCount = preset.signalExtensions.reduce(
        (sum, ext) => sum + (extensionCounts.get(ext) || 0), 0
      );
      return [key, matchCount / total] as [string, number];
    })
    .sort((a, b) => b[1] - a[1]);
}
