import { afterEach, describe, expect, it, vi } from "vitest";
import { CHANNEL, channelKey, explainFailure, keyMatches, postToChannel } from "../channel";

describe("the key to the channel", () => {
  it("is derived from the bot token and never stored on its own", () => {
    expect(channelKey("123:AAA")).toHaveLength(64);
    expect(channelKey("123:AAA")).toBe(channelKey("123:AAA"));
    expect(channelKey("123:AAA")).not.toBe(channelKey("123:BBB"));
  });

  it("accepts the bot's own token, with or without the Bearer prefix stripped", () => {
    expect(keyMatches("123:AAA", "123:AAA")).toBe(true);
    expect(keyMatches("  123:AAA  ", "123:AAA")).toBe(true);
    expect(keyMatches("123:BBB", "123:AAA")).toBe(false);
    expect(keyMatches("", "123:AAA")).toBe(false);
    expect(keyMatches(null, "123:AAA")).toBe(false);
  });
});

describe("the channel", () => {
  it("is the one he created, unless the environment names another", () => {
    expect(CHANNEL).toBe("@astroversehub");
  });
});

describe("what a refusal means", () => {
  it("names the fix for each way Telegram refuses a post", () => {
    expect(explainFailure("Forbidden: bot is not an administrator of the channel chat", null)).toContain(
      "Make it an administrator"
    );
    expect(explainFailure("Bad Request: chat not found", null)).toContain("Add it to the channel");
    expect(explainFailure("Forbidden: bot is not a member of the channel chat", null)).toContain(
      "Add it to the channel"
    );
    expect(explainFailure("Forbidden: bot has no rights to send messages", null)).toContain(
      "permission to post"
    );
    expect(explainFailure("Some other failure", null)).toBe(
      "The bot could not read its own membership of the channel."
    );
    expect(explainFailure("Some other failure", "administrator")).toBeUndefined();
  });
});

describe("posting", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubBot(refusal: string) {
    const calls: { method: string; body: Record<string, unknown> }[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: { body?: string }) => {
      const method = String(url).split("/").pop() ?? "";
      const body = init?.body ? (JSON.parse(init.body) as Record<string, unknown>) : {};
      calls.push({ method, body });
      if (method === "sendMessage") {
        return new Response(JSON.stringify({ ok: false, description: refusal }), { status: 403 });
      }
      if (method === "getMe") {
        return new Response(JSON.stringify({ ok: true, result: { id: 42 } }), { status: 200 });
      }
      if (method === "getChatMember") {
        return new Response(JSON.stringify({ ok: true, result: { status: "member" } }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true, result: true }), { status: 200 });
    });
    return calls;
  }

  it("sends the text to the channel and reports Telegram's own words when refused", async () => {
    const calls = stubBot("Forbidden: bot is not an administrator of the channel chat");
    const result = await postToChannel("123:AAA", "Today's panchang", { preview: false });

    const send = calls.find((c) => c.method === "sendMessage");
    expect(send?.body.chat_id).toBe(CHANNEL);
    expect(send?.body.text).toBe("Today's panchang");
    expect(send?.body.link_preview_options).toEqual({ is_disabled: true });

    expect(result.ok).toBe(false);
    expect(result.error).toContain("not an administrator");
    expect(result.membership).toBe("member");
    expect(result.hint).toContain("Make it an administrator");
  });
});
