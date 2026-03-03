import { readConfig, configExists, getDbPath } from '../core/config.js';
import { getGraph, closeGraph } from '../core/graph.js';
import { existsSync, statSync } from 'node:fs';

export async function runStatus(): Promise<void> {
  if (!configExists()) {
    console.log('\n  No .lattice/ found. Run `npx lattice-kg` to initialize.\n');
    return;
  }

  const config = readConfig();
  const dbPath = getDbPath();

  console.log(`\n  lattice \u00b7 ${config.preset} preset\n`);
  console.log(`  Directories: ${config.directories.join(', ')}`);
  console.log(`  Patterns:    ${config.patterns.join(', ')}`);
  console.log(`  Node types:  ${config.nodeTypes.join(', ')}`);
  console.log(`  Edge types:  ${config.edgeTypes.join(', ')}`);

  if (existsSync(dbPath)) {
    const dbSize = statSync(dbPath).size;
    const sizeLabel = dbSize < 1024 ? `${dbSize}B` :
                      dbSize < 1048576 ? `${(dbSize / 1024).toFixed(1)}KB` :
                      `${(dbSize / 1048576).toFixed(1)}MB`;

    const graph = await getGraph(config);

    // Count nodes by type
    let totalNodes = 0;
    const typeCounts: string[] = [];
    for (const nodeType of ['SECTION', ...config.nodeTypes]) {
      try {
        const nodes = await graph.queryByType(nodeType as any, { limit: 1 });
        // fluxgraph queryByType doesn't return total count easily, so we estimate
        const all = await graph.queryByType(nodeType as any, { limit: 100000 });
        if (all.length > 0) {
          typeCounts.push(`${all.length} ${nodeType.toLowerCase()}s`);
          totalNodes += all.length;
        }
      } catch { /* skip */ }
    }

    console.log(`\n  Database:    ${sizeLabel}`);
    if (typeCounts.length > 0) {
      console.log(`  Nodes:       ${totalNodes} (${typeCounts.join(', ')})`);
    }

    await closeGraph();
  }

  console.log('');
}
