import type { APIRoute } from "astro";

export const prerender = false;

const LIMITS = { message: 5000, email: 254 };
const EMAIL = /^[^\s@]+@[^\s@]+$/;

function isValid(data: FormData) {
  const message = data.get("message");
  const email = data.get("email");
  return (
    typeof message === "string" &&
    message.trim() !== "" &&
    message.length <= LIMITS.message &&
    typeof email === "string" &&
    email.length <= LIMITS.email &&
    EMAIL.test(email)
  );
}

/** Nothing sends the message yet: development pretends to, production refuses. */
async function deliver() {
  if (!import.meta.env.DEV) return false;
  await new Promise((resolve) => setTimeout(resolve, 1100));
  return true;
}

export const POST: APIRoute = async ({ request, url }) => {
  const data = await request.formData();
  // A filled honeypot gets the same answer as a real message.
  const ok = Boolean(data.get("website")) || (isValid(data) && (await deliver()));

  if (request.headers.get("accept") === "application/json") {
    return Response.json({ ok }, { status: ok ? 200 : 422 });
  }

  // Without JavaScript the browser goes back to the page it came from.
  const back = new URL(request.headers.get("referer") ?? "/", url);
  const page = back.origin === url.origin ? back.pathname : "/";
  return new Response(null, {
    status: 303,
    headers: { location: `${page}#message-${ok ? "sent" : "failed"}` },
  });
};
