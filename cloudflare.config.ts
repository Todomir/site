import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "abn-ooo",
    compatibilityDate: "2026-12-17",
    assets: { notFoundHandling: "404-page" },
    observability: { enabled: true },
  },
});
