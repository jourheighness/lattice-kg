import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { execFile } from 'node:child_process';
import { getConfigDir, readConfig, getProjectRoot } from '../core/config.js';
import { exportGraph } from '../core/export.js';

const MIME: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

export async function runViz(port = 3838): Promise<void> {
  const configDir = getConfigDir();

  // Export graph data
  console.log('  Exporting graph data...');
  await exportGraph();

  // Resolve viz directory (bundled with package)
  const vizDir = resolveVizDir();
  const graphDataPath = join(configDir, 'graph-data.js');

  if (!existsSync(graphDataPath)) {
    console.error('  Error: No graph data found. Run `lattice reindex` first.');
    process.exit(1);
  }

  const server = createServer((req, res) => {
    const url = req.url || '/';
    const path = url === '/' ? '/index.html' : url;

    // Serve graph-data.js from .lattice/
    if (path === '/graph-data.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(readFileSync(graphDataPath));
      return;
    }

    // Serve viz assets
    const filePath = join(vizDir, path);
    if (existsSync(filePath)) {
      const ext = extname(filePath);
      const mime = MIME[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime });
      res.end(readFileSync(filePath));
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  });

  server.listen(port, () => {
    const url = `http://localhost:${port}`;
    console.log(`  Visualization running at ${url}`);
    console.log('  Press Ctrl+C to stop.\n');

    // Open browser (safe: no user input in arguments)
    const cmd = process.platform === 'darwin' ? 'open' :
                process.platform === 'win32' ? 'start' : 'xdg-open';
    execFile(cmd, [url], () => {});
  });
}

function resolveVizDir(): string {
  // When installed as package: viz/ is sibling to dist/
  const fromDist = join(import.meta.dirname || '', '../../viz');
  if (fromDist && existsSync(fromDist)) return fromDist;

  // Fallback: look relative to cwd
  const fromCwd = join(process.cwd(), 'viz');
  if (existsSync(fromCwd)) return fromCwd;

  console.error('  Error: Could not find visualization assets.');
  process.exit(1);
}
