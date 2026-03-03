import { configExists } from '../core/config.js';

const args = process.argv.slice(2);
const command = args[0] || '';

async function main() {
  switch (command) {
    case 'init': {
      const { runInit } = await import('./init.js');
      await runInit();
      break;
    }
    case 'viz': {
      const { runViz } = await import('./viz.js');
      const port = parseInt(args[1] || '3838', 10);
      await runViz(port);
      break;
    }
    case 'status': {
      const { runStatus } = await import('./status.js');
      await runStatus();
      break;
    }
    case 'reindex': {
      const { runReindex } = await import('./reindex.js');
      await runReindex();
      break;
    }
    case 'export': {
      const { exportGraph } = await import('../core/export.js');
      console.log('  Exporting graph data...');
      await exportGraph();
      console.log('  Done. Graph data written to .lattice/graph-data.js\n');
      break;
    }
    case 'help':
    case '--help':
    case '-h': {
      printHelp();
      break;
    }
    default: {
      // No command: init if needed, else show status
      if (!configExists()) {
        const { runInit } = await import('./init.js');
        await runInit();
      } else {
        const { runStatus } = await import('./status.js');
        await runStatus();
      }
    }
  }
}

function printHelp() {
  console.log(`
  lattice \u00b7 knowledge graph for any project

  Usage:
    npx lattice-kg              Initialize (first run) or show status
    npx lattice-kg init         Interactive setup with presets
    npx lattice-kg viz [port]   Open graph visualization (default: 3838)
    npx lattice-kg reindex      Re-scan and index all files
    npx lattice-kg export       Export graph-data.js
    npx lattice-kg status       Show graph stats
    npx lattice-kg help         Show this help
`);
}

main().catch(err => {
  console.error('  Error:', err.message || err);
  process.exit(1);
});
