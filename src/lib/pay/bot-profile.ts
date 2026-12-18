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
  { command: "paysupport", description: "Payments and refunds" },
  { command: "support", description: "Get in touch" },
  { command: "terms", description: "What Pro is and what it costs" },
];

export interface ProfileReport {
  shortDescription: { set: boolean; value: string | null; matches: boolean; error?: string };
  description: { set: boolean; value: string | null; matches: boolean; error?: string };
  commands: { set: boolean; value: string[]; matches: boolean; error?: string };
}

export async function setBotProfile(token: string): Promise<ProfileReport> {
  const report: ProfileReport = {
    shortDescription: { set: false, value: null, matches: false },
    description: { set: false, value: null, matches: false },
    commands: { set: false, value: [], matches: false },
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

  const list = await bot<boolean>(token, "setMyCommands", { commands: COMMANDS });
  if (!list.ok) {
    report.commands.error = list.description;
  } else {
    report.commands.set = true;
    const read = await bot<{ commands?: BotCommand[] }>(token, "getMyCommands");
    if (read.ok) {
      const held = (read.result?.commands ?? []).map((c) => c.command);
      report.commands.value = held;
      report.commands.matches =
        held.length === COMMANDS.length && COMMANDS.every((c, i) => held[i] === c.command);
    } else {
      report.commands.error = read.description;
    }
  }

  return report;
}
