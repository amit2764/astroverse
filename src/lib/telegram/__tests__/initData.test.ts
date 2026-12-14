import crypto from "node:crypto";
import { describe, it, expect } from "vitest";
import { validateTelegramInitData } from "../initData";

function buildSignedInitData(botToken: string, authDate: number) {
  const user = JSON.stringify({ id: 123456789, first_name: "Elena", username: "elena_astro" });
  const params = new URLSearchParams({
    auth_date: String(authDate),
    query_id: "AAHdF6IQAAAAAN0XohDhrOrc",
    user,
  });
  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");

  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  params.set("hash", hash);
  return params.toString();
}

describe("Telegram initData Validation", () => {
  const botToken = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11";

  it("accepts a valid, fresh initData payload", () => {
    const now = Math.floor(Date.now() / 1000);
    const raw = buildSignedInitData(botToken, now);
    const result = validateTelegramInitData(raw, botToken);
    expect(result.user.id).toBe(123456789);
    expect(result.user.first_name).toBe("Elena");
  });

  it("rejects a tampered initData payload", () => {
    const now = Math.floor(Date.now() / 1000);
    const raw = buildSignedInitData(botToken, now).replace("Elena", "Mallory");
    expect(() => validateTelegramInitData(raw, botToken)).toThrow("Invalid Telegram initData signature");
  });

  it("rejects an expired initData payload", () => {
    const old = Math.floor(Date.now() / 1000) - 100000;
    const raw = buildSignedInitData(botToken, old);
    expect(() => validateTelegramInitData(raw, botToken, 86400)).toThrow("Telegram initData expired");
  });
});
