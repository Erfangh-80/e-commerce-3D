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
    build: { chunkSizeWarningLimit: 1800 },
  },
  integrations: [react()],
});
