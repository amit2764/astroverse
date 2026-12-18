/** The Bot API, called from the server only. The token never leaves the deployment. */
const API = "https://api.telegram.org";

export type BotResult<T> = { ok: true; result: T } | { ok: false; description: string; status: number };

export async function bot<T>(
  token: string,
  method: string,
  body: Record<string, unknown> = {}
): Promise<BotResult<T>> {
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as
      | { ok?: boolean; result?: T; description?: string }
      | null;
    if (!res.ok || !json?.ok) {
      return { ok: false, status: res.status, description: json?.description ?? `HTTP ${res.status}` };
    }
    return { ok: true, result: json.result as T };
  } catch (err) {
    // The message is all that is kept: the URL carries the token and is never logged.
    return { ok: false, status: 0, description: err instanceof Error ? err.name : "unreachable" };
  }
}

export interface StarTransaction {
  /** For a refund, this coincides with the id of the transaction it reverses. */
  id: string;
  amount: number;
  nanostar_amount?: number;
  date: number;
  /** Present on incoming transactions. */
  source?: {
    type?: string;
    user?: { id?: number };
    invoice_payload?: string;
  };
  /** Present on outgoing transactions, which is what a refund is. */
  receiver?: {
    type?: string;
    user?: { id?: number };
  };
}

export interface WebhookInfo {
  url?: string;
  has_custom_certificate?: boolean;
  pending_update_count?: number;
  last_error_date?: number;
  last_error_message?: string;
}

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    from?: { id?: number; first_name?: string };
    chat?: { id?: number; type?: string };
    text?: string;
    successful_payment?: {
      currency?: string;
      total_amount?: number;
      invoice_payload?: string;
      telegram_payment_charge_id?: string;
    };
  };
  pre_checkout_query?: {
    id?: string;
    from?: { id?: number };
    currency?: string;
    total_amount?: number;
    invoice_payload?: string;
  };
}
