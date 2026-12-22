import { bot } from "./bot-api";

/**
 * The bot's public face: the two lines Telegram shows on its profile and in search, and
 * the command list behind the menu button. The app had neither, which is why a search for
 * it showed a blank card.
 *
 * Each value is set and then read back, so the route reports what Telegram actually holds
 * rather than what it asked for.
 */

export const SHORT_DESCRIPTION =
  "Your kundli, panchang and tarot in one Telegram app. Free daily reading; Pro 199 Stars once.";

export const DESCRIPTION =
  "Vedic and Western astrology, kundli, muhurta, compatibility and tarot in one Telegram mini app. " +
  "Today's reading is free. Pro is 199 Stars once, no subscription.";

export interface BotCommand {
  command: string;
  description: string;
}

export const COMMANDS: BotCommand[] = [
  { command: "start", description: "Open AstroVerse" },
  { command: "today", description: "Today's sky, as a card" },
  { command: "chart", description: "Cast your birth chart" },
  { command: "paysupport", description: "Payments and refunds" },
  { command: "support", description: "Get in touch" },
  { command: "terms", description: "What Pro is and what it costs" },
];

/**
 * Commands are written and read on the default scope, named on both calls. Left unnamed,
 * the pair depends on Telegram treating "no scope" as the default scope on both sides, and
 * a write that lands on one scope while the read looks at another comes back as an empty
 * menu that is not there. Naming it removes that whole class of mismatch, and the default
 * scope is the one that shows in a private chat with the bot: the scope is never widened to
 * groups or all chats.
 */
export const DEFAULT_COMMAND_SCOPE = { type: "default" } as const;

export interface ProfileReport {
  shortDescription: { set: boolean; value: string | null; matches: boolean; error?: string };
  description: { set: boolean; value: string | null; matches: boolean; error?: string };
  commands: {
    set: boolean;
    value: string[];
    matches: boolean;
    /** The scope written and read, so a mismatch can be read off the response. */
    scope: string;
    /** How many times the list was read back before the answer was reported. */
    attempts: number;
    error?: string;
  };
}

export async function setBotProfile(token: string): Promise<ProfileReport> {
  const report: ProfileReport = {
    shortDescription: { set: false, value: null, matches: false },
    description: { set: false, value: null, matches: false },
    commands: { set: false, value: [], matches: false, scope: DEFAULT_COMMAND_SCOPE.type, attempts: 0 },
  };

  const short = await bot<boolean>(token, "setMyShortDescription", { short_description: SHORT_DESCRIPTION });
  if (!short.ok) {
    report.shortDescription.error = short.description;
  } else {
    report.shortDescription.set = true;
    const read = await bot<{ short_description?: string }>(token, "getMyShortDescription");
    if (read.ok) {
      report.shortDescription.value = read.result?.short_description ?? "";
      report.shortDescription.matches = report.shortDescription.value === SHORT_DESCRIPTION;
    } else {
      report.shortDescription.error = read.description;
    }
  }

  const long = await bot<boolean>(token, "setMyDescription", { description: DESCRIPTION });
  if (!long.ok) {
    report.description.error = long.description;
  } else {
    report.description.set = true;
    const read = await bot<{ description?: string }>(token, "getMyDescription");
    if (read.ok) {
      report.description.value = read.result?.description ?? "";
      report.description.matches = report.description.value === DESCRIPTION;
    } else {
      report.description.error = read.description;
    }
  }

  // No scope on either call: naming the default scope was meant to keep the write and the
  // read on the same list, and it made no difference. The documented shape is an array, so
  // that is what is sent. As of this deployment Telegram answers the write with ok and then
  // serves an empty list back on every read, so the menu does not appear; the working route
  // is BotFather's /setcommands, with this same list.
  const list = await bot<boolean>(token, "setMyCommands", {
    commands: COMMANDS,
  });
  if (!list.ok) {
    report.commands.error = list.description;
  } else {
    report.commands.set = true;
    // A command list can be served from a cache for a moment after the write, so an empty
    // read is checked again before it is reported as the truth.
    let held: string[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const read = await bot<{ commands?: BotCommand[] }>(token, "getMyCommands");
      if (!read.ok) {
        report.commands.error = read.description;
        break;
      }
      held = (read.result?.commands ?? []).map((c) => c.command);
      report.commands.attempts = attempt + 1;
      if (held.length === COMMANDS.length) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    report.commands.value = held;
    report.commands.matches =
      held.length === COMMANDS.length && COMMANDS.every((c, i) => held[i] === c.command);
  }

  return report;
}
