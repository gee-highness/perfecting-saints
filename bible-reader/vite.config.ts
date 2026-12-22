// vite.config.ts
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Emits dist/precache-manifest.json (every built file except large optional voice assets).
const precacheManifest = () => ({
  name: 'precache-manifest',
  apply: 'build' as const,
  closeBundle() {
    const out = path.resolve(__dirname, 'dist');
    // ORT's own wasm copy is unused (we serve a trimmed one from /ort/), drop it to keep builds small.
    fs.readdirSync(path.join(out, 'assets')).filter(f => /^ort-wasm.*\.wasm$/.test(f)).forEach(f => fs.rmSync(path.join(out, 'assets', f)));
    const files: string[] = [];
    const walk = (dir: string) => fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) return walk(full);
      const rel = '/' + path.relative(out, full).split(path.sep).join('/');
      if (/^\/(ort|models|bibles|strongs|commentary|voices|piper)\//.test(rel) || /\.(map|woff)$/.test(rel) || rel === '/service-worker.js' || rel === '/precache-manifest.json') return;
      files.push(rel);
    });
    walk(out);
    fs.writeFileSync(path.join(out, 'precache-manifest.json'), JSON.stringify(files));
  },
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react(), precacheManifest()],
    worker: { format: 'es' as const },
    // Served by the church app (Express) at /bible/ on the same origin. Override with VITE_BASE for standalone builds.
    base: process.env.VITE_BASE || env.VITE_BASE || '/bible/',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    },
    build: {
      // Optimize CSS loading
      cssCodeSplit: false,
      assetsDir: 'assets',
      rollupOptions: {
        output: {
          assetFileNames: (assetInfo) => {
            if (assetInfo.name?.endsWith('.css')) {
              return 'assets/[name]-[hash].css';
            }
            return 'assets/[name]-[hash][extname]';
          },
        },
      },
      // Generate sourcemaps for better debugging
      sourcemap: mode !== 'production',
    },
    optimizeDeps: {
      include: ['react', 'react-dom']
    },
    // Define global constants
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0'),
    }
  };
});
