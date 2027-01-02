import { bindings, defineConfig, triggers } from "cf/config";

const sender = "letter@abn.ooo";

export default defineConfig({
  worker: {
    name: "abn-ooo",
    compatibilityDate: "2026-12-17",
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
      // Letters one visitor may send a minute. Room to retry, not to flood.
      CONTACT_LIMIT: bindings.rateLimit({ namespace: "1", simple: { limit: 5, period: 60 } }),
    },
  },
});
