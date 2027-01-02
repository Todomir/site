import { bindings, defineConfig, exports, triggers } from "cf/config";
import * as entrypoint from "./src/worker.ts" with { type: "cf-worker" };

const sender = "letter@abn.ooo";

export default defineConfig({
  worker: {
    name: "abn-ooo",
    compatibilityDate: "2026-12-17",
    entrypoint,
    exports: { Postbox: exports.durableObject({ storage: "sqlite" }) },
    triggers: [triggers.fetch({ pattern: "abn.ooo/*", zone: "abn.ooo" })],
    assets: {
      notFoundHandling: "404-page",
      // Without JavaScript the letter is posted as a page visit, and those are
      // answered with files, never reaching the Worker, unless told otherwise.
      runWorkerFirst: ["/api/*"],
    },
    observability: { enabled: true },
    env: {
      EMAIL: bindings.sendEmail({
        allowedSenderAddresses: [sender],
        // Development only saves the message, unless asked to really send it.
        dev: { remote: process.env.REAL_EMAIL === "1" },
      }),
      CONTACT_FROM: bindings.text(sender),
      // Where letters arrive. A secret, because this repository is public.
      CONTACT_TO: bindings.secret(),
      TURNSTILE_SECRET: bindings.secret(),
    },
  },
});
