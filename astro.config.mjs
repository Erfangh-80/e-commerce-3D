import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

// SSR on a Node adapter: filters live in the URL and are applied per request,
// so a filtered view is shareable and works without JavaScript.
// The preview host is injected by the sandbox (https://<port>-<id>.e2b.app).
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: true, port: 4321, allowedHosts: true },
  vite: {
    plugins: [tailwindcss()],
    server: { allowedHosts: true, host: true },
    preview: { allowedHosts: true },
    ssr: { noExternal: ['three', '@react-three/fiber', '@react-three/drei'] },
    build: {
      chunkSizeWarningLimit: 1800,
      rollupOptions: {
        output: {
          // three.js is large and changes rarely: give it its own long-lived
          // chunk so a code change does not invalidate 900 KB of vendor code
          manualChunks(id) {
            if (id.includes('node_modules/three/')) return 'three';
            if (id.includes('@react-three/')) return 'r3f';
            if (id.includes('node_modules/react')) return 'react';
          },
        },
      },
    },
  },
  integrations: [react()],
});
