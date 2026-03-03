import { KnowledgeGraph, SQLiteAdapter } from '@fluxgraph/knowledge';
import { getDbPath } from './config.js';
import type { LatticeConfig } from './config.js';

let _graph: KnowledgeGraph | null = null;
let _adapter: SQLiteAdapter | null = null;

export async function getGraph(config?: LatticeConfig): Promise<KnowledgeGraph> {
  if (_graph) return _graph;

  const dbPath = getDbPath();
  _adapter = new SQLiteAdapter({ connection: dbPath });
  _graph = new KnowledgeGraph(_adapter);
  await _graph.initialize();

  return _graph;
}

export async function closeGraph(): Promise<void> {
  if (_adapter) {
    // SQLiteAdapter closes DB on finalize
    _graph = null;
    _adapter = null;
  }
}

/** Add a section as a node in the graph */
export async function addSectionNode(
  graph: KnowledgeGraph,
  opts: {
    filePath: string;
    heading: string | null;
    content: string;
    lineStart: number;
    lineEnd: number;
    nodeType?: string;
  }
): Promise<string> {
  const label = opts.heading || opts.filePath.split('/').pop() || 'Untitled';
  const node = await graph.addNode({
    type: 'SECTION' as any,
    label,
    properties: {
      filePath: opts.filePath,
      heading: opts.heading || '',
      lineStart: opts.lineStart,
      lineEnd: opts.lineEnd,
      contentPreview: opts.content.slice(0, 200),
      contentLength: opts.content.length,
    },
  });
  return node.id;
}

/** Add a concept node */
export async function addConceptNode(
  graph: KnowledgeGraph,
  opts: {
    name: string;
    type: string;
    definition?: string;
    aliases?: string[];
  }
): Promise<string> {
  const node = await graph.addNode({
    type: opts.type as any,
    label: opts.name,
    properties: {
      definition: opts.definition || '',
      aliases: (opts.aliases || []).join(', '),
    },
  });
  return node.id;
}

/** Link two nodes */
export async function linkNodes(
  graph: KnowledgeGraph,
  fromId: string,
  toId: string,
  edgeType: string,
  properties?: Record<string, any>
): Promise<void> {
  await graph.addEdge({
    type: edgeType as any,
    fromNodeId: fromId,
    toNodeId: toId,
    properties: properties || {},
  });
}
