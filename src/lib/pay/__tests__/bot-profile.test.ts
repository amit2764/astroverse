import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COMMANDS,
  DEFAULT_COMMAND_SCOPE,
  DESCRIPTION,
  SHORT_DESCRIPTION,
  setBotProfile,
} from "../bot-profile";

/** Telegram's own limits, from the Bot API: a short description is 0-120 characters, a
 *  description 0-512, a command 1-32 lowercase characters and its description 3-256. */
describe("the bot's public face", () => {
  it("fits the short description limit", () => {
    expect(SHORT_DESCRIPTION.length).toBeGreaterThan(0);
    expect(SHORT_DESCRIPTION.length).toBeLessThanOrEqual(120);
    expect(SHORT_DESCRIPTION).toContain("199 Stars");
  });

  it("fits the description limit and says the price once", () => {
    expect(DESCRIPTION.length).toBeGreaterThan(0);
    expect(DESCRIPTION.length).toBeLessThanOrEqual(512);
    expect(DESCRIPTION).toContain("199 Stars");
    expect(DESCRIPTION.toLowerCase()).toContain("no subscription");
  });

  it("lists the four commands the bot answers, in Telegram's own rules", () => {
    expect(COMMANDS.map((c) => c.command)).toEqual(["start", "paysupport", "support", "terms"]);
    for (const command of COMMANDS) {
      expect(command.command).toBe(command.command.toLowerCase());
      expect(command.command.length).toBeGreaterThanOrEqual(1);
      expect(command.command.length).toBeLessThanOrEqual(32);
      expect(command.description.length).toBeGreaterThanOrEqual(3);
      expect(command.description.length).toBeLessThanOrEqual(256);
    }
  });
});

/** What actually goes over the wire, and what the route does with a lagging read. */
describe("the calls the route makes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubBot(readbacks: string[][]) {
    const calls: { method: string; body: Record<string, unknown> }[] = [];
    let read = 0;
    vi.stubGlobal("fetch", async (url: string, init?: { body?: string }) => {
      const method = String(url).split("/").pop() ?? "";
      const body = init?.body ? (JSON.parse(init.body) as Record<string, unknown>) : {};
      calls.push({ method, body });
      const results: Record<string, unknown> = {
        setMyShortDescription: true,
        getMyShortDescription: { short_description: SHORT_DESCRIPTION },
        setMyDescription: true,
        getMyDescription: { description: DESCRIPTION },
        setMyCommands: true,
      };
      const result =
        method === "getMyCommands"
          ? { commands: (readbacks[read++] ?? []).map((c) => ({ command: c, description: "x" })) }
          : results[method];
      return new Response(JSON.stringify({ ok: true, result }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    return calls;
  }

  it("sends the command list as an array of BotCommand objects, on the default scope", async () => {
    const calls = stubBot([COMMANDS.map((c) => c.command)]);
    await setBotProfile("123:token");

    const set = calls.find((c) => c.method === "setMyCommands");
    expect(set).toBeTruthy();
    expect(Array.isArray(set!.body.commands)).toBe(true);
    const sent = set!.body.commands as { command: string; description: string }[];
    expect(sent).toHaveLength(4);
    for (const command of sent) {
      expect(typeof command.command).toBe("string");
      expect(typeof command.description).toBe("string");
      expect(Object.keys(command).sort()).toEqual(["command", "description"]);
    }
    expect(set!.body.scope).toEqual(DEFAULT_COMMAND_SCOPE);

    const read = calls.find((c) => c.method === "getMyCommands");
    expect(read!.body.scope).toEqual(DEFAULT_COMMAND_SCOPE);
  });

  it("reads the list again when the first answer is empty, and reports the retry", async () => {
    stubBot([[], COMMANDS.map((c) => c.command)]);
    const report = await setBotProfile("123:token");
    expect(report.commands.set).toBe(true);
    expect(report.commands.attempts).toBe(2);
    expect(report.commands.matches).toBe(true);
    expect(report.commands.value).toEqual(COMMANDS.map((c) => c.command));
  });

  it("says so plainly when the list never comes back, instead of claiming a match", async () => {
    stubBot([[], [], []]);
    const report = await setBotProfile("123:token");
    expect(report.commands.set).toBe(true);
    expect(report.commands.matches).toBe(false);
    expect(report.commands.value).toEqual([]);
    expect(report.commands.attempts).toBe(3);
    expect(report.commands.scope).toBe("default");
  });
});
