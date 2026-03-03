import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { globSync } from 'node:fs';
import { parseMarkdown } from './parsers/markdown.js';
import { parseJson } from './parsers/json-parser.js';
import { parseGeneric } from './parsers/generic.js';
import type { LatticeConfig } from './config.js';
import { getProjectRoot } from './config.js';

export interface ParsedSection {
  heading: string | null;
  headingLevel: number | null;
  content: string;
  lineStart: number;
  lineEnd: number;
}

export type Parser = (content: string, filePath: string) => ParsedSection[];

/** Built-in parser registry */
const PARSERS: Record<string, Parser> = {
  markdown: parseMarkdown,
  json: parseJson,
  generic: parseGeneric,
};

/** Resolve a file extension to a parser using the config's parserMap */
function getParser(filePath: string, parserMap: Record<string, string>): Parser {
  const ext = extname(filePath).toLowerCase();

  // Check exact extension match first
  for (const [pattern, parserName] of Object.entries(parserMap)) {
    if (pattern === '*') continue;
    const patExt = pattern.startsWith('*.') ? pattern.slice(1) : pattern;
    if (ext === patExt) {
      return PARSERS[parserName] || PARSERS.generic;
    }
  }

  // Fallback
  if (parserMap['*']) {
    return PARSERS[parserMap['*']] || PARSERS.generic;
  }
  return PARSERS.generic;
}

/** Parse a single file into sections */
export function parseFile(filePath: string, parserMap: Record<string, string>): ParsedSection[] {
  const content = readFileSync(filePath, 'utf-8');
  const parser = getParser(filePath, parserMap);
  return parser(content, filePath);
}

export interface IndexResult {
  filesIndexed: number;
  sectionsCreated: number;
  errors: string[];
}

/** Discover all files matching config patterns in config directories */
export function discoverFiles(config: LatticeConfig): string[] {
  const root = getProjectRoot();
  const files: string[] = [];

  for (const dir of config.directories) {
    for (const pattern of config.patterns) {
      // Build glob: dir/pattern
      const fullPattern = resolve(root, dir, pattern);
      try {
        const matches = globSync(fullPattern);
        files.push(...matches);
      } catch {
        // globSync may not exist on older Node — fallback to manual walk
        files.push(...walkForPattern(resolve(root, dir), pattern));
      }
    }
  }

  return [...new Set(files)]; // deduplicate
}

/** Simple fallback file walker for pattern matching */
function walkForPattern(dir: string, pattern: string): string[] {
  const { readdirSync, statSync } = require('node:fs');
  const { join, extname: ext } = require('node:path');

  // Extract extension from pattern like "**/*.md"
  const extMatch = pattern.match(/\*(\.\w+)$/);
  const targetExt = extMatch ? extMatch[1] : null;

  const results: string[] = [];
  function walk(d: string) {
    try {
      for (const entry of readdirSync(d)) {
        if (entry.startsWith('.') || entry === 'node_modules') continue;
        const full = join(d, entry);
        try {
          const stat = statSync(full);
          if (stat.isDirectory()) walk(full);
          else if (!targetExt || ext(entry) === targetExt) results.push(full);
        } catch { /* skip */ }
      }
    } catch { /* skip */ }
  }
  walk(dir);
  return results;
}
