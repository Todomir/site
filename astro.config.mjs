// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  image: {
    // Markdown images have no call site to hang `widths`/`sizes` off, so the
    // default layout is what gives them a srcset instead of one full-size file.
    layout: 'constrained',
  },

  markdown: {
    shikiConfig: {
      // The page background is light, so a dark default would fight it. The
      // `prose` styles override Shiki's own background to keep it on-palette.
      theme: 'github-light',
      wrap: false,
    },
  },

  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Bakemono Text',
      cssVariable: '--font-bakemono-text',
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/Bakemono-Text-Regular.woff2'],
            weight: 400,
            style: 'normal',
          },
          {
            src: ['./src/assets/fonts/Bakemono-Text-Italic.woff2'],
            weight: 400,
            style: 'italic',
          },
          {
            src: ['./src/assets/fonts/Bakemono-Text-Medium.woff2'],
            weight: 500,
            style: 'normal',
          },
          {
            src: ['./src/assets/fonts/Bakemono-Text-Medium-Italic.woff2'],
            weight: 500,
            style: 'italic',
          },
          {
            src: ['./src/assets/fonts/Bakemono-Text-Bold.woff2'],
            weight: 700,
            style: 'normal',
          },
          {
            src: ['./src/assets/fonts/Bakemono-Text-Bold-Italic.woff2'],
            weight: 700,
            style: 'italic',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Bakemono Mono',
      cssVariable: '--font-bakemono-mono',
      fallbacks: ['monospace'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/Bakemono-Mono-Regular.woff2'],
            weight: 400,
            style: 'normal',
          },
        ],
      },
    },
  ],

  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [mdx()]
});
