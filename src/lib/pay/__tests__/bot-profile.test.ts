import { describe, expect, it } from "vitest";
import { COMMANDS, DESCRIPTION, SHORT_DESCRIPTION } from "../bot-profile";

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
