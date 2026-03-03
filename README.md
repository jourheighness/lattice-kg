# lattice-kg

Drop-in knowledge graph for any project. One command, instant graph.

```bash
npx lattice-kg
```

## What it does

1. **Scans** your project to detect file types
2. **Suggests** a preset (Research, Writing, Code, Data) with appropriate node types, edge types, and parsers
3. **Indexes** your files into a local SQLite knowledge graph
4. **Configures** Claude Code MCP so Claude can query and build your graph
5. **Visualizes** your graph in the browser with an interactive Cytoscape.js viewer

## Commands

```bash
npx lattice-kg              # Initialize or show status
npx lattice-kg init         # Interactive setup with presets
npx lattice-kg viz          # Open graph visualization
npx lattice-kg reindex      # Re-scan all files
npx lattice-kg status       # Show graph stats
npx lattice-kg export       # Export graph data
```

## Presets

| Preset | Best for | Node types | Edge types |
|-|-|-|-|
| Research | Notes, papers, analysis | Concept, Framework, Principle, Insight | SUPPORTS, CONTRADICTS, REFINES, ENABLES |
| Writing | Drafts, docs, content | Topic, Chapter, Character, Theme | RELATES_TO, REFERENCES, PRECEDES, INSPIRES |
| Code | Source code, architecture | Module, Component, Pattern, Decision | DEPENDS_ON, IMPLEMENTS, CONTAINS, ENABLES |
| Data | Structured data, schemas | Entity, Schema, Field, Metric | CONTAINS, TRANSFORMS, VALIDATES, DERIVES_FROM |

## How it works

- **`.lattice/config.json`** — your graph configuration (dirs, types, parsers)
- **`.lattice/lattice.db`** — SQLite knowledge graph (powered by [@fluxgraph/knowledge](https://www.npmjs.com/package/@fluxgraph/knowledge))
- **`.mcp.json`** — Claude Code MCP server registration (auto-configured)

## MCP Integration

Once initialized, Claude Code can:
- Search your knowledge graph
- Add concepts and relationships
- Query related nodes and paths
- Reindex files

## Requirements

- Node.js 20+
