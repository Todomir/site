// @ts-check
import { existsSync } from 'node:fs';
import { defineConfig, fontProviders } from 'astro/config';

import linkPreviews from './og/server.mjs';
import tailwindcss from '@tailwindcss/vite';

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://abn.ooo',
  devToolbar: { enabled: false },

  i18n: {
    defaultLocale: 'en',
    locales: ['en', { path: 'pt-BR', codes: ['pt-BR'] }],
    routing: {
      prefixDefaultLocale: false,
    },
  },

  // v7 defaults this to `jsx`, which strips spaces around inline markup
  // the way JSX does — so `at <a>Topsort</a>` and `tactile </span> front-end`
  // render as one word. `true` is the older HTML-aware minify: collapse
  // runs of whitespace, keep the one space that words need.
  compressHTML: true,

  image: {
    // Markdown images have no call site to hang `widths`/`sizes` off, so the
    // default layout is what gives them a srcset instead of one full-size file.
    layout: 'constrained',
  },

  markdown: {
    shikiConfig: {
      // Both passes are baked into the markup as custom properties, so the
      // block follows the scheme without a client-side rehighlight. Neither is
      // the "default": `defaultColor: false` keeps Shiki from writing an inline
      // `color`, which is what lets `prose` pick between the two with
      // `light-dark()` instead of overriding one with the other.
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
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
    plugins: [tailwindcss(), linkPreviews()]
  },

  integrations: [
    mdx(),
    sitemap({
      // The router also emits redirects for slugs in the other language.
      filter(page) {
        const post = new URL(page).pathname.match(/^\/(pt-BR\/)?blog\/([^/]+)\/?$/);
        if (!post) return true;
        const folder = post[1] ?? 'en/';
        return ['md', 'mdx'].some(ext =>
          existsSync(new URL(`./src/content/posts/${folder}${post[2]}/index.${ext}`, import.meta.url))
        );
      },
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en',
          'pt-BR': 'pt-BR',
        },
      },
    }),
  ],
});
