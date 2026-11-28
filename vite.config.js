import { defineConfig } from 'vite';
import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { locationRoutes } from './src/locations.js';

function locationEntryPages() {
  let outDir;
  return {
    name: 'location-entry-pages',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      await Promise.all(Object.keys(locationRoutes).map(async (route) => {
        const directory = resolve(outDir, route);
        await mkdir(directory, { recursive: true });
        await copyFile(resolve(outDir, 'index.html'), resolve(directory, 'index.html'));
      }));
    },
  };
}

export default defineConfig({
  base: '/zstarview-vr/',
  plugins: [locationEntryPages()],
});
