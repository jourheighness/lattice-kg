import { build } from 'esbuild';

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  sourcemap: true,
  external: [
    'better-sqlite3',
    'chokidar',
    '@inquirer/prompts',
  ],
};

await Promise.all([
  build({
    ...shared,
    entryPoints: ['src/cli/index.ts'],
    outfile: 'dist/cli/index.js',
  }),
  build({
    ...shared,
    entryPoints: ['src/server/mcp-server.ts'],
    outfile: 'dist/server/mcp-server.js',
  }),
]);

console.log('Build complete.');
