import { defineConfig } from 'vite';

// Chemins relatifs : la même version sert GitHub Pages et le Central (/jeux/table-g20/).
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 } });
