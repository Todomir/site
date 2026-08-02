// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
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
  }
});
