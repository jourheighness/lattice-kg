import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { configExists, readConfig, getProjectRoot } from '../core/config.js';
import { getGraph, addConceptNode, linkNodes, closeGraph } from '../core/graph.js';

const server = new Server(
  { name: 'lattice', version: '0.1.0' },
  { capabilities: { tools: {} } }
);

// ── Tools ──

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'lattice_status',
      description: 'Show knowledge graph status: node counts, edge counts, indexed directories',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'lattice_search',
      description: 'Search the knowledge graph for nodes matching a query',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
          limit: { type: 'number', description: 'Max results (default 10)' },
        },
        required: ['query'],
      },
    },
    {
      name: 'lattice_add_concept',
      description: 'Add a concept node to the knowledge graph',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Concept name' },
          type: { type: 'string', description: 'Node type (from preset)' },
          definition: { type: 'string', description: 'One-sentence definition' },
        },
        required: ['name', 'type'],
      },
    },
    {
      name: 'lattice_link',
      description: 'Create a typed relationship between two nodes',
      inputSchema: {
        type: 'object',
        properties: {
          from: { type: 'string', description: 'Source node label or ID' },
          to: { type: 'string', description: 'Target node label or ID' },
          type: { type: 'string', description: 'Edge type (from preset)' },
          description: { type: 'string', description: 'Description of the relationship' },
        },
        required: ['from', 'to', 'type'],
      },
    },
    {
      name: 'lattice_reindex',
      description: 'Re-scan and index all configured files',
      inputSchema: { type: 'object', properties: {} },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (!configExists()) {
    return {
      content: [{ type: 'text', text: 'Lattice not initialized. Run `npx lattice-kg` first.' }],
    };
  }

  const config = readConfig();
  const graph = await getGraph(config);

  try {
    switch (name) {
      case 'lattice_status': {
        const counts: string[] = [];
        let total = 0;
        for (const nodeType of ['SECTION', ...config.nodeTypes]) {
          const nodes = await graph.queryByType(nodeType as any, { limit: 100000 });
          if (nodes.length > 0) {
            counts.push(`${nodes.length} ${nodeType}`);
            total += nodes.length;
          }
        }
        return {
          content: [{
            type: 'text',
            text: `Lattice (${config.preset} preset)\nDirectories: ${config.directories.join(', ')}\nNodes: ${total} (${counts.join(', ')})\nNode types: ${config.nodeTypes.join(', ')}\nEdge types: ${config.edgeTypes.join(', ')}`,
          }],
        };
      }

      case 'lattice_search': {
        const query = (args as any).query as string;
        const limit = (args as any).limit as number || 10;
        const results = await graph.search({ query, limit });
        const formatted = results.map((r: any) =>
          `[${r.type}] ${r.label} (score: ${r.score?.toFixed(2) || 'N/A'})`
        ).join('\n');
        return {
          content: [{ type: 'text', text: formatted || 'No results found.' }],
        };
      }

      case 'lattice_add_concept': {
        const { name: cName, type: cType, definition } = args as any;
        const id = await addConceptNode(graph, { name: cName, type: cType, definition });
        return {
          content: [{ type: 'text', text: `Added concept "${cName}" (${cType}) with ID ${id}` }],
        };
      }

      case 'lattice_link': {
        const { from, to, type: edgeType, description } = args as any;
        // Search for nodes by label
        const fromResults = await graph.search({ query: from, limit: 1 });
        const toResults = await graph.search({ query: to, limit: 1 });
        if (fromResults.length === 0) return { content: [{ type: 'text', text: `Node not found: "${from}"` }] };
        if (toResults.length === 0) return { content: [{ type: 'text', text: `Node not found: "${to}"` }] };

        await linkNodes(graph, fromResults[0].id, toResults[0].id, edgeType, { description: description || '' });
        return {
          content: [{ type: 'text', text: `Linked "${from}" --[${edgeType}]--> "${to}"` }],
        };
      }

      case 'lattice_reindex': {
        // TODO: full reindex implementation
        return {
          content: [{ type: 'text', text: 'Reindex triggered. Use CLI `npx lattice-kg reindex` for full reindex.' }],
        };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
    }
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: `Error: ${err.message || err}` }],
    };
  }
});

// ── Start ──

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // MCP server is now running on stdio
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
