import type { ParsedSection } from '../indexer.js';

const HEADING_RE = /^(#{1,4})\s+(.+)/;

export function parseMarkdown(content: string, _filePath: string): ParsedSection[] {
  const lines = content.split('\n');
  const sections: ParsedSection[] = [];
  let currentHeading: string | null = null;
  let currentLevel: number | null = null;
  let currentLines: string[] = [];
  let lineStart = 1;

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(HEADING_RE);
    if (match) {
      // Flush previous section
      if (currentLines.length > 0 || currentHeading !== null) {
        sections.push({
          heading: currentHeading,
          headingLevel: currentLevel,
          content: currentLines.join('\n').trim(),
          lineStart,
          lineEnd: i, // line before this heading
        });
      }
      currentHeading = match[2].trim();
      currentLevel = match[1].length;
      currentLines = [];
      lineStart = i + 1;
    } else {
      currentLines.push(lines[i]);
    }
  }

  // Flush last section
  if (currentLines.length > 0 || currentHeading !== null) {
    sections.push({
      heading: currentHeading,
      headingLevel: currentLevel,
      content: currentLines.join('\n').trim(),
      lineStart,
      lineEnd: lines.length,
    });
  }

  return sections.filter(s => s.content.length > 0);
}
