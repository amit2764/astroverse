import { calculateBirthChart } from "@/lib/astrology/engine";
import { getTopic, numerologyReading, tarotReading, vedicReading, westernReading, type SystemReading } from "../readings";
import { castHexagram, ichingReading, runesReading, drawRunes } from "../content-oracles";
import { chineseReading, kpReading } from "../content-chinese-kp";
import { jaiminiReading, prashnaReading } from "../content-jaimini-prashna";
import { celticCrossReading, yesNoReading, CELTIC_POSITIONS } from "../content-spreads";
import { progressionsReading, solarReturnReading, transitCalendarReading } from "../content-timing";
import { chaldeanReading } from "../content-chaldean";
import { drawSpread, drawTarotCards } from "@/lib/tarot/deck";
import { seededRandom } from "@/lib/draws";
import { SYSTEMS } from "../catalog";

const input = { birthDate: "1994-12-19", birthTime: "08:42", birthTimeUnknown: false, latitude: 25.44478, longitude: 81.84322, timezoneOffsetMinutes: 330 };
const tropical = calculateBirthChart(input, "western");
const sidereal = calculateBirthChart(input, "vedic");
const birthUtc = new Date("1994-12-19T03:12:00Z");
const now = new Date("2026-12-18T08:00:00Z");
const rand = seededRandom(424242);

export function allReadingsFor(topicId: string): SystemReading[] {
  const topic = getTopic(topicId);
  const byId: Record<string, SystemReading> = {
    western: westernReading(tropical, topic, now),
    vedic: vedicReading(sidereal, birthUtc, topic, now),
    progressions: progressionsReading(tropical, birthUtc, topic, now, 330),
    solarReturn: solarReturnReading(tropical, topic, now, 330, input.latitude, input.longitude),
    transits: transitCalendarReading(tropical, topic, now, 330),
    chaldean: chaldeanReading("Amit Kaushal", input.birthDate, topic),
    tarot: tarotReading(tropical, topic, drawTarotCards("three_card", rand)),
    numerology: numerologyReading(input.birthDate, topic, now, "Amit Kaushal"),
  };
  const wrap = (id: string, built: { headline: string; summary: string; answer?: string; verdict?: unknown; sections: SystemReading["sections"]; evidence: string[] }): SystemReading => ({
    system: id as SystemReading["system"],
    systemLabel: SYSTEMS.find((s) => s.id === id)?.label ?? id,
    topic: topic.id,
    topicLabel: topic.label,
    headline: built.headline,
    summary: built.summary,
    answer: built.answer,
    verdict: built.verdict as SystemReading["verdict"],
    sections: built.sections,
    evidence: built.evidence,
    disclaimer: "",
    source: "computed",
  });
  byId.chinese = wrap("chinese", chineseReading(input.birthDate, birthUtc, 8, 267, topic, now));
  byId.kp = wrap("kp", kpReading(sidereal, topic, now));
  byId.jaimini = wrap("jaimini", jaiminiReading(sidereal, topic, now));
  byId.prashna = wrap("prashna", prashnaReading(sidereal, topic, now, "25.44, 81.84"));
  byId.iching = wrap("iching", ichingReading(topic, castHexagram(rand)));
  byId.runes = wrap("runes", runesReading(topic, drawRunes(3, rand)));
  byId.celtic = wrap("celtic", celticCrossReading(tropical, topic, drawSpread(CELTIC_POSITIONS, rand)));
  byId.yesno = wrap("yesno", yesNoReading(topic, drawSpread(["The answer"], rand)));
  return SYSTEMS.map((s) => byId[s.id]).filter(Boolean);
}
