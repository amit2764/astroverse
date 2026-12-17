import crypto from "node:crypto";
import type { DrawnCardView } from "@/lib/systems/catalog";

export interface TarotCard {
  id: string;
  name: string;
  arcana: "Major" | "Minor";
  keywords: string[];
  uprightMeaning: string;
  reversedMeaning: string;
}

export interface DrawnTarotCard extends TarotCard {
  reversed: boolean;
  position: string;
}

const BASE_MAJORS: TarotCard[] = [
  { id: "0", name: "The Fool", arcana: "Major", keywords: ["Beginnings", "Trust", "Curiosity"], uprightMeaning: "A fresh chapter opens when you step forward without overthinking.", reversedMeaning: "Pause to check your footing before leaping." },
  { id: "1", name: "The Magician", arcana: "Major", keywords: ["Agency", "Skill", "Focus"], uprightMeaning: "You already hold the tools needed to shape your next step.", reversedMeaning: "Scattered energy; narrow your focus to one craft." },
  { id: "2", name: "The High Priestess", arcana: "Major", keywords: ["Intuition", "Stillness", "Depth"], uprightMeaning: "Listen to quiet inner knowing before seeking external validation.", reversedMeaning: "Ignoring subtle signals or rushing a decision." },
  { id: "3", name: "The Empress", arcana: "Major", keywords: ["Abundance", "Care", "Creativity"], uprightMeaning: "Nurture what you want to see grow; patience brings warmth.", reversedMeaning: "Remember to replenish your own energy first." },
  { id: "4", name: "The Emperor", arcana: "Major", keywords: ["Structure", "Boundaries", "Stability"], uprightMeaning: "Clear boundaries and steady structure support your goals.", reversedMeaning: "Rigidity; soften control where collaboration helps." },
  { id: "6", name: "The Lovers", arcana: "Major", keywords: ["Alignment", "Choice", "Harmony"], uprightMeaning: "Values and heart align around an authentic choice.", reversedMeaning: "Inner conflict; clarify what truly matters to you." },
  { id: "9", name: "The Hermit", arcana: "Major", keywords: ["Introspection", "Wisdom", "Solitude"], uprightMeaning: "Quiet reflection reveals the lantern for your next step.", reversedMeaning: "Isolation; share your thoughts with someone trusted." },
  { id: "10", name: "Wheel of Fortune", arcana: "Major", keywords: ["Cycles", "Turning Point", "Change"], uprightMeaning: "A natural shift in momentum invites adaptability.", reversedMeaning: "Resisting change only prolongs friction." },
  { id: "17", name: "The Star", arcana: "Major", keywords: ["Hope", "Renewal", "Clarity"], uprightMeaning: "Calm renewal follows a demanding period; trust the horizon.", reversedMeaning: "Reconnect with small daily practices that restore hope." },
  { id: "19", name: "The Sun", arcana: "Major", keywords: ["Vitality", "Joy", "Warmth"], uprightMeaning: "Clarity, warmth, and honest expression illuminate your path.", reversedMeaning: "Temporary clouds; joy is still present in small moments." },
];

/**
 * Cryptographically random card draw, strictly separated from AI interpretation.
 */
export function drawTarotCards(
  spreadType: "daily" | "one_card" | "three_card",
  /** Where the randomness comes from. A stored draw passes a seeded generator so the same
   *  state reproduces the same cards; anything else gets the cryptographic one. */
  rng: () => number = () => crypto.randomInt(0, 2 ** 30) / 2 ** 30
): DrawnTarotCard[] {
  const count = spreadType === "three_card" ? 3 : 1;
  const positions: DrawnTarotCard["position"][] =
    spreadType === "three_card" ? ["Past", "Present", "Guidance"] : ["Daily"];

  const pool = [...TAROT_DECK];
  const drawn: DrawnTarotCard[] = [];

  for (let i = 0; i < count; i++) {
    const idx = Math.floor(rng() * pool.length) % pool.length;
    const [card] = pool.splice(idx, 1);
    const reversed = rng() < 0.5;
    drawn.push({
      ...card,
      reversed,
      position: positions[i],
    });
  }

  return drawn;
}

const MORE_MAJORS: TarotCard[] = [
  { id: "5", name: "The Hierophant", arcana: "Major", keywords: ["Tradition", "Teaching", "Convention"], uprightMeaning: "Established ways and a trusted teacher help more than improvising.", reversedMeaning: "Outgrowing a rule; question it before you follow it." },
  { id: "7", name: "The Chariot", arcana: "Major", keywords: ["Drive", "Will", "Direction"], uprightMeaning: "Opposing pulls can be steered into one direction by discipline.", reversedMeaning: "Lost direction or force without control." },
  { id: "8", name: "Strength", arcana: "Major", keywords: ["Courage", "Patience", "Gentleness"], uprightMeaning: "Calm persistence moves what force cannot.", reversedMeaning: "Self-doubt, or strength spent in the wrong place." },
  { id: "11", name: "Justice", arcana: "Major", keywords: ["Fairness", "Cause and effect", "Truth"], uprightMeaning: "Outcomes follow from what was actually done; be honest about it.", reversedMeaning: "Avoiding accountability, or an unfair judgement." },
  { id: "12", name: "The Hanged Man", arcana: "Major", keywords: ["Pause", "Surrender", "New view"], uprightMeaning: "Waiting and seeing it from another angle is the move.", reversedMeaning: "Stalling that no longer serves anything." },
  { id: "13", name: "Death", arcana: "Major", keywords: ["Ending", "Transition", "Release"], uprightMeaning: "Something is finished and the space it leaves is the point.", reversedMeaning: "Holding on to what has already ended." },
  { id: "14", name: "Temperance", arcana: "Major", keywords: ["Balance", "Moderation", "Blending"], uprightMeaning: "Mixing opposites patiently gives the right measure.", reversedMeaning: "Excess or imbalance that needs correcting." },
  { id: "15", name: "The Devil", arcana: "Major", keywords: ["Attachment", "Habit", "Bondage"], uprightMeaning: "A tie you chose and could undo is shaping your behaviour.", reversedMeaning: "Loosening a pattern, with effort." },
  { id: "16", name: "The Tower", arcana: "Major", keywords: ["Upheaval", "Revelation", "Collapse"], uprightMeaning: "A structure built on a false base comes down; the truth is clearer after.", reversedMeaning: "A collapse avoided or delayed, not resolved." },
  { id: "18", name: "The Moon", arcana: "Major", keywords: ["Uncertainty", "Dreams", "Illusion"], uprightMeaning: "Things are not yet clear; do not decide on fear or fantasy.", reversedMeaning: "Confusion lifting, slowly." },
  { id: "20", name: "Judgement", arcana: "Major", keywords: ["Reckoning", "Call", "Renewal"], uprightMeaning: "A moment of honest review and a call to answer it.", reversedMeaning: "Self-criticism that stops you answering the call." },
  { id: "21", name: "The World", arcana: "Major", keywords: ["Completion", "Wholeness", "Arrival"], uprightMeaning: "A cycle completes and you can see the whole of it.", reversedMeaning: "A loose end keeping the cycle open." },
];

const SUITS: Record<string, { domain: string; low: string; high: string }> = {
  Cups: { domain: "feeling and relationship", low: "an emotion", high: "an emotional matter" },
  Wands: { domain: "drive and action", low: "an impulse", high: "a project" },
  Swords: { domain: "thought and conflict", low: "a thought", high: "a dispute or decision" },
  Pentacles: { domain: "money, body and work", low: "a resource", high: "a practical matter" },
};

const RANKS: Array<{ rank: string; key: string; up: string; rev: string }> = [
  { rank: "Ace", key: "Beginning", up: "a new start in", rev: "a start that is blocked or premature in" },
  { rank: "Two", key: "Balance", up: "a choice or a pairing in", rev: "indecision or imbalance in" },
  { rank: "Three", key: "Growth", up: "early growth and cooperation in", rev: "a stall or friction in" },
  { rank: "Four", key: "Stability", up: "a pause and a stable base in", rev: "stagnation or restlessness in" },
  { rank: "Five", key: "Conflict", up: "tension and loss in", rev: "tension easing, or a loss accepted, in" },
  { rank: "Six", key: "Harmony", up: "recovery and flow in", rev: "a recovery that is not yet complete in" },
  { rank: "Seven", key: "Test", up: "a test of resolve in", rev: "doubt or evasion in" },
  { rank: "Eight", key: "Movement", up: "focused movement in", rev: "scattered effort in" },
  { rank: "Nine", key: "Near completion", up: "near completion and resilience in", rev: "strain just before the end in" },
  { rank: "Ten", key: "Fulfilment", up: "completion, and its weight, in", rev: "a burden carried too long in" },
  { rank: "Page", key: "Message", up: "a message or a beginner's curiosity in", rev: "immaturity or a message delayed in" },
  { rank: "Knight", key: "Pursuit", up: "pursuit and momentum in", rev: "recklessness or stalling in" },
  { rank: "Queen", key: "Mastery, inward", up: "mature, inward command of", rev: "a withheld or mismanaged hold on" },
  { rank: "King", key: "Mastery, outward", up: "mature, outward command of", rev: "control used badly in" },
];

/** The 56 minor arcana, composed from a rank theme and a suit domain, so each card is a real, consistent combination. */
const MINORS: TarotCard[] = Object.entries(SUITS).flatMap(([suit, info]) =>
  RANKS.map((r) => ({
    id: `${r.rank.toLowerCase()}-${suit.toLowerCase()}`,
    name: `${r.rank} of ${suit}`,
    arcana: "Minor" as const,
    keywords: [r.key, suit],
    uprightMeaning: `${r.up[0].toUpperCase()}${r.up.slice(1)} ${info.domain}.`,
    reversedMeaning: `${r.rev[0].toUpperCase()}${r.rev.slice(1)} ${info.domain}.`,
  }))
);

export const TAROT_DECK: TarotCard[] = [...BASE_MAJORS, ...MORE_MAJORS, ...MINORS];

const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

const RANK_ORDER = ["ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "page", "knight", "queen", "king"];

/** The numeral a card carries on its face: the major's own number, and for a minor
 *  the rank counted from the ace. The court cards carry no numeral in tarot, and
 *  printing one would put another card's number on the card (XIV is Temperance, not
 *  the King of Wands), so they answer with an empty string. */
export function numeralOf(card: TarotCard): string {
  if (card.arcana === "Major") return ROMAN[Number(card.id)] ?? "";
  const rank = card.id.split("-")[0];
  const index = RANK_ORDER.indexOf(rank);
  if (index < 0 || index >= 10) return "";
  return ROMAN[index + 1];
}

/** The drawn cards in the shape the screen renders. */
export function cardViews(cards: DrawnTarotCard[]): DrawnCardView[] {
  return cards.map((card) => ({
    id: card.id,
    name: card.name,
    numeral: numeralOf(card),
    arcana: card.arcana,
    reversed: card.reversed,
    position: card.position,
    keywords: card.keywords,
  }));
}

export function drawSpread(
  positions: string[],
  rng: () => number = () => crypto.randomInt(0, 2 ** 30) / 2 ** 30
): DrawnTarotCard[] {
  const pool = [...TAROT_DECK];
  return positions.map((position) => {
    const [card] = pool.splice(Math.floor(rng() * pool.length) % pool.length, 1);
    return { ...card, reversed: rng() < 0.5, position };
  });
}
