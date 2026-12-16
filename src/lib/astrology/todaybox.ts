import type { DaySnapshot } from "./daily";

/**
 * The four lines the landing page gives for today: what to wear, what colour,
 * what to avoid, what to do.
 *
 * Two of them come straight out of the day the app already computed: the Moon's
 * nakshatra decides the gana, and the gana decides what a day is suited to and
 * what it is not. The other two are tradition and are labelled as tradition: the
 * weekday has a ruler, and the classical correspondences give that ruler a
 * colour and a metal. Nothing here is computed from the person's chart, and
 * nothing is invented when a day has no transit to speak of.
 */
export interface TodayLine {
  key: "wear" | "colour" | "avoid" | "do";
  label: string;
  line: string;
  detail: string;
  tradition: boolean;
}

const RULER: Record<string, { colour: string; wear: string; note: string }> = {
  Sun: { colour: "deep red and gold", wear: "copper, or a ruby-red tone", note: "Sunday belongs to the Sun" },
  Moon: { colour: "white and pearl", wear: "silver, or a pale cloth", note: "Monday belongs to the Moon" },
  Mars: { colour: "red and coral", wear: "copper, or a coral-red tone", note: "Tuesday belongs to Mars" },
  Mercury: { colour: "green", wear: "a green cloth or a green stone", note: "Wednesday belongs to Mercury" },
  Jupiter: { colour: "yellow and turmeric", wear: "gold, or a yellow cloth", note: "Thursday belongs to Jupiter" },
  Venus: { colour: "cream, white and rose", wear: "silver, or a rose tone", note: "Friday belongs to Venus" },
  Saturn: { colour: "deep blue and black", wear: "iron, or a dark blue cloth", note: "Saturday belongs to Saturn" },
};

const GANA_NOTE: Record<string, string> = {
  deva: "the Moon is in a deva nakshatra, which the texts read as a day for learning and for people",
  manushya: "the Moon is in a manushya nakshatra, which the texts read as a day for practical work",
  rakshasa: "the Moon is in a rakshasa nakshatra, which the texts read as a sharp day, good for hard things",
};

const TRADITION = "Tradition, not a computed result: the weekday has a ruler and these are the classical correspondences given to it. Your chart has no part in it.";

export function todayBox(today: DaySnapshot): TodayLine[] {
  const ruler = RULER[today.weekdayLord] ?? RULER.Sun;
  const hits = today.planets.filter((p) => p.aspect);
  const tightest = hits[0] ?? null;
  const quiet = !tightest;

  const doLine = today.goodFor[0] ?? "nothing in particular";
  const avoidLine = today.holdOff[0] ?? "nothing in particular";

  const doDetail = [
    today.goodFor.slice(1).length ? `Also good: ${today.goodFor.slice(1).join(", ")}.` : "",
    `It comes from ${GANA_NOTE[today.gana] ?? "the Moon's nakshatra"}.`,
    quiet
      ? "No planet makes an exact aspect to your chart today, so the day is quiet: this line is the Moon's nakshatra alone, not a transit."
      : `The tightest thing in the sky is ${tightest.planet}: ${tightest.aspect}.`,
  ]
    .filter(Boolean)
    .join(" ");

  const avoidDetail = [
    today.holdOff.slice(1).length ? `Also hold off on: ${today.holdOff.slice(1).join(", ")}.` : "",
    `Same source: ${GANA_NOTE[today.gana] ?? "the Moon's nakshatra"}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return [
    {
      key: "wear",
      label: "Wear",
      line: ruler.wear.charAt(0).toUpperCase() + ruler.wear.slice(1),
      detail: `${ruler.note}. ${TRADITION}`,
      tradition: true,
    },
    {
      key: "colour",
      label: "Colour",
      line: ruler.colour.charAt(0).toUpperCase() + ruler.colour.slice(1),
      detail: `${ruler.note}. ${TRADITION}`,
      tradition: true,
    },
    { key: "avoid", label: "Avoid", line: avoidLine, detail: avoidDetail, tradition: false },
    { key: "do", label: "Do", line: doLine, detail: doDetail, tradition: false },
  ];
}
