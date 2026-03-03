import type { ParsedSection } from '../indexer.js';

export function parseGeneric(content: string, filePath: string): ParsedSection[] {
  const name = filePath.split('/').pop() || 'file';
  const lines = content.split('\n');
  return [{
    heading: name,
    headingLevel: null,
    content: content.trim(),
    lineStart: 1,
    lineEnd: lines.length,
  }];
}
