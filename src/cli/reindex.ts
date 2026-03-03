import { relative } from 'node:path';
import { readConfig, getProjectRoot, configExists } from '../core/config.js';
import { getGraph, addSectionNode, closeGraph } from '../core/graph.js';
import { discoverFiles, parseFile } from '../core/indexer.js';

export async function runReindex(): Promise<void> {
  if (!configExists()) {
    console.log('\n  No .lattice/ found. Run `npx lattice-kg` to initialize.\n');
    return;
  }

  const config = readConfig();
  const root = getProjectRoot();
  const graph = await getGraph(config);

  console.log('\n  Reindexing...');

  // TODO: Clear existing SECTION nodes before reindexing
  // For now, this will create duplicates — needs dedup logic

  const files = discoverFiles(config);
  let filesIndexed = 0;
  let sectionsCreated = 0;

  for (const filePath of files) {
    try {
      const relPath = relative(root, filePath);
      const sections = parseFile(filePath, config.parserMap);
      for (const section of sections) {
        await addSectionNode(graph, {
          filePath: relPath,
          heading: section.heading,
          content: section.content,
          lineStart: section.lineStart,
          lineEnd: section.lineEnd,
        });
        sectionsCreated++;
      }
      filesIndexed++;
    } catch {
      // Skip files that fail to parse
    }
  }

  await closeGraph();
  console.log(`  Indexed ${sectionsCreated} sections from ${filesIndexed} files\n`);
}
