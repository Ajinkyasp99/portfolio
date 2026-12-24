import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://ajinkyasp99.github.io',
  // GitHub Pages serves this repository from /portfolio/.
  base: '/portfolio/',
  integrations: [sitemap()],
});
