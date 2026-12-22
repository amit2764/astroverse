// The verdict layer.
//
// Every reading in the app answers the question first and explains itself second.
// This module owns that first answer: the decision pill, the headline in plain
// English, the two-sentence takeaway, and the two or three things to do about it.
//
// What lives here is wording and assembly, never astrology. Each method hands in
// the lean its own rules produced, plus the dated window it actually computed (or
// null when the method has no date to give), and this file turns that into the
// block the screen shows at the top. The mechanics stay in the sections, which the
// screen keeps collapsed under "See the astrological basis".
//
// The takeaway is written without planet, sign, card or number names on purpose:
// it is the part a person reads if they read nothing else. A test enforces that.

import type { TopicId } from "./catalog";

export type Lean = "supportive" | "mixed" | "challenging";

/** How strongly the method leans. Weak evidence must not be dressed as certainty. */
export type Confidence = "low" | "moderate" | "high";

/** A dated window the method actually computed, in ISO dates. */
export interface VerdictWindow {
  from: string;
  to: string;
  /** What the window is, in plain words, without the names of planets or periods. */
  label: string;
}

export type ActionKind = "window" | "whom" | "watch" | "step";

export interface VerdictAction {
  kind: ActionKind;
  label: string;
  text: string;
}

export interface ReadingVerdict {
  /** The lean, in the app's own vocabulary. */
  lean: Lean;
  /** The pill: LEAN YES, PROCEED WITH CAUTION, NOT YET. */
  pill: string;
  /** The short clause that sits beside the pill. */
  qualifier: string;
  /** The answer to the question, in one plain sentence. */
  headline: string;
  /** When: the computed window, or the one-line timing clue this method can give instead. */
  when: string;
  /** Whom: the person, in traits or where they meet. Null where the question asks about no one. */
  whom: string | null;
  /** Exactly two sentences. No planet, card or number names. */
  takeaway: string;
  /** Two or three concrete things to do, the first carrying the dates. */
  actions: VerdictAction[];
  /** The dated window, when the method computed one. */
  window: VerdictWindow | null;
  confidence: Confidence;
  /** What this method could not compute for this answer, in plain words. */
  honesty: string | null;
  /** The computed factor behind the lean, in this method's own terms. Two methods
   *  that disagree say here why, so the disagreement is explained rather than left
   *  for the reader to reconcile. */
  basis?: string | null;
  /** The reasoning in the method's own vocabulary, shown only when the reader asks for
   *  it: the named headline, the named paragraph and the factor, in that order. */
  detail?: string[];
  /** On a health or money question: what this reading is, said at the verdict itself,
   *  because the caveat cannot live in an accordion under a green badge. */
  caution: string | null;
}

// --- Topic wording -----------------------------------------------------------
// One entry per question the app answers. `watch` is the behavioural sign to look
// for; the three leanings each get a headline, a two-sentence takeaway and the one
// next step that fits. This is the writing the whole app is built on: it has to
// hold up without a single astrological term in it.

interface LeanCopy {
  headline: string;
  takeaway: string;
  step: string;
}

interface TopicCopy {
  /** What the decision is about, used where a sentence needs the subject. */
  stake: string;
  watch: string;
  /** Health and money only: the line the verdict itself carries, because a green badge in
   *  front of someone's treatment or their savings cannot leave the caveat in an accordion. */
  caution?: string;
  supportive: LeanCopy;
  mixed: LeanCopy;
  challenging: LeanCopy;
}

const TOPIC_COPY: Record<TopicId, TopicCopy> = {
  marriage: {
    stake: "a marriage decision",
    watch: "Watch whether the plans they describe come with dates attached, or only with feeling.",
    supportive: {
      headline: "The ground around a marriage decision is steady enough to move on it.",
      takeaway:
        "The ground around commitment is steady, so a decision made inside it is more likely to hold. Say what you want plainly and let the other person answer it before you plan anything around it.",
      step: "Put the question to the person directly, and agree a date to decide by.",
    },
    mixed: {
      headline: "The ground is mixed: nothing here blocks it and nothing here carries it.",
      takeaway:
        "Nothing in this reading blocks a marriage and nothing in it carries one either, which leaves the decision as the missing piece rather than the date. Make that decision on what you actually know, not on what you hope will be true.",
      step: "Name the one unresolved expectation out loud this week.",
    },
    challenging: {
      headline: "Hold off on a marriage decision until the doubts are said out loud.",
      takeaway:
        "A commitment made now would rest on doubts nobody has said yet, and those do not stay quiet for long. Talk about expectations before families are involved, then decide with clean information.",
      step: "Have the conversation about expectations before involving either family.",
    },
  },
  business: {
    stake: "the business",
    watch: "Watch for a partner or customer who talks about scale before they have paid once.",
    supportive: {
      headline: "The business can take a real commitment of money or effort.",
      takeaway:
        "The conditions support building rather than waiting, so a decision you have been circling can be made. Put the money into the one place you can measure, instead of spreading it across three.",
      step: "Commit to one measurable move and give it ninety days.",
    },
    mixed: {
      headline: "The business can grow, but only on the part you can measure.",
      takeaway:
        "Half of what is here supports expansion and half warns about what it costs. Grow the piece that already earns and leave the rest until you have the numbers for it.",
      step: "Write down the number that would tell you it is working, before you spend.",
    },
    challenging: {
      headline: "Do not put new money into the business until the current leak is fixed.",
      takeaway:
        "The pressure here is on what already exists, not on what you could add to it. Close the loss you can already name; expansion on top of it only makes the loss bigger.",
      step: "Find and close the one cost you already know is wrong.",
    },
  },
  career: {
    stake: "your work",
    watch: "Watch for a manager who promises a role without a date or a number attached.",
    supportive: {
      headline: "The ask for the change you want at work is worth making.",
      takeaway:
        "The conditions favour a move that is already half in motion, so the ask is more likely to land now than later. Go in with the specific thing you want rather than the general dissatisfaction.",
      step: "Make the ask in writing, with the role, the money and the date.",
    },
    mixed: {
      headline: "A job change is possible, but it is neither urgent nor free.",
      takeaway:
        "Nothing here says stay and nothing says go, which means the decision is yours rather than the moment's. Test the market before you move anything real.",
      step: "Have one exploratory conversation before you decide anything.",
    },
    challenging: {
      headline: "Do not resign, or accept a new role, on this reading alone.",
      takeaway:
        "The friction is in the place you would be leaving, not in the offer, and that is the worst reason to move. Fix what is actually wrong where you are, or wait for an offer that is clearly better on paper.",
      step: "Write down what would have to be true for a move to be clearly better.",
    },
  },
  study: {
    stake: "the exam",
    watch: "Watch for preparation that feels busy but never produces a marked paper.",
    supportive: {
      headline: "The conditions favour sitting the exam, or submitting the work.",
      takeaway:
        "Concentration holds in this stretch, so the work you put in during it is the work that counts. Protect the hours and stop re-planning the schedule.",
      step: "Fix the daily hours and keep them for the next six weeks.",
    },
    mixed: {
      headline: "You can clear this, but the preparation is uneven.",
      takeaway:
        "The weak part is one specific section rather than the whole subject. Work the part you keep skipping, and the rest will hold.",
      step: "Take one timed paper and mark exactly where you lose the marks.",
    },
    challenging: {
      headline: "The result is at risk unless the gaps are closed.",
      takeaway:
        "What you have prepared is not yet enough for the result you want, and there is still time to change that. Cut the material down to what is actually examined.",
      step: "Drop the extra reading and drill the exam's own pattern.",
    },
  },
  relationships: {
    stake: "this relationship",
    watch: "Watch for someone who is available in words but not in plans.",
    supportive: {
      headline: "The pattern you keep repeating can be changed.",
      takeaway:
        "The conditions favour saying the thing you usually hold back, and the other person is more likely to hear it when you do. Say it once, plainly, and let the answer be the answer.",
      step: "Say the one true thing you have been editing out.",
    },
    mixed: {
      headline: "The pattern can change, but only if you stop repeating your half of it.",
      takeaway:
        "The same situation is being offered again with a different face, and the familiar move will produce the familiar result. Do the one thing you have never done in this situation.",
      step: "Break one habit in the pattern, even a small one, this week.",
    },
    challenging: {
      headline: "Do not start something new until the last one is properly finished.",
      takeaway:
        "Something unfinished is being carried into whatever comes next, and it will shape it. Close it, or name it out loud, before you begin again.",
      step: "Finish, or formally end, the thing you have been leaving open.",
    },
  },
  health: {
    stake: "your health",
    caution: "A chart reading, not medical advice.",
    watch: "Watch for tiredness you keep calling normal.",
    supportive: {
      headline: "The routine you keep postponing is the thing to start.",
      takeaway:
        "The body responds to steady habits in this period more than to one sudden push. Pick the smallest change you can keep for a month, and keep only that.",
      step: "Book the check you have been putting off, and start one habit.",
    },
    mixed: {
      headline: "The strain sits in the everyday pattern, and the pattern is worth naming.",
      takeaway:
        "The pressure is in how the days are built rather than in one event. Fix sleep or food first, and get anything that keeps recurring looked at rather than managed.",
      step: "Fix one daily habit for two weeks, and book the check for anything that keeps recurring.",
    },
    challenging: {
      headline: "This stretch asks you to get the symptoms looked at, not managed.",
      takeaway:
        "The pressure is on something you have been working around instead of treating. Get it checked properly; this reading is not a diagnosis and cannot stand in for one.",
      step: "See a doctor about the symptom you have been explaining away.",
    },
  },
  money: {
    stake: "your money",
    caution: "A chart reading, not financial advice.",
    watch: "Watch for an offer that needs an answer today.",
    supportive: {
      headline: "The chart reads the money question as a yes, with the timing named below.",
      takeaway:
        "The period favours a decision over more waiting, and one you have been circling can be put in writing. What you do with it is yours to decide, and the amount is worth settling before anything moves.",
      step: "Write down the amount, the date and what would have to be true before you commit.",
    },
    mixed: {
      headline: "Money improves only where you have already fixed the leak.",
      takeaway:
        "Income and outflow are both moving, so what you keep is what you manage rather than what arrives. Track one month properly before you commit to anything new.",
      step: "Write down every outgoing for thirty days.",
    },
    challenging: {
      headline: "Do not take on new debt, or a new commitment, in this stretch.",
      takeaway:
        "The pressure is on what is already owed or already promised, and adding to it now would tighten everything else. Reduce the fixed outgoing before you consider anything new.",
      step: "Cut one recurring payment you do not use.",
    },
  },
  family: {
    stake: "things at home",
    watch: "Watch for a relative who agrees in the room and reopens it later.",
    supportive: {
      headline: "The thing that keeps coming up at home can be settled.",
      takeaway:
        "Home is more open to a straight conversation than usual, so the subject you keep postponing can be settled. Say what you need once, without the history attached to it.",
      step: "Raise the subject once, calmly, and agree what actually changes.",
    },
    mixed: {
      headline: "Things at home can settle, but someone has to give ground first.",
      takeaway:
        "Both sides are holding a position that is partly right. Move first on the small thing, and the larger one gets easier.",
      step: "Give ground on one small point to open the rest.",
    },
    challenging: {
      headline: "Do not force the family decision in this stretch; the ground is not ready.",
      takeaway:
        "Pushing now would harden positions rather than settle them, and the same conversation would have to be had again later. Keep the practical arrangements clear in the meantime.",
      step: "Keep the arrangements clear and postpone the argument, not the decision.",
    },
  },
};

/* The pill is a badge, not a sentence: one or two words, so the note beside it always
   fits on the same row. The full phrasing belongs to the headline under it. */
const PILL: Record<Lean, { pill: string }> = {
  supportive: { pill: "YES" },
  mixed: { pill: "CAUTION" },
  challenging: { pill: "NOT YET" },
};

/**
 * The words beside the badge say how much weight to give the reading, which is the one thing
 * the badge itself cannot say. They never restate the badge, and under a HOLD they never say
 * the conditions favour the matter: his 01:42 brief, after "the conditions are with you, but
 * not in the near term" sat beside a HOLD badge.
 */
const WEIGHT: Record<Confidence, string> = {
  high: "a firm reading",
  moderate: "a fair reading",
  low: "a soft reading, one rule",
};

// --- Dates -------------------------------------------------------------------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "14 Feb 2027", from an ISO date or timestamp. */
export function plainDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "14 Feb – 2 Jun 2027", dropping the year from the first end when it matches. */
export function plainRange(from: string, to: string): string {
  const a = new Date(from.length === 10 ? `${from}T00:00:00Z` : from);
  const b = new Date(to.length === 10 ? `${to}T00:00:00Z` : to);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const left = `${a.getUTCDate()} ${MONTHS[a.getUTCMonth()]}${sameYear ? "" : ` ${a.getUTCFullYear()}`}`;
  return `${left} – ${plainDate(to)}`;
}

const DAY_MS = 86400000;

/**
 * The answer to "when", in plain words, from the window a method computed. It is the
 * headline on a chart-based method: two methods reading the same question then lead with
 * their own dates instead of the same sentence, and the reader can see at a glance that
 * they are answering from different calculations.
 */


/** The subject of a question, for a headline that has to name what it is dating. */
export function stakeOf(topicId: TopicId): string {
  return TOPIC_COPY[topicId].stake;
}

/** A window centred on an exact date, widened by `days` either side. */
export function windowAround(when: Date, days: number, label: string): VerdictWindow {
  return {
    from: new Date(when.getTime() - days * DAY_MS).toISOString().slice(0, 10),
    to: new Date(when.getTime() + days * DAY_MS).toISOString().slice(0, 10),
    label,
  };
}

/** A window between two moments, clamped to the present so it never opens in the past. */
export function windowBetween(from: Date, to: Date, now: Date, label: string): VerdictWindow {
  const start = from.getTime() < now.getTime() ? now : from;
  return {
    from: new Date(start).toISOString().slice(0, 10),
    to: new Date(to).toISOString().slice(0, 10),
    label,
  };
}

// --- Assembly ----------------------------------------------------------------

export interface VerdictInput {
  topicId: TopicId;
  lean: Lean;
  confidence?: Confidence;
  /** The window the method computed. Null when the method gives no date at all. */
  window?: VerdictWindow | null;
  /** What the method could not compute for this answer, in plain words. */
  honesty?: string | null;
  /** The one-line timing clue for a method that cannot give a date, in its own words. */
  timingClue?: string | null;
  /** A more specific "what to look for" than the topic default. */
  watch?: string | null;
  /** Who the chart describes, where the question has a partner in it. Replaces the
   *  generic "what to look for" line, because on that question the partner is the
   *  answer rather than a behaviour to watch for. */
  partner?: { text: string } | null;
  /** The computed factor behind the lean, named in the method's own terms. */
  basis?: string | null;
  /** Everything the method computed that names planets, signs, cards or periods. It is
  *  the reasoning behind the plain answer, and the screens show it only when the reader
  *  asks for it. */
  detail?: string[];
  /** The answer itself, when the method can state it from its own calculation rather
   *  than falling back to the topic's line. */
  headline?: string | null;
  /** The method's own argument for its lean. A chart method argues from the factor it
   *  computed, so two methods on the same question never print the same paragraph. */
  takeaway?: string | null;
  /** A more specific next step than the topic default. */
  step?: string | null;
  /**
   * A method's own words for the decision, where the tradition gives one that is
   * not yes or no. The I Ching answers with a course of action, so it says so.
   */
  decision?: { pill: string; qualifier?: string };
}

/** A window label is written mid-sentence, so it starts lowercase; this is for where it follows a full stop. */
function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const NO_DATE = "This method reads the pattern, not the calendar, so it gives no date. Do not treat the answer as a deadline.";

/** The questions that ask who, as well as when: the partner ones. */
const PARTNER_QUESTION_TOPICS: TopicId[] = ["marriage", "relationships"];

/** Topics where the surface may not shout an instruction to act: care and money. */
const CAREFUL_TOPICS: TopicId[] = ["health", "money"];

/**
 * The questions that are not decisions.
 *
 * "Where should I be careful with my health?" and "Why do my relationships repeat?" have no
 * yes and no. Putting YES, CAUTION or NOT YET on them was the app answering a question nobody
 * asked, and it dragged the WHEN block along with it: a dated window belongs to a decision,
 * and under a diagnostic question it read as nonsense. These topics get a neutral focus pill,
 * named from the factor the method actually computed, and their timing is a secondary line
 * rather than the answer.
 *
 * This is a property of the question, not of the method, so a Vedic reading and a Western
 * reading of the same question always agree about whether there is a yes or no to give.
 */
export const OPEN_TOPICS: TopicId[] = ["health", "relationships"];

/** The pill an open question carries instead of a verdict. */
const FOCUS_PILL = "FOCUS";

/** The body each sign rules, for a health question that should name a system to watch rather
 *  than offer a verdict. Classical sign-to-body rulership, nothing invented. */
const BODY_BY_SIGN: Record<string, string> = {
  Aries: "head and scalp",
  Taurus: "throat and neck",
  Gemini: "lungs and shoulders",
  Cancer: "chest and stomach",
  Leo: "heart and upper back",
  Virgo: "gut and digestion",
  Libra: "kidneys and lower back",
  Scorpio: "reproductive system",
  Sagittarius: "hips and thighs",
  Capricorn: "knees and bones",
  Aquarius: "circulation and ankles",
  Pisces: "feet and lymph",
};

/** The sign named inside a method's own basis line, if it names one. */
function signInBasis(basis: string | null | undefined): string | null {
  if (!basis) return null;
  for (const sign of Object.keys(BODY_BY_SIGN)) {
    if (new RegExp(`\\b${sign}\\b`).test(basis)) return sign;
  }
  return null;
}

/**
 * Build the verdict block from what a method actually computed.
 *
 * The window is the only source of dates in the block. When a method has none, the
 * first bullet says so instead of inventing a month, and the honesty line repeats it
 * so the answer is never mistaken for a forecast with a deadline.
 */
export function composeVerdict(input: VerdictInput): ReadingVerdict {
  const copy = TOPIC_COPY[input.topicId];
  const lean = copy[input.lean];
  const pill = PILL[input.lean];
  const window = input.window ?? null;
  // A window that has not opened yet changes what the card may say. A range printed
  // under a "lean yes" reads as "go now", so a window more than a year out is written
  // as "not before" that date, and one more than three years out also says so in the
  // takeaway, rather than leaving the near term looking open when it is not.
  const startsIn = window ? new Date(`${window.from}T00:00:00Z`).getTime() - Date.now() : 0;
  const opensLater = Boolean(window) && startsIn > 365 * DAY_MS;
  const farOff = Boolean(window) && startsIn > 3 * 365 * DAY_MS;
  // A lean yes whose only opening is years away is a wait, and the pill has to say so
  // rather than leave the reader to find the date two lines down. The pill carries the
  // wait; the timing bullet carries the date, so the two never repeat each other.
  const delayed = input.lean === "supportive" && opensLater;
  const open = OPEN_TOPICS.includes(input.topicId);
  const rawPill = open ? FOCUS_PILL : (input.decision?.pill ?? (delayed ? "HOLD" : pill.pill));
  // A method's own words are held to the same rule as the topics': on a health or money
  // question no badge tells anyone to move money or treat anything today. The note under
  // the badge is left exactly as the method wrote it.
  const pillText = CAREFUL_TOPICS.includes(input.topicId) && rawPill === "ACT NOW" ? "ACT WITH CARE" : rawPill;
  // An open question's pill names what the chart is actually pointing at, in the method's own
  // words, instead of a weight of evidence for a decision that does not exist.
  const qualifier = open
    ? (input.basis?.trim() || "what the chart is pointing at")
    : delayed
      ? "not before the date below"
      : (input.decision?.qualifier ?? WEIGHT[input.confidence ?? "moderate"]);
  // When a method cannot date the matter, the timing bullet carries that method's own
  // account of why, not a sentence shared by every method in the app. A reader moving
  // between methods should learn something different each time, and a Chaldean name
  // reading and a tarot draw do not fail to give a date for the same reason.
  const timing = !window
    ? (input.honesty ?? NO_DATE)
    : farOff
      ? `Not before ${plainDate(window.from)}: ${window.label} That stretch runs to ${plainDate(window.to)}, and nothing inside the next three years favours it.`
      : opensLater
        ? `Not before ${plainDate(window.from)}; that stretch runs to ${plainDate(window.to)}. ${cap(window.label)} Put the decision inside it.`
        : `${plainRange(window.from, window.to)}: ${window.label} Put the decision inside that stretch.`;
  // His 07:06 brief: the question asked gets answered on the face. When is the computed window
  // said in one line, or the clue this method can give instead of a date. Whom is the person,
  // and where a method cannot describe one it says so rather than leaving the question open.
  const firstSentence = (text: string): string => {
    const cut = text.split(/(?<=\.)\s/)[0] ?? text;
    return cut.trim();
  };
  // The face carries the method's own words. The question's copy is the fallback for a
  // method that has nothing computed to say, not the default: two methods that print the
  // same headline are telling the reader the choice of method does not matter.
  let faceHeadline = input.headline?.trim() ? input.headline.trim() : lean.headline;
  // A health question leads with the system to watch, named from the sign the method itself
  // computed, and keeps the habit in the takeaway. A verdict would be answering a question
  // that was never a yes or no.
  if (input.topicId === "health") {
    const sign = signInBasis(input.basis);
    const body = sign ? BODY_BY_SIGN[sign] : null;
    if (body) faceHeadline = `${cap(body)}: the area this stretch asks you to watch.`;
  }
  // When never repeats the headline: a method whose headline already prints the window gets the
  // condition instead, and a method with no window gives its own one-line timing clue.
  // The headline carries meaning and never a date, so the timing row is the one place the
  // window appears, and it says both the stretch and what makes it that stretch.
  const when = window
    ? `Likely ${plainRange(window.from, window.to)} - ${window.label.replace(/\.$/, "")}.`
    : (input.timingClue?.trim() || firstSentence(input.honesty ?? NO_DATE));
  // Whom: the person, in traits and where they meet. A method that cannot describe one says so
  // in one line rather than leaving that half of the question open.
  const whom = PARTNER_QUESTION_TOPICS.includes(input.topicId)
    ? input.partner?.text?.trim() || "This method names no one: it answers what to do about this, not who with."
    : null;
  // A method's takeaway is written for a decision and says so ("make the decision inside that
  // stretch"). On an open question that sentence is the same bug as a verdict pill, so the
  // topic's own habit-and-pattern line is used instead when the method's words assume a choice.
  const methodTakeaway = input.takeaway?.trim() ?? "";
  const baseTakeaway = open && /\bdecision\b/i.test(methodTakeaway)
    ? lean.takeaway
    : (methodTakeaway || lean.takeaway);
  const takeaway = farOff
    ? `${baseTakeaway} Nothing in the next three years supports this matter, so treat the near term as neutral rather than open.`
    : baseTakeaway;

  // An open question is not a decision, so its bullets are not decision bullets either: no
  // dated window as the first thing to do, and no "settle it before the date" step. The
  // timing is still there, in its own row, as the secondary line it should be.
  const healthBody = input.topicId === "health" ? BODY_BY_SIGN[signInBasis(input.basis) ?? ""] ?? null : null;
  const watchText = healthBody
    ? `Watch the ${healthBody}: what makes it worse, and the first morning it is easier.`
    : (input.watch ?? copy.watch);
  const actions: VerdictAction[] = open
    ? [
        { kind: "watch" as const, label: "What to look for", text: watchText },
        { kind: "step", label: "Next step", text: lean.step },
      ]
    : [
        { kind: "window", label: "Timing", text: timing },
        // What to look for stays on every reading, partner questions included: the person is
        // answered in the Whom row above, and dropping the watch line would leave the face with
        // no sign to act on.
        { kind: "watch" as const, label: "What to look for", text: watchText },
        { kind: "step", label: "Next step", text: input.step ?? lean.step },
      ];

  // What the method computed in its own vocabulary stays behind Explore why. The headline
  // and the paragraph have moved onto the face, so the panel keeps the factor behind the
  // lean rather than printing the same two sentences twice.
  const detail = [input.basis].filter((line): line is string => Boolean(line));
  return {
    lean: input.lean,
    pill: pillText,
    when,
    whom,
    caution: copy.caution ?? null,
    qualifier: input.decision?.qualifier ?? qualifier,
    headline: faceHeadline,
    takeaway,
    actions,
    window,
    confidence: input.confidence ?? "moderate",
    honesty: input.honesty ?? (window ? null : NO_DATE),
    basis: input.basis ?? null,
    detail,
  };
}

/**
 * What a badge means, which is not the same as how the method leans: a method can lean
 * yes and still say HOLD because its opening is years out. Colour follows the word the
 * reader sees, so a HOLD is never painted like a YES.
 */
export function pillBand(pill: string): "yes" | "hold" | "no" {
  const word = pill.trim().toUpperCase();
  if (word === "YES" || word === "GO" || word === "ACT NOW") return "yes";
  if (word === "HOLD" || word === "CAUTION" || word === "ACT WITH CARE" || word === "FOCUS") return "hold";
  return "no";
}

/**
 * What a method's own badge says, in the four words a reader sees on it.
 *
 * This is deliberately not the lean. A lean is the summary's word for how a method tilts; the
 * badge is the method's own answer, and a HOLD is not a yes however supportive the lean behind
 * it was. Anything that counts methods counts these, so a tally can never say yes where the
 * badge says HOLD.
 */
export function verdictKind(pill: string): "yes" | "hold" | "mixed" | "no" {
  const word = pill.trim().toUpperCase();
  if (word === "YES" || word === "GO" || word === "ACT NOW") return "yes";
  if (word === "HOLD" || word === "CAUTION" || word === "ACT WITH CARE" || word === "WAIT" || word === "NOT YET") return "hold";
  if (word === "MIXED" || word === "SPLIT") return "mixed";
  return "no";
}

/** The plain-language copy for a topic and lean, for callers that need a piece of it. */
export function topicCopy(topicId: TopicId, lean: Lean): LeanCopy & { watch: string } {
  const copy = TOPIC_COPY[topicId];
  return { ...copy[lean], watch: copy.watch };
}

/** Every topic must have copy for every lean, so a missing entry fails loudly in a test. */
export function topicCopyComplete(): Array<{ topicId: string; missing: string[] }> {
  return Object.entries(TOPIC_COPY).map(([topicId, copy]) => {
    const missing: string[] = [];
    for (const lean of ["supportive", "mixed", "challenging"] as const) {
      const entry = copy[lean];
      if (!entry) missing.push(lean);
      else for (const key of ["headline", "takeaway", "step"] as const) if (!entry[key]) missing.push(`${lean}.${key}`);
    }
    if (!copy.watch) missing.push("watch");
    return { topicId, missing };
  });
}

// --- Leans from computed facts ----------------------------------------------

/** Turn a rule's score into a lean. Positive supports the matter, negative strains it. */
export function leanFromScore(score: number): Lean {
  if (score >= 2) return "supportive";
  if (score <= -2) return "challenging";
  return "mixed";
}

/**
 * The classical house rule, as a score: a lord in a good house adds, in 6, 8 or 12
 * takes away, and a debilitated lord takes away regardless of where it sits.
 */
export function houseScore(house: number | null, dignity: "exalted" | "own" | "debilitated" | "neutral"): number {
  if (dignity === "debilitated") return -2;
  if (house === null) return 0;
  const strong = [1, 2, 4, 5, 7, 9, 10, 11];
  const weak = [6, 8, 12];
  const base = strong.includes(house) ? 2 : weak.includes(house) ? -2 : 0;
  return base + (dignity === "exalted" || dignity === "own" ? 1 : 0);
}
