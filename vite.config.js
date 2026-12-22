import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import registry from './art-source/illustrations.json' with { type: 'json' };
import { approvedPortraits } from './scripts/approved-portraits.mjs';

const pkgVersion = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
).version;

function emitVersionManifest() {
  return {
    name: 'emit-version-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${JSON.stringify({ version: pkgVersion, builtAt: new Date().toISOString() })}\n`
      });
    }
  };
}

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
  define: {
    __APP_VERSION__: JSON.stringify(pkgVersion),
    __CODEX_PORTRAITS__: JSON.stringify(approvedPortraits(registry))
  },
  plugins: [emitVersionManifest()],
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
