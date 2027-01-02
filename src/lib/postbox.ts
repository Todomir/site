import { DurableObject } from "cloudflare:workers";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const LIMITS = { visitorPerMinute: 5, everyonePerDay: 50 };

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

  /** Takes note of one more letter, or returns false when there is no room. */
  async admit(visitor: string) {
    const now = Date.now();
    this.#sql.exec("DELETE FROM letters WHERE at <= ?", now - DAY);
    const { today, lately } = this.#sql
      .exec<{ today: number; lately: number }>(
        `SELECT count(*) AS today,
                count(*) FILTER (WHERE visitor = ? AND at > ?) AS lately
         FROM letters`,
        visitor,
        now - MINUTE,
      )
      .one();
    if (today >= LIMITS.everyonePerDay || lately >= LIMITS.visitorPerMinute) return false;

    this.#sql.exec("INSERT INTO letters VALUES (?, ?)", visitor, now);
    await this.ctx.storage.setAlarm(now + DAY);
    return true;
  }

  /** A day after the last letter, no visitor's address is kept. */
  async alarm() {
    this.#sql.exec("DELETE FROM letters");
  }
}
