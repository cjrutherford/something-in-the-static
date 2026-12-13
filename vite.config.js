import { defineConfig } from 'vite';
import registry from './art-source/illustrations.json' with { type: 'json' };
import { approvedPortraits } from './scripts/approved-portraits.mjs';

// Deploy under a subpath with:
//   BASE_PATH=/repo-name/ npm run build
// Root hosting stays the default.
function normalizeBase(value) {
  if (!value || value === '/') return '/';
  if (value === './' || value === '.') return './';
  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

export default defineConfig(() => ({
  define: { __CODEX_PORTRAITS__: JSON.stringify(approvedPortraits(registry)) },
  base: normalizeBase(process.env.BASE_PATH),
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Native build output contains thousands of generated files. Watching it
    // exhausts inotify handles (ENOSPC) on Linux dev machines and the app
    // source does not depend on it.
    watch: {
      ignored: [
        '**/android/**',
        '**/dist-desktop/**',
        '**/release/**',
        '**/.agents/**',
        '**/art-source/**',
        '**/docs/**',
        '**/tests/**',
        '**/.github/**',
        '**/scripts/**',
        '**/electron/**',
        '**/build/**',
        '**/deploy/**'
      ]
    }
  },
  preview: {
    host: '0.0.0.0',
    port: 5173
  }
}));
