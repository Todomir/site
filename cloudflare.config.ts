import { bindings, defineConfig } from "cf/config";

const sender = "letter@abn.ooo";

export default defineConfig({
  worker: {
    name: "abn-ooo",
    compatibilityDate: "2026-12-17",
    assets: { notFoundHandling: "404-page" },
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
    },
  },
});
