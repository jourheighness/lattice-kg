import { readdirSync, statSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

/** Directories to always skip */
const SKIP_DIRS = new Set([
  'node_modules', '.git', '.svn', '.hg', 'dist', 'build', 'out',
  '.next', '.nuxt', '.output', '__pycache__', '.venv', 'venv',
  'vendor', 'target', '.lattice', '.claude', '.idea', '.vscode',
  'coverage', '.turbo', '.cache',
]);

/** Files to always skip */
const SKIP_FILES = new Set([
  '.DS_Store', 'Thumbs.db', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
]);

export interface DirSummary {
  path: string;
  fileCount: number;
  extensions: Map<string, number>;
  topLanguage: string;
}

export interface ProjectScan {
  /** Extension → count across entire project */
  extensionCounts: Map<string, number>;
  /** Directories with indexable content, sorted by file count desc */
  directories: DirSummary[];
  /** Total file count */
  totalFiles: number;
}

/** Simple extension → language label mapping (covers common cases) */
const EXT_LABELS: Record<string, string> = {
  '.md': 'Markdown', '.txt': 'Text', '.rst': 'reStructuredText',
  '.json': 'JSON', '.yaml': 'YAML', '.yml': 'YAML', '.toml': 'TOML',
  '.csv': 'CSV', '.xml': 'XML',
  '.ts': 'TypeScript', '.tsx': 'TypeScript', '.js': 'JavaScript', '.jsx': 'JavaScript',
  '.mjs': 'JavaScript', '.cjs': 'JavaScript',
  '.py': 'Python', '.rb': 'Ruby', '.rs': 'Rust', '.go': 'Go',
  '.java': 'Java', '.kt': 'Kotlin', '.swift': 'Swift', '.c': 'C',
  '.cpp': 'C++', '.h': 'C/C++', '.cs': 'C#', '.php': 'PHP',
  '.r': 'R', '.jl': 'Julia', '.lua': 'Lua', '.sh': 'Shell',
  '.sql': 'SQL', '.graphql': 'GraphQL', '.proto': 'Protobuf',
  '.html': 'HTML', '.css': 'CSS', '.scss': 'Sass', '.less': 'Less',
  '.svg': 'SVG', '.vue': 'Vue', '.svelte': 'Svelte',
};

/** Binary/non-indexable extensions */
const BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.avif',
  '.mp3', '.mp4', '.wav', '.avi', '.mov', '.mkv',
  '.zip', '.tar', '.gz', '.bz2', '.7z', '.rar',
  '.woff', '.woff2', '.ttf', '.otf', '.eot',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.pptx',
  '.exe', '.dll', '.so', '.dylib', '.wasm',
  '.db', '.sqlite', '.sqlite3',
  '.map',
]);

function isIndexable(ext: string): boolean {
  return ext !== '' && !BINARY_EXTS.has(ext);
}

export function scanProject(root: string, maxDepth = 4): ProjectScan {
  const extensionCounts = new Map<string, number>();
  const dirMap = new Map<string, DirSummary>();
  let totalFiles = 0;

  function walk(dir: string, depth: number, relDir: string) {
    if (depth > maxDepth) return;
    let entries;
    try { entries = readdirSync(dir); } catch { return; }

    for (const name of entries) {
      if (name.startsWith('.') && SKIP_DIRS.has(name)) continue;
      if (SKIP_DIRS.has(name)) continue;
      if (SKIP_FILES.has(name)) continue;

      const full = join(dir, name);
      let stat;
      try { stat = statSync(full); } catch { continue; }

      if (stat.isDirectory()) {
        walk(full, depth + 1, relDir ? `${relDir}/${name}` : name);
      } else if (stat.isFile()) {
        const ext = extname(name).toLowerCase();
        if (!isIndexable(ext)) continue;

        totalFiles++;
        extensionCounts.set(ext, (extensionCounts.get(ext) || 0) + 1);

        // Track per top-level directory (or root for top-level files)
        const topDir = relDir.split('/')[0] || '.';
        if (!dirMap.has(topDir)) {
          dirMap.set(topDir, { path: topDir, fileCount: 0, extensions: new Map(), topLanguage: '' });
        }
        const ds = dirMap.get(topDir)!;
        ds.fileCount++;
        ds.extensions.set(ext, (ds.extensions.get(ext) || 0) + 1);
      }
    }
  }

  walk(root, 0, '');

  // Compute top language per directory
  for (const ds of dirMap.values()) {
    let maxExt = '';
    let maxCount = 0;
    for (const [ext, count] of ds.extensions) {
      if (count > maxCount) { maxCount = count; maxExt = ext; }
    }
    ds.topLanguage = EXT_LABELS[maxExt] || maxExt;
  }

  const directories = [...dirMap.values()].sort((a, b) => b.fileCount - a.fileCount);

  return { extensionCounts, directories, totalFiles };
}

/** Format extension counts for display: "23 .md (Markdown)  8 .json  4 .py (Python)" */
export function formatExtensions(counts: Map<string, number>, limit = 6): string {
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
  return sorted
    .map(([ext, count]) => {
      const label = EXT_LABELS[ext];
      return label ? `${count} ${ext} (${label})` : `${count} ${ext}`;
    })
    .join('  ');
}
