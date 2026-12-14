import crypto from "node:crypto";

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
  position: "Daily" | "Past" | "Present" | "Guidance";
}

export const TAROT_DECK: TarotCard[] = [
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
  { id: "ace-cups", name: "Ace of Cups", arcana: "Minor", keywords: ["Emotional Renewal", "Openness"], uprightMeaning: "A fresh current of emotional openness and creative inspiration.", reversedMeaning: "Guardedness; allow yourself to feel safely." },
  { id: "six-wands", name: "Six of Wands", arcana: "Minor", keywords: ["Recognition", "Progress"], uprightMeaning: "Steady effort earns quiet recognition and confidence.", reversedMeaning: "Seek internal validation rather than applause." },
];

/**
 * Cryptographically random card draw, strictly separated from AI interpretation.
 */
export function drawTarotCards(
  spreadType: "daily" | "one_card" | "three_card"
): DrawnTarotCard[] {
  const count = spreadType === "three_card" ? 3 : 1;
  const positions: DrawnTarotCard["position"][] =
    spreadType === "three_card" ? ["Past", "Present", "Guidance"] : ["Daily"];

  const pool = [...TAROT_DECK];
  const drawn: DrawnTarotCard[] = [];

  for (let i = 0; i < count; i++) {
    const idx = crypto.randomInt(0, pool.length);
    const [card] = pool.splice(idx, 1);
    const reversed = crypto.randomInt(0, 2) === 1;
    drawn.push({
      ...card,
      reversed,
      position: positions[i],
    });
  }

  return drawn;
}
