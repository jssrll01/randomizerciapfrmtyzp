import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Stamps dist/sw.js with a unique build id so every release gets its own cache
// and the browser sees a changed service worker (this drives the update flow).
function swBuildId() {
  return {
    name: 'randomizer-sw-build-id',
    apply: 'build',
    closeBundle() {
      const file = resolve(process.cwd(), 'dist/sw.js');
      if (!existsSync(file)) return;
      const stamped = readFileSync(file, 'utf8').replace(/__BUILD_ID__/g, Date.now().toString(36));
      writeFileSync(file, stamped);
    }
  };
}

export default defineConfig({
  plugins: [react(), swBuildId()],
  build: {
    target: 'es2019',
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'] } } }
  },
  server: { host: true }
});
