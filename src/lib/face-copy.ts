/** Every fixed sentence that renders on the face of a card or a screen, in one
 *  place so a test can hold all of them to the plain-English rule at once.
 *
 *  A face may not name a planet, a sign, a house, a nakshatra, a koota, a dosha or
 *  a period. Anything computed is built at runtime from the values it prints; what
 *  lives here is the connective copy around it. Add a new face string here, not in
 *  the component, and the test will check it with the rest. */
export const FACE_COPY = {
  // Match
  matchEyebrow: "Compatibility",
  matchScoreLine: "The score adds up eight classical checks, and thirty-six is the maximum.",
  matchKootasHeading: "What the score is built from",
  matchSynastryTitle: "How the two charts meet",
  matchSynastryPlain:
    "The two charts make real contact, so the pull between you is not only on paper.",
  matchSynastryNone:
    "The two charts make no tight contact, so what holds this is what you both decide to do.",
  matchNoAspect: "Nothing between the two charts falls close enough to be counted.",

  // Kundli
  kundliGlanceHeading: "At a glance",
  kundliStrengthPill: "Strength",
  kundliWatchPill: "Watch",
  kundliClearPill: "Clear",
  kundliPhaseTitle: "The chapter you are in",
  kundliPhasePill: "Now",
  kundliPhaseUnknown: "The chapter cannot be read without a birth time.",
  kundliPhaseNoDasha: "No chapter sequence could be built from the chart as entered.",
  kundliPatternTitle: "One pattern to work with",
  kundliSlowStretchTitle: "A slow stretch",
  kundliSlowStretchPlain:
    "A long, slow stretch is running, and it is about carrying weight rather than about losing things.",
  kundliPatternFallback:
    "This one adds a cost to something you do often, and knowing which moment it shows up in is most of the work.",
  kundliClearTitle: "Nothing is flagged",
  kundliClearPlain:
    "None of the patterns the chart is checked for is active in your chart right now.",

  // Weekly
  weeklyBestTitle: "The steadiest day",
  weeklyBestPill: "Best",
  weeklyWatchTitle: "The day to watch",
  weeklyWatchPill: "Watch",
  weeklyNothingGood: "Nothing in these dates favours one thing over another.",
  weeklyNothingToHold: "Nothing exact is working against you in these dates.",
  weeklyStripLabel: "The next seven days",

  // Monthly
  monthlyThemes: "The month's turning points",
  monthlyAreas: "Work, money and people",
  monthlyTurns: "The moon's two turns",
  monthlyNoTurnTitle: "No moon turn lands this month",
  monthlyNoTurnPlain:
    "The month runs between one new moon and the next without a full moon inside it.",
  monthlyNothingCrosses: "Nothing crosses this one",
  monthlyNothingCrossesPlain:
    "No planet stands in the places that carry it this month, so it runs on what you set in motion yourself.",

  // Yearly
  yearlyBestTitle: "The best window",
  yearlyBestHeadline: "The best stretch of the year",
  yearlyNoBest:
    "No stretch of this year stands out above the rest, so the year runs on what you set in motion.",

  // Shared
  whyOpen: "Explore why \u2192",
  whyClose: "Hide the reasoning",
  ephemerisFooter: "Every date here is worked out from the sky for this window.",
} as const;

/** The words that belong behind the control and never on a face. */
export const JARGON =
  /\b(koota|kootas|ashtakoota|gun milan|nakshatra|nakshatras|dasha|mahadasha|dosha|doshas|rashi|lagna|hora|muhurta|nadi|gana|bhakoot|yoni|tara|vashya|varna|mangal|manglik|sade sati|pada|padas|navamsa|d9|graha|chandala|angarak|shrapit|kemadruma|grahan|retrograde|ephemeris|sidereal|tropical|ayanamsa|orb|orbs|house|houses|aspect|aspects|transit|transits|conjunct|sextile|square|trine|opposite)\b/i;

/** Planets and signs, which are the same rule as the jargon. */
export const CELESTIAL =
  /\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces|Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu)\b/;
