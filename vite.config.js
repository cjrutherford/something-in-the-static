import { defineConfig } from 'vite';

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
  base: normalizeBase(process.env.BASE_PATH),
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true
  },
  preview: {
    host: '0.0.0.0',
    port: 5173
  }
}));
