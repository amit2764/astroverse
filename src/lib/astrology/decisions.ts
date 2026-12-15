import type { BirthChartResult } from "@/lib/astrology/types";
import { nakshatraOf } from "@/lib/astrology/daily";
import type { Panchang } from "@/lib/astrology/panchang";
import type { DaySnapshot } from "@/lib/astrology/daily";

export interface Decision {
  id: string;
  question: string;
  keywords: string[];
  verdict: "Yes" | "Hold" | "No";
  reason: string;
}

/** Tara bal: the nine taras counted from the birth nakshatra to today's Moon. */
const GOOD_TARAS = new Set([2, 4, 6, 8, 9]);

function taraFrom(natalIndex: number, todayIndex: number): { tara: number; good: boolean } {
  const tara = ((todayIndex - natalIndex + 27) % 27) % 9 + 1;
  return { tara, good: GOOD_TARAS.has(tara) };
}

/** Rikta tithis (4, 9, 14 in either fortnight) are the classical ones to avoid for starts. */
function rikta(tithiIndex: number): boolean {
  const within = (tithiIndex % 15) + 1;
  return within === 4 || within === 9 || within === 14;
}

export function decisionsFor(
  natal: BirthChartResult,
  day: DaySnapshot,
  panchang: Panchang,
  now: Date
): Decision[] {
  const natalMoon = natal.planets.find((p: { planet: string }) => p.planet === "Moon");
  const natalIndex = natalMoon ? nakshatraOf(natalMoon.longitude).index : 0;
  const tara = taraFrom(natalIndex, panchang.nakshatra.index);

  const clock = now.getHours() * 60 + now.getMinutes();
  const window = panchang.choghadiya.find((w) => {
    const [sh, sm] = w.start.split(":").map(Number);
    const [eh, em] = w.end.split(":").map(Number);
    return clock >= sh * 60 + sm && clock < eh * 60 + em;
  });
  const chogGood = Boolean(window?.good);

  const rahu = panchang.rahuKaal;
  const inRahu = rahu
    ? (() => {
        const [sh, sm] = rahu.start.split(":").map(Number);
        const [eh, em] = rahu.end.split(":").map(Number);
        return clock >= sh * 60 + sm && clock < eh * 60 + em;
      })()
    : false;

  const material = !rikta(panchang.tithi.index);
  const movement = !inRahu;

  const votes = (a: boolean, b: boolean, c: boolean) => Number(a) + Number(b) + Number(c);

  const make = (
    id: string,
    question: string,
    keywords: string[],
    ruleGood: boolean,
    ruleName: string
  ): Decision => {
    const score = votes(tara.good, chogGood, ruleGood);
    const verdict = score >= 2 ? "Yes" : score === 1 ? "Hold" : "No";
    const reasons = [
      `tara bal ${tara.good ? "is with you" : "is against you"} (tara ${tara.tara} from your birth star)`,
      `${window ? window.name : "this part of the day"} is ${chogGood ? "a good choghadiya" : "not a good choghadiya"}`,
      ruleName,
    ];
    return { id, question, keywords, verdict, reason: reasons.join("; ") };
  };

  return [
    make("money", "Money in or out today?", ["money", "pay", "loan", "invest", "refund", "salary"], material,
      material ? "the tithi is not a rikta one, so it carries material work" : "the tithi is rikta, which the texts keep clear of material work"),
    make("sign", "Sign something today?", ["sign", "contract", "agreement", "paper", "document", "register"], material,
      material ? "the tithi is not a rikta one, so paper work holds" : "the tithi is rikta, which the texts keep clear of signing"),
    make("message", "Send that message today?", ["message", "text", "reply", "email", "call", "ask"], movement,
      movement ? "you are clear of rahu kaal" : "you are inside rahu kaal, which the texts keep clear of new speech"),
    make("travel", "Travel today?", ["travel", "trip", "journey", "train", "flight", "go to", "drive"], movement,
      movement ? "you are clear of rahu kaal" : "you are inside rahu kaal, which the texts keep clear of setting out"),
    make("start", "Start the new work today?", ["start", "begin", "launch", "open", "new work", "apply"], material,
      material ? "the tithi is not a rikta one, so beginnings hold" : "the tithi is rikta, which the texts keep clear of beginnings"),
    make("buy", "Buy the thing today?", ["buy", "purchase", "order", "shop", "book"], material,
      material ? "the tithi is not a rikta one, so buying holds" : "the tithi is rikta, which the texts keep clear of buying"),
    make("hard", "Have the hard conversation today?", ["hard", "confront", "argument", "difficult", "tell him", "tell her"], movement,
      movement ? "you are clear of rahu kaal" : "you are inside rahu kaal, which the texts keep clear of confrontation"),
  ];
}

/** The closest seeded decisions for a typed line, or none when nothing matches. */
export function classify(question: string, list: Decision[]): Decision[] {
  const q = question.toLowerCase();
  return list
    .map((d) => ({ d, hits: d.keywords.filter((k) => q.includes(k)).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 2)
    .map((x) => x.d);
}
