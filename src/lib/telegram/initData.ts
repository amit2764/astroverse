import crypto from "node:crypto";

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export interface ValidatedInitData {
  user: TelegramUser;
  authDate: number;
  startParam?: string;
  queryId?: string;
}

/**
 * Validates Telegram Mini App initData on the server using HMAC-SHA256.
 * Never trust Telegram user data supplied by the browser without this check.
 */
export function validateTelegramInitData(
  initDataRaw: string,
  botToken: string,
  maxAgeSeconds = 86400
): ValidatedInitData {
  if (!initDataRaw || !botToken) {
    throw new Error("Missing initData or botToken");
  }

  const params = new URLSearchParams(initDataRaw);
  const hash = params.get("hash");
  if (!hash) {
    throw new Error("Missing hash in initData");
  }

  params.delete("hash");
  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const computedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const hashBuf = Buffer.from(hash, "hex");
  const computedBuf = Buffer.from(computedHash, "hex");

  if (
    hashBuf.length !== computedBuf.length ||
    !crypto.timingSafeEqual(hashBuf, computedBuf)
  ) {
    throw new Error("Invalid Telegram initData signature");
  }

  const authDate = Number(params.get("auth_date") || "0");
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || now - authDate > maxAgeSeconds) {
    throw new Error("Telegram initData expired");
  }

  const userRaw = params.get("user");
  if (!userRaw) {
    throw new Error("Missing user in initData");
  }

  const user = JSON.parse(userRaw) as TelegramUser;
  if (!user.id) {
    throw new Error("Invalid user payload in initData");
  }

  return {
    user,
    authDate,
    startParam: params.get("start_param") ?? undefined,
    queryId: params.get("query_id") ?? undefined,
  };
}
