import { select, checkbox, confirm } from '@inquirer/prompts';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { scanProject, formatExtensions } from '../core/detect.js';
import { PRESETS, rankPresets } from '../core/presets.js';
import {
  getProjectRoot, getConfigDir, configExists,
  writeConfig, configFromPreset, readConfig,
} from '../core/config.js';
import { getGraph, addSectionNode, closeGraph } from '../core/graph.js';
import { parseFile } from '../core/indexer.js';

export async function runInit(): Promise<void> {
  const root = getProjectRoot();

  if (configExists()) {
    console.log('\n  .lattice/ already exists. Use `lattice reindex` to re-scan files.\n');
    return;
  }

  console.log('\n  lattice \u00b7 knowledge graph for any project\n');

  // Phase 1: Scan
  console.log('  Scanning...');
  const scan = scanProject(root);

  if (scan.totalFiles === 0) {
    console.log('  No indexable files found in this directory.\n');
    return;
  }

  console.log(`  Found: ${formatExtensions(scan.extensionCounts)}\n`);

  // Phase 2: Suggest preset
  const ranked = rankPresets(scan.extensionCounts);
  const topPresetKey = ranked[0][0];

  const presetChoices = Object.entries(PRESETS).map(([key, p]) => ({
    name: `${p.name}${key === topPresetKey ? ' (recommended)' : ''}`,
    value: key,
    description: p.description,
  }));
  presetChoices.push({ name: 'Custom', value: 'custom', description: 'Pick your own node & edge types' });

  const presetKey = await select({
    message: 'What kind of project is this?',
    choices: presetChoices,
    default: topPresetKey,
  });

  let preset = PRESETS[presetKey];
  if (!preset) {
    // Custom — for now, use research as base
    // TODO: interactive type picker
    preset = PRESETS.research;
    console.log('  (Using Research as base — customize in .lattice/config.json)\n');
  }

  // Phase 3: Pick directories
  const dirChoices = scan.directories
    .filter(d => d.fileCount > 0)
    .slice(0, 15)
    .map(d => {
      // Pre-select dirs that have files matching the preset's signal extensions
      const matchCount = preset.signalExtensions.reduce(
        (sum, ext) => sum + (d.extensions.get(ext) || 0), 0
      );
      return {
        name: `${d.path}/`.padEnd(20) + `${d.fileCount} files (${d.topLanguage})`,
        value: d.path,
        checked: matchCount > 0,
      };
    });

  let selectedDirs: string[];
  if (dirChoices.length === 0) {
    selectedDirs = ['.'];
  } else if (dirChoices.length === 1) {
    selectedDirs = [dirChoices[0].value];
    console.log(`  Indexing: ${selectedDirs[0]}/\n`);
  } else {
    selectedDirs = await checkbox({
      message: 'Which directories should lattice index?',
      choices: dirChoices,
    });
    if (selectedDirs.length === 0) selectedDirs = ['.'];
  }

  // Phase 4: Create config
  console.log('\n  Creating .lattice/ ...');
  const config = configFromPreset(preset, selectedDirs);
  writeConfig(config);

  // Phase 5: Index files
  const graph = await getGraph(config);
  let filesIndexed = 0;
  let sectionsCreated = 0;

  for (const dir of config.directories) {
    const dirPath = join(root, dir);
    if (!existsSync(dirPath)) continue;

    // Walk and parse files
    const files = walkDir(dirPath, config.patterns);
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
      } catch (err) {
        // Skip files that fail to parse
      }
    }
  }

  await closeGraph();

  console.log(`  Indexed ${sectionsCreated} sections from ${filesIndexed} files`);

  // Phase 6: Configure Claude Code MCP
  const mcpConfigured = configureMcp(root);
  if (mcpConfigured) {
    console.log('  Configured Claude Code MCP \u2713');
  }

  console.log(`\n  Ready. Run \`npx lattice-kg viz\` to explore your graph.\n`);
}

/** Walk a directory for files matching glob patterns */
function walkDir(dir: string, patterns: string[]): string[] {
  const { readdirSync, statSync } = require('node:fs');
  const { join, extname } = require('node:path');

  const targetExts = new Set(
    patterns
      .map(p => p.match(/\*(\.\w+)$/)?.[1])
      .filter(Boolean) as string[]
  );

  const results: string[] = [];
  function walk(d: string) {
    try {
      for (const entry of readdirSync(d)) {
        if (entry.startsWith('.') || entry === 'node_modules') continue;
        const full = join(d, entry);
        try {
          const stat = statSync(full);
          if (stat.isDirectory()) walk(full);
          else if (targetExts.size === 0 || targetExts.has(extname(entry).toLowerCase())) {
            results.push(full);
          }
        } catch { /* skip */ }
      }
    } catch { /* skip */ }
  }
  walk(dir);
  return results;
}

/** Auto-configure .mcp.json for Claude Code */
function configureMcp(root: string): boolean {
  const mcpPath = join(root, '.mcp.json');
  let mcpConfig: any = {};

  if (existsSync(mcpPath)) {
    try {
      mcpConfig = JSON.parse(readFileSync(mcpPath, 'utf-8'));
    } catch { /* start fresh */ }
  }

  if (!mcpConfig.mcpServers) mcpConfig.mcpServers = {};

  // Don't overwrite if already configured
  if (mcpConfig.mcpServers.lattice) return false;

  mcpConfig.mcpServers.lattice = {
    type: 'stdio',
    command: 'npx',
    args: ['-y', 'lattice-mcp'],
  };

  writeFileSync(mcpPath, JSON.stringify(mcpConfig, null, 2) + '\n');
  return true;
}
