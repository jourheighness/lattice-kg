import type { ParsedSection } from '../indexer.js';

export function parseJson(content: string, filePath: string): ParsedSection[] {
  try {
    const data = JSON.parse(content);
    if (typeof data !== 'object' || data === null) {
      return [wholeFile(content, filePath)];
    }

    if (Array.isArray(data)) {
      // Array: each item becomes a section
      return data.map((item, i) => ({
        heading: `[${i}]`,
        headingLevel: 1,
        content: typeof item === 'object' ? JSON.stringify(item, null, 2) : String(item),
        lineStart: 1,
        lineEnd: 1,
      })).filter(s => s.content.length > 0);
    }

    // Object: each top-level key becomes a section
    return Object.entries(data).map(([key, value]) => ({
      heading: key,
      headingLevel: 1,
      content: typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value),
      lineStart: 1,
      lineEnd: 1,
    })).filter(s => s.content.length > 0);
  } catch {
    return [wholeFile(content, filePath)];
  }
}

function wholeFile(content: string, filePath: string): ParsedSection {
  const name = filePath.split('/').pop() || 'file';
  return {
    heading: name,
    headingLevel: null,
    content,
    lineStart: 1,
    lineEnd: content.split('\n').length,
  };
}
