export interface Term {
  id: string;
  /** The name, capitalised: what the explanation opens under, and what the link says
   *  when it starts a sentence. */
  term: string;
  /** The form the word takes in the middle of a sentence, where it is an ordinary word
   *  rather than a name: "each one upright or reversed", not "each one Upright or
   *  Reversed". Absent means the term is a name and keeps its capital everywhere. */
  prose?: string;
  /** One line, the version that fits inside a sentence. */
  short: string;
  /** The full explanation that opens in place. */
  long: string;
  /** How this app gets the value, when it is a computed thing. */
  here?: string;
}

/**
 * Every technical word the readings use. The reading text marks these with
 * [[id]] and the reader can open the explanation in place, so no sentence sits
 * there unexplained.
 */
export const GLOSSARY: Record<string, Term> = {
  house: {
    id: "house",
    term: "House",
    prose: "house",
    short: "one of twelve areas of life, counted from your ascendant",
    long:
      "A house is one of twelve slices of the sky as it looked from your birthplace at your birth. Each slice carries a department of life: the second money you earn, the fourth home, the seventh marriage, the tenth career. Houses are not signs. The sign is the flavour, the house is the department.",
    here:
      "Houses are cast from the ascendant degree: whole-sign houses in Vedic, equal houses in the Western chart. Without a birth time there are no houses, so no reading of this kind is produced.",
  },
  cusp: {
    id: "cusp",
    term: "Cusp",
    prose: "cusp",
    short: "the exact degree where a house begins",
    long:
      "The cusp is the starting degree of a house. A house cusp sitting at 12° of a sign means the house begins there, and a planet at 15° of the same sign is inside it. Two degrees either side of a cusp is the shakiest part of any house reading, which is why birth-time accuracy matters.",
    here: "Computed from the ascendant degree plus 30° per house.",
  },
  ruler: {
    id: "ruler",
    term: "Ruler",
    prose: "ruler",
    short: "the planet that governs a sign, and so the house in it",
    long:
      "Every sign has a planet that rules it: Mars rules Aries, Venus rules Taurus and Libra, Mercury rules Gemini and Virgo, the Moon rules Cancer, the Sun rules Leo, Jupiter rules Sagittarius and Pisces, Saturn rules Capricorn and Aquarius. If a house begins in a sign, that sign's ruler is the house's ruler, and its condition describes how the house's business actually gets done.",
    here: "The ruler of the sign on the house cusp, then located in the chart by sign and house.",
  },
  ascendant: {
    id: "ascendant",
    term: "Ascendant",
    prose: "ascendant",
    short: "the sign rising on the eastern horizon at your birth",
    long:
      "The ascendant, or rising sign, is the degree of the zodiac coming over the eastern horizon at the moment you were born. It sets the whole frame of the chart: it is the first house, and every other house is counted from it. It changes roughly every two hours, which is why a birth time is the one detail that cannot be approximated.",
    here: "Computed from the birth moment and the birthplace coordinates.",
  },
  lagna: {
    id: "lagna",
    term: "Lagna",
    short: "the Vedic name for the ascendant",
    long:
      "Lagna is the Sanskrit word for the rising sign, and it is the anchor of a Vedic chart the way the ascendant is in a Western one. In Vedic practice the lagna is read in the sidereal zodiac, so it usually sits one sign earlier than the Western ascendant.",
    here: "The sidereal ascendant, calculated with the Lahiri ayanamsa.",
  },
  "sun-sign": {
    id: "sun-sign",
    term: "Sun sign",
    short: "the sign the Sun was in on your birth date",
    long:
      "The Sun sign is the one sign almost everyone knows: where the Sun sat on the day you were born. It describes your basic drive and what you are trying to become. It is the only placement a birth date alone can give you exactly.",
    here: "Computed from the Sun's ecliptic longitude at your birth moment.",
  },
  "moon-sign": {
    id: "moon-sign",
    term: "Moon sign",
    short: "the sign the Moon was in, which moves about a sign every two and a half days",
    long:
      "The Moon sign describes your instincts, your moods and what makes you feel safe. It moves fast, roughly half a degree an hour, so a birth time changes its degree and can change its sign if you were born near a boundary.",
    here: "Computed from the Moon's ecliptic longitude at your birth moment.",
  },
  tropical: {
    id: "tropical",
    term: "Tropical zodiac",
    prose: "tropical zodiac",
    short: "the zodiac measured from the equinox, used by Western astrology",
    long:
      "The tropical zodiac starts at the spring equinox and is tied to the seasons rather than to the stars behind the Sun. It is the system Western astrology uses, so a tropical Aries is a calendar position, not the constellation.",
    here: "The Western chart in this app is tropical.",
  },
  sidereal: {
    id: "sidereal",
    term: "Sidereal zodiac",
    prose: "sidereal zodiac",
    short: "the zodiac measured against the fixed stars, used in Vedic astrology",
    long:
      "The sidereal zodiac is fixed to the stars, so it does not drift with the seasons. Because the Earth's axis wobbles, the two zodiacs have separated by about 24 degrees, which is roughly one sign. That is why the same birth moment can be Sagittarius in the tropical zodiac and Scorpio in the sidereal one.",
    here: "The Vedic chart in this app is sidereal, using the Lahiri ayanamsa.",
  },
  ayanamsa: {
    id: "ayanamsa",
    term: "Ayanamsa",
    short: "the gap between the tropical and sidereal zodiacs",
    long:
      "The ayanamsa is the measured difference between the two zodiacs, about 23 to 24 degrees at present. Indian tradition uses several values; this app uses Lahiri, the one most Indian official calendars follow.",
    here: "Lahiri ayanamsa, computed for the birth date and subtracted from the tropical longitudes.",
  },
  nakshatra: {
    id: "nakshatra",
    term: "Nakshatra",
    short: "one of 27 lunar mansions, each 13°20' of the zodiac",
    long:
      "Vedic astrology divides the zodiac into 27 nakshatras of 13°20' each, and the one your Moon occupies is read as the emotional grain of the chart. Each nakshatra has a ruling planet and four quarters, called padas. Two people with the same Moon sign can behave quite differently if their Moons sit in different nakshatras.",
    here: "From the sidereal Moon longitude, divided into 27 equal parts.",
  },
  pada: {
    id: "pada",
    term: "Pada",
    short: "a quarter of a nakshatra, about 3°20'",
    long:
      "Each nakshatra splits into four padas, and the pada narrows the reading further, to a navamsa sign. It is the finest level of Moon placement and the first thing that becomes uncertain when a birth time is approximate.",
    here: "Computed from the Moon's position inside its nakshatra.",
  },
  dasha: {
    id: "dasha",
    term: "Dasha",
    short: "a planetary period in the Vimshottari cycle",
    long:
      "The dasha system divides a life into planetary periods. Which planet's period you are in is decided by where your Moon sat at birth, and the running period is treated as the theme the years are organised around. It is how Vedic astrology answers when rather than what.",
    here: "Vimshottari dasha, calculated from the Moon's nakshatra and your birth moment.",
  },
  mahadasha: {
    id: "mahadasha",
    term: "Mahadasha",
    short: "the major planetary period, from 6 to 20 years long",
    long:
      "The mahadasha is the main period. Its length depends on the planet: Venus 20 years, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17, Ketu 7. The whole cycle adds up to 120 years.",
    here: "The period containing today, with its start and end dates.",
  },
  antardasha: {
    id: "antardasha",
    term: "Antardasha",
    short: "the sub-period inside a mahadasha",
    long:
      "Each mahadasha is divided into sub-periods, one per planet, in the same fixed order. The sub-period lord is the planet actually steering day-to-day events; the mahadasha sets the decade, the antardasha sets the stretch of months.",
    here: "Sub-periods are proportional slices of the running mahadasha.",
  },
  vimshottari: {
    id: "vimshottari",
    term: "Vimshottari",
    short: "the 120-year dasha cycle most Indian charts use",
    long:
      "Vimshottari is the standard dasha system: nine planetary periods adding to 120 years, starting from the lord of the nakshatra your Moon occupies. Because the cycle is long, most people experience three to five mahadashas in a life.",
    here: "Used for every Vedic timing statement in this app.",
  },
  retrograde: {
    id: "retrograde",
    term: "Retrograde",
    prose: "retrograde",
    short: "appearing to move backwards from Earth's view",
    long:
      "A planet is retrograde when, seen from Earth, it seems to slow, stop and travel backwards through the zodiac. Nothing reverses in space; it is a line-of-sight effect. In reading, a retrograde planet is treated as working inwardly or with delay rather than directly.",
    here: "Detected by comparing the planet's position an hour before the birth moment.",
  },
  conjunction: {
    id: "conjunction",
    term: "Conjunction",
    prose: "conjunction",
    short: "two planets at the same degree",
    long:
      "A conjunction puts two planets in the same place, so their meanings merge. A Venus conjunction to Saturn reads as affection with restraint built into it, not as two separate traits.",
    here: "Within 8° between natal planets; within 3° for transits.",
  },
  sextile: {
    id: "sextile",
    term: "Sextile",
    prose: "sextile",
    short: "two planets 60° apart, an easy cooperation",
    long:
      "A sextile is a 60° angle, read as a workable, optional opportunity: the two planets cooperate if you use them. It tends to describe skill rather than fate.",
    here: "60° within 6° for natal planets, 2.5° for transits.",
  },
  square: {
    id: "square",
    term: "Square",
    prose: "square",
    short: "two planets 90° apart, friction that forces action",
    long:
      "A square is 90°, the angle of tension. It is uncomfortable but productive: the two planets cannot ignore each other, so something has to give. Most decisive action in a life comes out of squares.",
    here: "90° within 6° for natal planets, 3° for transits.",
  },
  trine: {
    id: "trine",
    term: "Trine",
    prose: "trine",
    short: "two planets 120° apart, easy flow",
    long:
      "A trine is 120°, read as natural talent or ease. The risk is taking it for granted, because nothing pushes you to use it.",
    here: "120° within 6° for natal planets, 3° for transits.",
  },
  opposition: {
    id: "opposition",
    term: "Opposition",
    prose: "opposition",
    short: "two planets 180° apart, a see-saw",
    long:
      "An opposition puts two planets face to face. It reads as a pull between two needs, often projected onto other people until you own both ends of it.",
    here: "180° within 6° for natal planets, 3° for transits.",
  },
  orb: {
    id: "orb",
    term: "Orb",
    prose: "orb",
    short: "how far an aspect is from exact",
    long:
      "An orb is the slack allowed around an exact angle. A 2° orb is tight and loud; a 6° orb is present but quieter. When two readings disagree about whether an aspect counts, the orb is usually why.",
    here: "Tightest aspect first; natal orbs are wider than transit orbs.",
  },
  transit: {
    id: "transit",
    term: "Transit",
    prose: "transit",
    short: "where a planet is now, against where it was at your birth",
    long:
      "A transit is a planet's current position compared with your birth chart. Transits describe weather rather than structure: the chart is the landscape, the transit is what is happening over it this month.",
    here: "Planetary positions computed for today, compared with your natal points.",
  },
  natal: {
    id: "natal",
    term: "Natal",
    prose: "natal",
    short: "from your birth moment, as opposed to now",
    long:
      "Natal simply means at birth. A natal placement never changes; a transit is the same planet moving now.",
    here: "Every fixed placement in a reading is natal.",
  },
  dignity: {
    id: "dignity",
    term: "Dignity",
    prose: "dignity",
    short: "whether a planet is comfortable in the sign it sits in",
    long:
      "Dignity describes how well a planet can do its job in a given sign. In its own sign it is at home; exalted it is at its strongest; debilitated it is at its weakest; in a friend's sign it works with help.",
    here: "Computed from a table of rulerships, exaltations and debilitations.",
  },
  exalted: {
    id: "exalted",
    term: "Exalted",
    prose: "exalted",
    short: "a planet at its strongest, in a sign that lifts it",
    long:
      "A planet is exalted in the one sign that suits it best, for example the Sun in Aries or Saturn in Libra. Exalted planets deliver their meaning generously and early.",
    here: "From the standard exaltation table.",
  },
  debilitated: {
    id: "debilitated",
    term: "Debilitated",
    prose: "debilitated",
    short: "a planet in the sign opposite its exaltation, at its weakest",
    long:
      "A debilitated planet struggles to express itself cleanly and often delivers its meaning late or through effort. It is not a curse, it is a place where the work is visible.",
    here: "The sign opposite the exaltation sign.",
  },
  "whole-sign": {
    id: "whole-sign",
    term: "Whole-sign houses",
    short: "each house is one whole sign, counted from the ascendant",
    long:
      "In the whole-sign system the ascendant's sign becomes the whole first house, and each following sign becomes the next house. It is the traditional Indian method and keeps house and sign aligned.",
    here: "Used for the Vedic chart.",
  },
  "equal-house": {
    id: "equal-house",
    term: "Equal houses",
    short: "twelve houses of exactly 30°, starting at the ascendant degree",
    long:
      "Equal houses divide the chart from the ascendant degree into twelve 30° slices, so a house can straddle two signs. It is the simplest house system and the one this app uses for the Western chart.",
    here: "Used for the Western chart.",
  },
  tarot: {
    id: "tarot",
    term: "Tarot",
    short: "a 78-card deck read in spreads",
    long:
      "Tarot is a deck of 78 cards: 22 major arcana and 56 minor arcana in four suits. A spread gives each position a question, and the card that lands there answers it. It reads situations and choices rather than computing anything from the sky.",
    here: "A three-card spread, drawn on the server with a cryptographic random source.",
  },
  "major-arcana": {
    id: "major-arcana",
    term: "Major arcana",
    short: "the 22 cards of large life themes",
    long:
      "The major arcana run from the Fool to the World and describe the big turns of a life rather than day-to-day events. A draw heavy in majors is read as a moment of consequence.",
    here: "Flagged in the draw when a major appears.",
  },
  "minor-arcana": {
    id: "minor-arcana",
    term: "Minor arcana",
    short: "the 56 cards of daily life, in four suits",
    long:
      "The minor arcana cover ordinary circumstances: work, money, feeling and thought. They are the texture of a week rather than a turning point.",
    here: "Flagged in the draw when only minors appear.",
  },
  suits: {
    id: "suits",
    term: "Suits",
    prose: "suits",
    short: "cups, wands, swords and pentacles",
    long:
      "Cups are feeling and relationship, wands are drive and action, swords are thought and conflict, pentacles are money, body and work. The suit that dominates a draw says which kind of answer you are being given.",
    here: "Counted from the cards actually drawn for this question.",
  },
  reversed: {
    id: "reversed",
    term: "Reversed",
    prose: "reversed",
    short: "a card drawn upside down",
    long:
      "A reversed card is read as the same theme turned inward, delayed or blocked. It is not the opposite of the upright card, it is the same thing with the flow interrupted.",
    here: "Each card is drawn upright or reversed with a 50% chance.",
  },
  upright: {
    id: "upright",
    term: "Upright",
    prose: "upright",
    short: "a card drawn the right way up",
    long: "An upright card is read in its direct sense: the theme is available and moving.",
    here: "Counted in the draw summary.",
  },
  spread: {
    id: "spread",
    term: "Spread",
    prose: "spread",
    short: "the layout that gives each card a question",
    long:
      "A spread assigns meaning to position. This app uses three positions: past, present and guidance, so the same card means something different depending on where it lands.",
    here: "Three cards, fixed positions, one draw per reading.",
  },
  "life-path": {
    id: "life-path",
    term: "Life path",
    short: "your birth date reduced to a single number",
    long:
      "The life path is every digit of your birth date added together and reduced to one digit, except 11, 22 and 33 which are kept as master numbers. It is read as the through-line of how you work.",
    here: "Digits of your birth date summed and reduced; the arithmetic is shown in the reading.",
  },
  "personal-year": {
    id: "personal-year",
    term: "Personal year",
    short: "the number for this year, from your birth day and month",
    long:
      "The personal year runs in a nine-year cycle. It sets the weather of a single year: a 1 year for starting, a 7 year for study, a 9 year for finishing.",
    here: "Your birth day and month reduced and added to the current year, then reduced.",
  },
  "personal-month": {
    id: "personal-month",
    term: "Personal month",
    short: "the number for a single month",
    long:
      "The personal month is the personal year plus the calendar month, reduced. It is how numerology gets specific about timing inside a year.",
    here: "Computed for each month from now.",
  },
  "master-number": {
    id: "master-number",
    term: "Master number",
    short: "11, 22 or 33, kept unreduced",
    long:
      "Most numbers reduce to a single digit, but 11, 22 and 33 are kept as they are and read as a larger version of 2, 4 and 6.",
    here: "Never reduced further when they appear.",
  },
  "birthday-number": {
    id: "birthday-number",
    term: "Birthday number",
    short: "the day of the month you were born, reduced",
    long:
      "The birthday number is the day you were born, reduced to one digit. It is read as a talent you arrived with, narrower than the life path.",
    here: "From the day in your birth date.",
  },
  "sub-lord": {
    id: "sub-lord",
    term: "Sub lord",
    short: "the planet owning the slice of a nakshatra a planet sits in",
    long:
      "KP divides each nakshatra into nine unequal slices, one per planet, proportional to that planet's Vimshottari years. The planet that owns the slice is the sub lord. A planet's star lord says what it works for; its sub lord says whether it will deliver.",
    here: "Computed from the sidereal longitude, starting the slices from the nakshatra's own lord.",
  },
  prashna: {
    id: "prashna",
    term: "Prashna",
    short: "a chart cast for the moment a question is asked",
    long:
      "Prashna is horary astrology: the chart is cast for the minute of the question rather than for a birth. It answers the question in front of it and nothing else, which is both its use and its limit.",
    here: "Cast for now, at the place on your profile.",
  },
  karakamsa: {
    id: "karakamsa",
    term: "Karakamsa",
    short: "the navamsa sign of the Atmakaraka",
    long:
      "In Jaimini the Atmakaraka is the planet with the highest degree in its sign. The navamsa sign it falls in is the karakamsa, read as the inner chart the person is actually working through.",
    here: "Computed from the Atmakaraka's longitude.",
  },
  atmakaraka: {
    id: "atmakaraka",
    term: "Atmakaraka",
    short: "the planet with the highest degree in its sign",
    long:
      "The Atmakaraka is the first of the Jaimini chara karakas. It is read as the planet the life is organised around, and every other karaka is ranked below it.",
    here: "The seven classical planets sorted by degrees within their sign.",
  },
  "celtic-cross": {
    id: "celtic-cross",
    term: "Celtic cross",
    short: "the classic ten-card tarot spread",
    long: "The Celtic cross lays ten cards in fixed positions: a cross of six (the matter, what crosses it, its roots, the recent past, the aim, the near future) and a staff of four (you, your surroundings, hopes and fears, the outcome). Each position asks its own question.",
    here: "Ten distinct cards from the 78-card deck, drawn with a cryptographic random source.",
  },
  "element-timing": {
    id: "element-timing",
    term: "Suit timing",
    short: "the traditional time scale each suit carries",
    long:
      "Tarot tradition gives each suit a pace: wands answer in days, swords in weeks, cups in months, pentacles in seasons. It is a convention, not a calculation, and it is the least reliable part of a tarot reading.",
    here: "Taken from the suit that appears most in your draw.",
  },
};

/** Terms referenced by a block of text, in the order they appear. */
export function termsIn(text: string): string[] {
  const found: string[] = [];
  const re = /\[\[([a-z0-9-]+)\]\]/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (!found.includes(match[1])) found.push(match[1]);
  }
  return found;
}

/** The word a [[id]] link shows. A link that starts a sentence, or stands as a heading,
 *  takes the name's own capital; a link in the middle of a sentence takes the prose form,
 *  which is lowercase for ordinary words and unchanged for names. */
export function glossaryLabel(id: string, atSentenceStart: boolean): string {
  const entry = GLOSSARY[id];
  if (!entry) return id;
  return atSentenceStart ? entry.term : entry.prose ?? entry.term;
}

/** True when the text before a link has ended a sentence, or there is nothing before it. */
export function startsSentence(before: string): boolean {
  const t = before.trimEnd();
  return t === "" || /[.!?:;]$/.test(t);
}
