import { z } from "zod";
import type { BirthChartResult } from "@/lib/astrology/types";
import { getMoonPhase, type MoonPhaseInfo } from "@/lib/astrology/moon";
import { findTransitAspects, getTransitPositions, type TransitAspect } from "@/lib/astrology/transits";

export interface DailyReading {
  headline: string;
  sky: string;
  focus: string;
  connection: string;
  practice: string;
  disclaimer: string;
  source: "computed" | "groq" | "gemini";
}

const DISCLAIMER =
  "Readings are a reflective tool, not a prediction, and never medical, financial or legal advice.";

interface SignProfile {
  element: "Fire" | "Earth" | "Air" | "Water";
  modality: "Cardinal" | "Fixed" | "Mutable";
  core: string;
  inLove: string;
  atWork: string;
  need: string;
}

const SIGNS: Record<string, SignProfile> = {
  Aries: { element: "Fire", modality: "Cardinal", core: "you move first and explain later", inLove: "direct pursuit and quick honesty", atWork: "starting things and setting pace", need: "a fight worth having" },
  Taurus: { element: "Earth", modality: "Fixed", core: "you trust what you can hold and repeat", inLove: "steady presence and physical reliability", atWork: "building something that lasts", need: "calm and unhurried time" },
  Gemini: { element: "Air", modality: "Mutable", core: "you think out loud and change your mind usefully", inLove: "conversation that never runs dry", atWork: "translating between people and ideas", need: "something new to read or ask" },
  Cancer: { element: "Water", modality: "Cardinal", core: "you read a room before you enter it", inLove: "care expressed as protection and food", atWork: "holding a team together", need: "to feel safe" },
  Leo: { element: "Fire", modality: "Fixed", core: "you are at your best when someone is watching", inLove: "generosity and visible loyalty", atWork: "leading from the front", need: "to be seen, not managed" },
  Virgo: { element: "Earth", modality: "Mutable", core: "you fix what others walk past", inLove: "practical service and small corrections", atWork: "precision and cleanup", need: "order in the small things" },
  Libra: { element: "Air", modality: "Cardinal", core: "you weigh both sides until a third appears", inLove: "fairness and shared aesthetics", atWork: "negotiating and balancing", need: "someone to decide with, not for" },
  Scorpio: { element: "Water", modality: "Fixed", core: "you go all the way in or stay out", inLove: "depth, privacy and total attention", atWork: "research and quiet leverage", need: "honesty with no performance" },
  Sagittarius: { element: "Fire", modality: "Mutable", core: "you need the horizon to stay interested", inLove: "adventure and blunt humour", atWork: "vision, teaching, expansion", need: "room to move and a bigger why" },
  Capricorn: { element: "Earth", modality: "Cardinal", core: "you measure time in results", inLove: "commitment shown through reliability", atWork: "long games and structure", need: "respect and clear terms" },
  Aquarius: { element: "Air", modality: "Fixed", core: "you stand slightly outside and see the pattern", inLove: "friendship first and freedom inside it", atWork: "systems and unconventional fixes", need: "space to be strange" },
  Pisces: { element: "Water", modality: "Mutable", core: "you absorb what others are feeling", inLove: "merging and imaginative tenderness", atWork: "intuition, image, empathy", need: "quiet and a boundary" },
};

const RULERS: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun",
  Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

const ASPECT_VERB: Record<TransitAspect["aspect"], string> = {
  Conjunction: "sits on",
  Sextile: "opens a door to",
  Square: "presses on",
  Trine: "flows with",
  Opposition: "pulls against",
};

const SUPPORTIVE_QUALITY: Record<string, string> = {
  Sun: "effort turns into visibility without much pushing",
  Mercury: "conversations travel further than you expect",
  Venus: "warmth lands where you offer it",
  Mars: "energy is available and easy to aim",
  Jupiter: "small openings grow faster than they should",
  Saturn: "structure holds whatever you build inside it",
};

const TESTING_QUALITY: Record<string, string> = {
  Sun: "the gap between what you want and what you show gets wide",
  Mercury: "words arrive before the thought is finished",
  Venus: "affection and attention get out of step",
  Mars: "the impulse to force something is stronger than the need for it",
  Jupiter: "promises run ahead of capacity",
  Saturn: "delay is information, not punishment",
};

const NATAL_POINT_MEANING: Record<string, string> = {
  Sun: "your sense of direction",
  Moon: "your mood and instincts",
  Ascendant: "how you come across before you speak",
};

function signOf(chart: BirthChartResult, planet: string): string {
  return chart.planets.find((p) => p.planet === planet)?.sign ?? "Aries";
}

function houseOf(chart: BirthChartResult, planet: string): number | null {
  return chart.planets.find((p) => p.planet === planet)?.house ?? null;
}

function houseSign(chart: BirthChartResult, house: number): string | null {
  if (chart.houses.length !== 12) return null;
  const cusp = chart.houses[house - 1];
  const idx = Math.floor((((cusp % 360) + 360) % 360) / 30) % 12;
  return Object.keys(SIGNS)[idx];
}

function elementBalance(chart: BirthChartResult): Record<string, number> {
  const tally: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const points = chart.planets.filter((p) => p.planet !== "Pluto" && p.planet !== "Neptune" && p.planet !== "Uranus");
  for (const p of points) tally[SIGNS[p.sign].element] += 1;
  if (chart.ascendantSign) tally[SIGNS[chart.ascendantSign].element] += 1;
  return tally;
}

function dominantElement(chart: BirthChartResult): string {
  const tally = elementBalance(chart);
  return Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
}

function scarcestElement(chart: BirthChartResult): string {
  const tally = elementBalance(chart);
  return Object.entries(tally).sort((a, b) => a[1] - b[1])[0][0];
}

const ELEMENT_PRACTICE: Record<string, string> = {
  Fire: "Move your body before you make the decision. Fire thinks best in motion.",
  Earth: "Do the smallest physical version of the task. Earth needs contact, not plans.",
  Air: "Write the thing down and read it back out loud. Air needs distance from the thought.",
  Water: "Name what you feel to one person you trust. Water needs to be witnessed, not solved.",
};

export function computeDailyReading(chart: BirthChartResult, date: Date): DailyReading {
  const phase: MoonPhaseInfo = getMoonPhase(date);
  const aspects = findTransitAspects(chart, date);
  const top = aspects[0];
  const sunSign = signOf(chart, "Sun");
  const moonSign = signOf(chart, "Moon");
  const venusSign = signOf(chart, "Venus");
  const venusHouse = houseOf(chart, "Venus");
  const tenth = houseSign(chart, 10);
  const tenthSign = tenth ?? sunSign;
  const ruler = RULERS[tenthSign];
  const rulerSign = signOf(chart, ruler);
  const rulerHouse = houseOf(chart, ruler);
  const dominant = dominantElement(chart);
  const scarce = scarcestElement(chart);
  const transits = getTransitPositions(date);

  const headline = top
    ? `${top.transitPlanet} ${ASPECT_VERB[top.aspect]} your natal ${top.natalPoint}`
    : `The Moon in ${phase.sign}, ${Math.round(phase.illumination * 100)}% lit`;

  const sky = top
    ? `${top.transitPlanet} ${ASPECT_VERB[top.aspect]} your natal ${top.natalPoint} within ${top.orb}°, so ${
        top.tone === "supportive" ? SUPPORTIVE_QUALITY[top.transitPlanet] : TESTING_QUALITY[top.transitPlanet]
      }. That is about ${NATAL_POINT_MEANING[top.natalPoint]}. The Moon is in ${phase.sign} and ${phase.waxing ? "still growing" : "past full"}, at ${Math.round(
        phase.illumination * 100
      )}% light.`
    : `No planet is within three degrees of your Sun, Moon or Ascendant today, which is a quiet sky. The Moon is in ${phase.sign} at ${Math.round(
        phase.illumination * 100
      )}% light, and ${transits[0].planet} is in ${transits[0].sign}.`;

  const focus = `Your tenth house begins in ${tenthSign}, so work reads as ${SIGNS[tenthSign].atWork}. Its ruler ${ruler} sits in ${rulerSign}${
    rulerHouse ? ` in house ${rulerHouse}` : ""
  }, which is where effort actually turns into something others can see.`;

  const connection = `Venus in ${venusSign}${venusHouse ? `, house ${venusHouse},` : ""} shows affection as ${SIGNS[venusSign].inLove}. Your Moon in ${moonSign} needs ${
    SIGNS[moonSign].need
  } before it opens up.`;

  const practice = `You run on ${dominant} and are thin on ${scarce}. ${ELEMENT_PRACTICE[dominant]} ${
    scarce === "Water" ? "Drink water and slow your breathing before a hard conversation." : ""
  }`.trim();

  return { headline, sky, focus, connection, practice, disclaimer: DISCLAIMER, source: "computed" };
}

// ---------------------------------------------------------------------------
// Question answering
// ---------------------------------------------------------------------------

type Topic = "love" | "career" | "money" | "health" | "home" | "travel" | "self" | "decision" | "timing" | "general";

const TOPIC_RULES: Array<{ topic: Topic; pattern: RegExp }> = [
  { topic: "love", pattern: /\b(love|loving|relationships?|marriage|married|partner|boyfriend|girlfriend|husband|wife|crush|dating|romance|romantic|ex)\b/i },
  { topic: "career", pattern: /\b(careers?|jobs?|work|working|promotion|boss|business|businesses|company|interview|office|profession|professional)\b/i },
  { topic: "money", pattern: /\b(money|income|salary|salaries|finance|finances|financial|loans?|debts?|invest|investing|investment|savings|profits?|earnings?|emi)\b/i },
  { topic: "health", pattern: /\b(health|healthy|body|sleep|stress|stressed|anxiety|energy|illness|sick|diet|fitness)\b/i },
  { topic: "home", pattern: /\b(home|house|family|mother|father|property|parents|siblings?|brother|sister)\b/i },
  { topic: "travel", pattern: /\b(travel|travelling|abroad|visa|foreign|study|studies|education|exams?|higher)\b/i },
  { topic: "timing", pattern: /\b(when|how long|timing|soon|months?|years?)\b/i },
  { topic: "decision", pattern: /\b(should i|decide|deciding|decision|choice|choose|options?|which one)\b/i },
  { topic: "self", pattern: /\b(who am i|purpose|myself|life path|personality|strengths?|weakness(es)?)\b/i },
];

const TOPIC_HOUSE: Record<Topic, number> = {
  love: 7, career: 10, money: 2, health: 6, home: 4, travel: 9, self: 1, decision: 3, timing: 10, general: 1,
};

const TOPIC_PLANET: Record<Topic, string> = {
  love: "Venus", career: "Saturn", money: "Jupiter", health: "Mars", home: "Moon",
  travel: "Jupiter", self: "Sun", decision: "Mercury", timing: "Saturn", general: "Sun",
};

const TOPIC_OPENING: Record<Topic, string> = {
  love: "Relationships in your chart run through the seventh house",
  career: "Work in your chart runs through the tenth house",
  money: "Resources in your chart run through the second house",
  health: "The body and routine in your chart run through the sixth house",
  home: "Home and family in your chart run through the fourth house",
  travel: "Study, travel and the bigger picture run through your ninth house",
  self: "Identity in your chart starts at the first house and the Ascendant",
  decision: "Decisions in your chart run through Mercury and the third house",
  timing: "Timing in your chart is a Saturn question before it is anything else",
  general: "Your chart as a whole",
};

export function detectTopic(question: string): Topic {
  for (const rule of TOPIC_RULES) if (rule.pattern.test(question)) return rule.topic;
  return "general";
}

export interface AnswerContext {
  chart: BirthChartResult;
  question: string;
  date: Date;
}

export function computeAnswer({ chart, question, date }: AnswerContext): string {
  const topic = detectTopic(question);
  const house = TOPIC_HOUSE[topic];
  const planet = TOPIC_PLANET[topic];
  const houseSignName = houseSign(chart, house) ?? signOf(chart, "Sun");
  const planetSign = signOf(chart, planet);
  const planetHouse = houseOf(chart, planet);
  const planetRetro = chart.planets.find((p) => p.planet === planet)?.retrograde ?? false;
  const phase = getMoonPhase(date);
  const aspects = findTransitAspects(chart, date);
  const relevant = aspects.find((a) => a.transitPlanet === planet) ?? aspects[0];

  const lines: string[] = [];

  lines.push(
    `${TOPIC_OPENING[topic]}, which begins in ${houseSignName} for you. Read plainly, that means it behaves like ${houseSignName}: ${SIGNS[houseSignName].core}.`
  );

  lines.push(
    `${planet} is your ${topic === "general" ? "starting" : topic} planet here, and it sits in ${planetSign}${
      planetHouse ? ` in your ${ordinal(planetHouse)} house` : ""
    }${planetRetro ? " and is retrograde in your natal chart, so it tends to act inward before it acts outward" : ""}. That is why it shows up the way ${planetSign} works: ${SIGNS[planetSign].core}.`
  );

  if (relevant) {
    lines.push(
      `Right now ${relevant.transitPlanet} ${ASPECT_VERB[relevant.aspect]} your natal ${relevant.natalPoint} within ${relevant.orb}°, so ${
        relevant.tone === "supportive" ? SUPPORTIVE_QUALITY[relevant.transitPlanet] : TESTING_QUALITY[relevant.transitPlanet]
      }.`
    );
  } else {
    lines.push(`The sky is quiet on your chart's main points today, which favours deciding rather than reacting.`);
  }

  const moonLine =
    phase.waxing
      ? `The Moon is ${Math.round(phase.illumination * 100)}% lit and still growing, so this is a building phase rather than a finishing one.`
      : `The Moon is ${Math.round(phase.illumination * 100)}% lit and past full, which suits clearing and closing rather than starting.`;
  lines.push(moonLine);

  lines.push(adviceFor(topic, phase));

  return lines.join(" ");
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function adviceFor(topic: Topic, phase: MoonPhaseInfo): string {
  const base: Record<Topic, string> = {
    love: "Say the true thing plainly and let the other person respond to the real version of you.",
    career: "Put the work where it can be seen, then let the result speak instead of describing it.",
    money: "Write the actual numbers down before you decide anything. Guessing is the expensive part.",
    health: "Treat sleep and food as the intervention, not the reward for finishing everything else.",
    home: "Handle the conversation with the family member you have been avoiding, briefly and kindly.",
    travel: "Take the concrete step that has a deadline: the form, the date, the deposit.",
    self: "Pick the version of yourself you want to be seen as, then act like that for one day.",
    decision: "Choose the option you would defend to someone you respect, and stop re-reading the others.",
    timing: "Give it the time it needs rather than the time you want. Check again in one lunar cycle.",
    general: "Choose one thing and finish it before opening the next.",
  };
  const pacing = phase.waxing
    ? "Build while the Moon grows."
    : "Release while the Moon wanes.";
  return `${base[topic]} ${pacing}`;
}

// ---------------------------------------------------------------------------
// Optional LLM path. Any failure falls back to the computed reading.
// ---------------------------------------------------------------------------

const LlmReadingSchema = z.object({
  headline: z.string().min(3).max(120),
  sky: z.string().min(20).max(700),
  focus: z.string().min(20).max(700),
  connection: z.string().min(20).max(700),
  practice: z.string().min(20).max(700),
});

function llmProvider(): { provider: "groq" | "gemini"; key: string } | null {
  const preferred = (process.env.LLM_PROVIDER || "groq").toLowerCase();
  if (preferred === "gemini" && process.env.GEMINI_API_KEY) {
    return { provider: "gemini", key: process.env.GEMINI_API_KEY };
  }
  if (process.env.GROQ_API_KEY) return { provider: "groq", key: process.env.GROQ_API_KEY };
  if (process.env.GEMINI_API_KEY) return { provider: "gemini", key: process.env.GEMINI_API_KEY };
  return null;
}

export function llmConfigured(): boolean {
  return llmProvider() !== null;
}

function chartFacts(chart: BirthChartResult, date: Date): string {
  const phase = getMoonPhase(date);
  const aspects = findTransitAspects(chart, date).slice(0, 3);
  const placements = chart.planets
    .map((p) => `${p.planet} ${p.sign} ${p.degreeInSign}°${p.house ? ` house ${p.house}` : ""}${p.retrograde ? " retrograde" : ""}`)
    .join("; ");
  const transitText = aspects
    .map((a) => `transiting ${a.transitPlanet} ${a.aspect.toLowerCase()} natal ${a.natalPoint} (orb ${a.orb}°)`)
    .join("; ");
  return [
    `System: ${chart.system}${chart.ayanamsa ? ` (${chart.ayanamsa})` : ""}.`,
    `Ascendant: ${chart.ascendantSign ?? "unknown"}${chart.ascendantDegree !== null ? ` ${chart.ascendantDegree}°` : ""}.`,
    `Placements: ${placements}.`,
    `Moon phase: ${phase.name}, ${Math.round(phase.illumination * 100)}% illuminated, in ${phase.sign}.`,
    transitText ? `Active transits: ${transitText}.` : "Active transits: none within orb.",
  ].join("\n");
}

const SYSTEM_PROMPT =
  "You are AstroVerse, an editorial astrology writer. Use only the chart facts given. Never invent placements. " +
  "Never diagnose illness, guarantee money, predict death, or promise a specific outcome. Write plainly, in second person, " +
  "with no emoji and no headings. Return strict JSON with keys headline, sky, focus, connection, practice.";

async function callLlm(prompt: string): Promise<DailyReading | null> {
  const configured = llmProvider();
  if (!configured) return null;
  try {
    let raw = "";
    if (configured.provider === "groq") {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${configured.key}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
          max_tokens: 700,
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      raw = data.choices?.[0]?.message?.content ?? "";
    } else {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${configured.key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${SYSTEM_PROMPT}\n\n${prompt}` }] }],
            generationConfig: { responseMimeType: "application/json", maxOutputTokens: 700, temperature: 0.7 },
          }),
          signal: AbortSignal.timeout(12000),
        }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    }
    const parsed = LlmReadingSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    return { ...parsed.data, disclaimer: DISCLAIMER, source: configured.provider };
  } catch {
    return null;
  }
}

export async function generateDailyReading(chart: BirthChartResult, date: Date): Promise<DailyReading> {
  const fallback = computeDailyReading(chart, date);
  if (!llmConfigured()) return fallback;
  const prompt = [
    "Write today's reading for this chart.",
    chartFacts(chart, date),
    `Today is ${date.toISOString().slice(0, 10)}.`,
    "Each field is two to three sentences. Reference the actual signs, houses and transits above. Do not add a disclaimer field.",
  ].join("\n");
  const llm = await callLlm(prompt);
  return llm ?? fallback;
}

export async function answerQuestion(
  chart: BirthChartResult,
  question: string,
  date: Date,
  history: Array<{ role: "user" | "assistant"; text: string }> = []
): Promise<{ answer: string; source: DailyReading["source"] }> {
  const computed = computeAnswer({ chart, question, date });
  if (!llmConfigured()) return { answer: computed, source: "computed" };
  const transcript = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "AstroVerse"}: ${m.text}`)
    .join("\n");
  const prompt = [
    "Answer the user's question from this chart.",
    chartFacts(chart, date),
    transcript ? `Conversation so far:\n${transcript}` : "",
    `Question: ${question}`,
    "Reply as three to five sentences of plain prose, no headings, no lists, no JSON. Ground every claim in the chart facts.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const configured = llmProvider();
  if (!configured) return { answer: computed, source: "computed" };
  try {
    let raw = "";
    if (configured.provider === "groq") {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${configured.key}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
          max_tokens: 400,
          temperature: 0.75,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) return { answer: computed, source: "computed" };
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      raw = data.choices?.[0]?.message?.content ?? "";
    } else {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${configured.key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${SYSTEM_PROMPT}\n\n${prompt}` }] }],
            generationConfig: { maxOutputTokens: 400, temperature: 0.75 },
          }),
          signal: AbortSignal.timeout(12000),
        }
      );
      if (!res.ok) return { answer: computed, source: "computed" };
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    }
    const cleaned = raw.trim();
    if (cleaned.length < 40) return { answer: computed, source: "computed" };
    return { answer: cleaned, source: configured.provider };
  } catch {
    return { answer: computed, source: "computed" };
  }
}
