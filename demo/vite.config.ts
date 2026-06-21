import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

const demoRoot = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  root: demoRoot,
  server: { fs: { allow: [projectRoot] } },
  build: { outDir: fileURLToPath(new URL('../demo-dist', import.meta.url)), emptyOutDir: true },
});
