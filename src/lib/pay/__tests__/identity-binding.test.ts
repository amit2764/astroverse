import { afterEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * Who the grant belongs to.
 *
 * A signed grant proves a purchase happened. It does not prove the person holding the
 * cookie is the person who paid. These run the real routes against a stubbed Bot API and
 * minted sessions, and check that entitlement follows the proven Telegram identity.
 */

const TOKEN = "123456:TEST-TOKEN-FOR-UNIT-TESTS-ONLY";
const SECRET = "test-session-secret-0123456789abcdef";
process.env.TELEGRAM_BOT_TOKEN = TOKEN;
process.env.SESSION_SECRET = SECRET;

const { signPro } = await import("@/lib/pay/server");
const status = await import("@/app/api/pay/status/route");
const reading = await import("@/app/api/systems/reading/route");
const invoice = await import("@/app/api/pay/invoice/route");
const auth = await import("@/app/api/auth/telegram/route");

const A = 9711580614;
const B = 555000111;

function session(telegramId: number, ttlSeconds = 3600): string {
  const body = Buffer.from(
    JSON.stringify({
      userId: `tg_${telegramId}`,
      telegramId,
      isAdmin: false,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function initData(userId: number): string {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify({ id: userId, first_name: "Test" }),
  });
  const check = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(TOKEN).digest();
  params.set("hash", crypto.createHmac("sha256", secret).update(check).digest("hex"));
  return params.toString();
}

interface Jar {
  av_session?: string;
  av_pro?: string;
}

function request(jar: Jar, body?: unknown): NextRequest {
  return {
    cookies: {
      get: (name: string) => {
        const value = name === "av_session" ? jar.av_session : name === "av_pro" ? jar.av_pro : undefined;
        return value ? { name, value } : undefined;
      },
    },
    json: async () => body ?? {},
    headers: new Headers({ "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250) + 1}` }),
  } as unknown as NextRequest;
}

const birth = {
  birthDate: "1994-12-19",
  birthTime: "14:30",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timeZone: "Asia/Kolkata",
};

const proReading = { birth, topic: "marriage", system: "celtic" };
const freeReading = { birth, topic: "marriage", system: "western" };

function grantFor(telegramId: number): string {
  return signPro({ telegramId, charge: "charge-1" }) ?? "";
}

function stubTelegram(transactions: unknown[] = []) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    const method = String(url).split("/").pop() ?? "";
    calls.push(method);
    if (method === "getStarTransactions") {
      return new Response(JSON.stringify({ ok: true, result: { transactions } }), { status: 200 });
    }
    if (method === "createInvoiceLink") {
      return new Response(JSON.stringify({ ok: true, result: "https://t.me/$invoice" }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true, result: true }), { status: 200 });
  });
  return calls;
}

describe("the paid gates follow the proof the request carries", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives a Pro method to the account that bought it", async () => {
    const res = await reading.POST(
      request({ av_session: session(A), av_pro: grantFor(A) }, { ...proReading, initData: initData(A) })
    );
    expect(res.status).toBe(200);
  });

  it("refuses a Pro method when the browser now belongs to another account", async () => {
    const res = await reading.POST(
      request({ av_session: session(B), av_pro: grantFor(A) }, { ...proReading, initData: initData(B) })
    );
    expect(res.status).toBe(402);
  });

  it("refuses a Pro method on a cookie alone, with no proof in the request", async () => {
    // The invariant: an old account's cookies in the browser authorize nothing by themselves.
    const res = await reading.POST(request({ av_session: session(A), av_pro: grantFor(A) }, proReading));
    expect(res.status).toBe(402);
  });

  it("refuses a Pro method with a proof that is not a valid signature", async () => {
    const res = await reading.POST(
      request({ av_pro: grantFor(A) }, { ...proReading, initData: "auth_date=1&user=%7B%22id%22%3A9711580614%7D&hash=deadbeef" })
    );
    expect(res.status).toBe(402);
  });

  it("keeps free use working outside Telegram, with no cookies and no proof", async () => {
    const free = await reading.POST(request({}, freeReading));
    expect(free.status).toBe(200);
    const locked = await reading.POST(request({}, proReading));
    expect(locked.status).toBe(402);
  });

  it("reports paid only to the account that paid", async () => {
    const own = await status.GET(request({ av_session: session(A), av_pro: grantFor(A) }));
    expect(((await own.json()) as { paid: boolean }).paid).toBe(true);

    const other = await status.GET(request({ av_session: session(B), av_pro: grantFor(A) }));
    expect(((await other.json()) as { paid: boolean }).paid).toBe(false);

    const anonymous = await status.GET(request({ av_pro: grantFor(A) }));
    expect(((await anonymous.json()) as { paid: boolean }).paid).toBe(false);
  });
});

describe("an older sign-in response landing late", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("cannot lend A's grant to B, whichever response wrote the cookies last", async () => {
    // The sequence a race produces, in a fixed order: B signs in, then A's slower response
    // arrives and its Set-Cookie lands on top. The browser now holds A's session and grant
    // while the app on screen is B's.
    const bAuth = await auth.POST(request({}, { initData: initData(B) }));
    expect(bAuth.status).toBe(200);
    const aAuth = await auth.POST(request({ av_pro: grantFor(A) }, { initData: initData(A) }));
    expect(aAuth.status).toBe(200);
    const lateCookies = { av_session: session(A), av_pro: grantFor(A) };

    // B asks for a paid reading. Its own proof is B; the cookies are A's. Refused.
    const asB = await reading.POST(
      request(lateCookies, { ...proReading, initData: initData(B) })
    );
    expect(asB.status).toBe(402);

    // A, in the same browser state, is still entitled - because A proves it in the request.
    const asA = await reading.POST(
      request(lateCookies, { ...proReading, initData: initData(A) })
    );
    expect(asA.status).toBe(200);
  });

  it("refuses Match on the same rule", async () => {
    const insight = await import("@/app/api/insight/route");
    const body = { birth, partner: birth, kind: "match" as const };

    const noProof = await insight.POST(request({ av_session: session(A), av_pro: grantFor(A) }, body));
    expect(noProof.status).toBe(402);

    const withProof = await insight.POST(
      request({ av_pro: grantFor(A) }, { ...body, initData: initData(A) })
    );
    expect(withProof.status).toBe(200);
  });
});

describe("a sign-in that cannot be verified", () => {
  it("drops the identity the browser was carrying", async () => {
    const res = await auth.POST(
      request(
        { av_session: session(A), av_pro: grantFor(A) },
        { initData: "auth_date=1&user=%7B%22id%22%3A1%7D&hash=deadbeef" }
      )
    );
    expect(res.status).toBe(401);
    const dropped = res.headers.getSetCookie();
    expect(dropped.some((c) => c.startsWith("av_session=") && /max-age=0/i.test(c))).toBe(true);
    expect(dropped.some((c) => c.startsWith("av_pro=") && /max-age=0/i.test(c))).toBe(true);
  });

  it("drops a grant that belongs to another account when someone else signs in", async () => {
    const res = await auth.POST(request({ av_pro: grantFor(A) }, { initData: initData(B) }));
    expect(res.status).toBe(200);
    const cookies = res.headers.getSetCookie();
    expect(cookies.some((c) => c.startsWith("av_pro=") && /max-age=0/i.test(c))).toBe(true);
    expect(((await res.json()) as { paid?: boolean }).paid).toBe(false);
  });
});

describe("starting a payment as the right account", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not tell account B it has already paid because A's cookie is here", async () => {
    const calls = stubTelegram([]);
    const res = await invoice.POST(
      request({ av_pro: grantFor(A) }, { initData: initData(B), terms: true })
    );
    const body = (await res.json()) as { paid?: boolean; link?: string };
    expect(body.paid).toBeUndefined();
    expect(body.link).toBe("https://t.me/$invoice");
    expect(calls).toContain("createInvoiceLink");
  });

  it("restores account A when A's own grant is here", async () => {
    const calls = stubTelegram([]);
    const res = await invoice.POST(
      request({ av_pro: grantFor(A) }, { initData: initData(A), terms: true })
    );
    const body = (await res.json()) as { paid: boolean; link: string | null };
    expect(body.paid).toBe(true);
    expect(body.link).toBeNull();
    expect(calls).not.toContain("getStarTransactions");
  });
});
