import { DurableObject } from "cloudflare:workers";

const DAY = 24 * 60 * 60_000;
/* One visitor alone can't use up the room that everyone shares. */
const LIMITS = { visitorPerDay: 5, everyonePerDay: 50 };

/** An IPv6 connection owns a whole /64, so its first half is what tells visitors apart. */
function household(address: string) {
  if (!address.includes(":")) return address;
  const [head = "", tail = ""] = address.split("::");
  const groups = head.split(":").filter(Boolean);
  const rest = tail.split(":").filter(Boolean);
  while (groups.length + rest.length < 8) groups.push("0");
  return [...groups, ...rest].slice(0, 4).join(":");
}

/**
 * Counts the letters of the last 24 hours. There is one for the whole site, so
 * the count is exact. Cloudflare's own rate limiter counts on each machine.
 */
export class Postbox extends DurableObject {
  #sql = this.ctx.storage.sql;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#sql.exec("CREATE TABLE IF NOT EXISTS letters (visitor TEXT, at INTEGER)");
  }

  /** Takes note of one more letter and returns its number, or null when there is no room. */
  async admit(address: string) {
    const visitor = household(address);
    const now = Date.now();
    this.#sql.exec("DELETE FROM letters WHERE at <= ?", now - DAY);
    const { everyone, own } = this.#sql
      .exec<{ everyone: number; own: number }>(
        "SELECT count(*) AS everyone, count(*) FILTER (WHERE visitor = ?) AS own FROM letters",
        visitor,
      )
      .one();
    if (everyone >= LIMITS.everyonePerDay || own >= LIMITS.visitorPerDay) return null;

    const { id } = this.#sql
      .exec<{ id: number }>("INSERT INTO letters VALUES (?, ?) RETURNING rowid AS id", visitor, now)
      .one();
    await this.ctx.storage.setAlarm(now + DAY);
    return id;
  }

  /** Gives back the room of a letter that was never sent. */
  async release(id: number) {
    this.#sql.exec("DELETE FROM letters WHERE rowid = ?", id);
  }

  /** A day after the last letter, no visitor's address is kept. */
  async alarm() {
    this.#sql.exec("DELETE FROM letters");
  }
}
