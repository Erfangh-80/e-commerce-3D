import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// The preview host is injected by the sandbox (https://<port>-<id>.e2b.app), so
// Astro must accept it; Vite's host check is disabled for the same reason.
export default defineConfig({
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
