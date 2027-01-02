import type { APIRoute } from "astro";
import { env, exports } from "cloudflare:workers";

export const prerender = false;

const LIMITS = { message: 5000, email: 254 };
const EMAIL = /^[^\s@]+@[^\s@]+$/;

function readLetter(data: FormData) {
  const message = data.get("message");
  const email = data.get("email");
  if (typeof message !== "string" || typeof email !== "string") return null;
  if (message.trim() === "" || message.length > LIMITS.message) return null;
  if (email.length > LIMITS.email || !EMAIL.test(email)) return null;
  return { message, email };
}

/** Resolves to true only once the e-mail service has accepted the message. */
async function deliver({ message, email }: { message: string; email: string }) {
  try {
    const { messageId } = await env.EMAIL.send({
      from: { email: env.CONTACT_FROM, name: "abn.ooo" },
      to: env.CONTACT_TO,
      replyTo: email,
      subject: `Letter from ${email}`,
      text: message,
    });
    console.log("contact: accepted", messageId);
    return true;
  } catch (error) {
    // The code says what went wrong without putting the letter in the logs.
    console.error("contact: refused", (error as { code?: string }).code ?? error);
    return false;
  }
}

/** Handles one submission and gives back the status it deserves. */
async function receive(request: Request, visitor: string) {
  const data = await request.formData().catch(() => null);
  if (!data) return 400;

  // A filled honeypot gets the same answer as a real message.
  if (data.get("website")) return 200;

  const letter = readLetter(data);
  if (!letter) return 422;

  const postbox = exports.Postbox.getByName("letters");
  const id = await postbox.admit(visitor);
  if (id === null) return 429;

  if (await deliver(letter)) return 200;
  await postbox.release(id);
  return 502;
}

export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  const status = await receive(request, clientAddress);
  const ok = status === 200;

  if (request.headers.get("accept") === "application/json") {
    return Response.json({ ok }, { status });
  }

  // Without JavaScript the browser goes back to the page it came from.
  const back = new URL(request.headers.get("referer") ?? "/", url);
  const page = back.origin === url.origin ? back.pathname : "/";
  const outcome = ok ? "sent" : status === 429 ? "full" : "failed";
  return new Response(null, {
    status: 303,
    headers: { location: `${page}#message-${outcome}` },
  });
};
