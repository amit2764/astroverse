"use client";

import React, { useEffect, useMemo, useState } from "react";
import { fetchInsight } from "@/lib/insight-cache";
import type { DaySnapshot, AheadDay, MoonSignDay } from "@/lib/astrology/daily";
import type { Panchang } from "@/lib/astrology/panchang";
import { todayBox, type TodayLine } from "@/lib/astrology/todaybox";
import type { Decision } from "@/lib/astrology/decisions";
import { AutoCarousel, QuestionCard } from "@/components/ShouldCarousel";
import { AskOwn } from "@/components/screens/ShouldI";
import { periodContent } from "@/components/screens/Horoscope";
import { MuhurtaCard } from "./Muhurta";
import { PlanetGlyph } from "@/components/PlanetGlyph";
import { cap } from "@/lib/text";

export interface BirthPayload {
  name?: string | null;
  birthDate: string;
  birthTime: string | null;
  birthTimeUnknown: boolean;
  latitude: number;
  longitude: number;
  timeZone: string;
}

interface Payload {
  today: DaySnapshot;
  moonSigns: MoonSignDay[];
  week: AheadDay[];
  month: AheadDay[];
  varshaphal?: { yearLord: { planet: string; rule: string } | null };
  decisions?: Decision[];
}

export type Period = "Daily" | "Weekly" | "Monthly" | "Yearly";
const PERIODS: Period[] = ["Daily", "Weekly", "Monthly", "Yearly"];

/** The colour a weekday's ruler gives the day, as a swatch. Classical
 *  correspondence, the same table the wear and colour lines come from. */
const SWATCH: Record<string, string> = {
  Sun: "#8c2f2a",
  Moon: "#efe6d4",
  Mars: "#b9382c",
  Mercury: "#3d6b4a",
  Jupiter: "#c9a227",
  Venus: "#e3c6b3",
  Saturn: "#2b3a67",
};

/** The day's line for the hero: the phase and the nakshatra it sits in, which
 *  is what the whole page is read from. */
function heroLine(today: DaySnapshot): string {
  return `${today.phase.name}, Moon in ${today.moonNakshatra}`;
}

/** The one sentence of the day's reading that is about him, kept to two lines.
 *  The phase, the tithi and the ruler are already in the hero above it. */
function heroSummary(today: DaySnapshot): string {
  const tightest = today.planets.find((p) => p.aspect);
  if (tightest) {
    return `Tightest in the sky for you: ${tightest.planet} ${tightest.aspect}.`;
  }
  return `No transiting planet is within orb of your Sun, Moon or ascendant today.`;
}

function Mark({ tone }: { tone: "good" | "hold" }) {
  return (
    <span className={`mark ${tone === "good" ? "mark-good" : "mark-hold"}`} aria-hidden>
      {tone === "good" ? "✓" : "–"}
    </span>
  );
}

/** Wear and colour, side by side, with the colour itself as a dot. */
function WearColour({ lines }: { lines: TodayLine[] }) {
  const wear = lines.find((l) => l.key === "wear");
  const colour = lines.find((l) => l.key === "colour");
  const [open, setOpen] = useState(false);
  if (!wear && !colour) return null;
  return (
    <div>
      <div className="wear-card">
        <button type="button" className="wear-cell" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
          <span className="wear-label">Wear</span>
          <span className="wear-value">{wear?.line ?? "—"}</span>
        </button>
        <button type="button" className="wear-cell" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
          <span className="wear-label">Colour</span>
          <span className="wear-value">
            {colour ? (
              <>
                <span
                  className="swatch"
                  aria-hidden
                  style={{ background: SWATCH[wear?.detail.split(" ")[0] ?? ""] ?? "var(--accent)" }}
                />
                {colour.line}
              </>
            ) : (
              "—"
            )}
          </span>
        </button>
      </div>
      {open && wear ? <p className="card-detail">{wear.detail}</p> : null}
    </div>
  );
}

/** Good for, and what to hold off. Tapping either opens why. */
function GoodHold({ good, hold, notes }: { good: string[]; hold: string[]; notes: { good?: string; hold?: string } }) {
  const [open, setOpen] = useState<"good" | "hold" | null>(null);
  return (
    <div>
      {good.length ? (
        <div className="list-card">
          <button
            type="button"
            className="list-card-title w-full justify-between"
            aria-expanded={open === "good"}
            onClick={() => setOpen(open === "good" ? null : "good")}
          >
            <span>Good for</span>
            <span aria-hidden>✓</span>
          </button>
          <ul>
            {good.map((item) => (
              <li key={item}>
                <Mark tone="good" />
                <span>{cap(item)}</span>
              </li>
            ))}
          </ul>
          {open === "good" && notes.good ? <p className="card-detail">{notes.good}</p> : null}
        </div>
      ) : null}
      {hold.length ? (
        <div className="list-card">
          <button
            type="button"
            className="list-card-title w-full justify-between"
            aria-expanded={open === "hold"}
            onClick={() => setOpen(open === "hold" ? null : "hold")}
          >
            <span>Hold off on</span>
            <span aria-hidden>–</span>
          </button>
          <ul>
            {hold.map((item) => (
              <li key={item}>
                <Mark tone="hold" />
                <span>{cap(item)}</span>
              </li>
            ))}
          </ul>
          {open === "hold" && notes.hold ? <p className="card-detail">{notes.hold}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Today's sky with no birth chart. Everything here is true without one: the
 *  phase, the nakshatra, the windows and the hours all come from the day's own
 *  panchang. The parts that need his chart are named as missing and left open,
 *  never filled with a generic reading. */
function SkyOnly({ onCast }: { onCast: () => void }) {
  const [day, setDay] = useState<Panchang | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const key = new Date().toLocaleDateString("en-CA");
        const res = await fetch(`/day/${key}.json`);
        if (!res.ok) return;
        const json = (await res.json()) as { panchang: Panchang };
        if (live) setDay(json.panchang);
      } catch {
        // The chart prompt below still stands without the day's numbers.
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const horaNow = day?.hora.find((h) => h.start <= hhmm && hhmm < h.end) ?? null;

  return (
    <div className="screen px-6">
      <header className="today-hero">
        <div className="today-hero-top">
          <span className="today-date">{day?.weekday ?? "Today"}</span>
          {day?.moonPhase ? <span className="moon-badge">{cap(day.moonPhase)}</span> : null}
        </div>
        <h1 className="today-headline">{day ? `Moon in ${day.nakshatra.name}` : "Today's sky"}</h1>
        <p className="today-summary">
          The sky as it is today, read from the ephemeris alone. Nothing here needs a chart.
        </p>
      </header>

      {day ? (
        <div className="mt-5 space-y-2">
          <div className="list-card">
            <p className="list-card-title">The day</p>
            <ul>
              <li>
                <span>{cap(`${day.tithi.paksha} ${day.tithi.name}, ${day.tithi.percent}% through`)}</span>
              </li>
              <li>
                <span>{cap(`Nakshatra ${day.nakshatra.name}, pada ${day.nakshatra.pada}`)}</span>
              </li>
              <li>
                <span>{cap(`Yoga ${day.yoga.name}, karana ${day.karana.name}`)}</span>
              </li>
              <li>
                <span>{cap(`Sunrise ${day.sunrise ?? "unknown"} to sunset ${day.sunset ?? "unknown"}`)}</span>
              </li>
            </ul>
          </div>

          <div className="list-card">
            <p className="list-card-title">Windows worth knowing</p>
            <ul>
              {[day.rahuKaal, day.gulikaKaal, day.abhijit].filter(Boolean).map((w) => (
                <li key={w!.name}>
                  <span>{cap(`${w!.name} from ${w!.start} to ${w!.end}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="mt-5 t-secondary text-[var(--muted)]">Reading today&apos;s panchang.</p>
      )}

      {day?.choghadiya.length ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Choghadiya, the eight parts of the day</p>
          <div className="flex flex-wrap gap-1.5">
            {day.choghadiya.map((c) => (
              <span
                key={`${c.name}-${c.start}`}
                className="chip"
                style={c.good ? { borderColor: "var(--success)", color: "var(--success)" } : undefined}
              >
                {c.name} {c.start}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {horaNow ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Hora</p>
          <p className="t-secondary leading-[1.55] text-[var(--text-soft)]">
            {cap(`Now the ${horaNow.lord} hora, until ${horaNow.end}`)}.
          </p>
        </section>
      ) : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-2">What needs your chart</p>
        <p className="t-secondary leading-[1.6] text-[var(--text-soft)]">
          Your transit readings, the wear and colour for the day, and what it is good for are all read against your
          chart, so none of them are shown here. Cast your chart and this same screen fills in.
        </p>
        <button type="button" className="welcome-cta mt-4" onClick={onCast}>
          Cast My Chart
        </button>
      </section>
    </div>
  );
}

export function Today({
  birth,
  period: initialPeriod = "Daily",
  onKundli,
  onCast,
}: {
  birth: BirthPayload | null;
  period?: Period;
  onKundli: () => void;
  onCast?: () => void;
}) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panchang, setPanchang] = useState<Panchang | null>(null);
  const [period, setPeriod] = useState<Period>(initialPeriod);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const json = await fetchInsight<Payload>(birth, "today");
        if (live) setData(json);
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const day = new Date().toISOString().slice(0, 10);
        const res = await fetch(`/day/${day}.json`);
        if (res.ok) {
          const json = (await res.json()) as { panchang: Panchang };
          if (live) setPanchang(json.panchang);
        } else {
          const json = await fetchInsight<{ panchang: Panchang }>(birth, "panchang");
          if (live) setPanchang(json.panchang);
        }
      } catch {
        // The day's own reading still stands without the panchang card.
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  const lines = useMemo(() => (data ? todayBox(data.today) : []), [data]);
  // One screen, painted the same way on the first load and after any
  // navigation: there is no compact variant for the prerender to disagree with.
  const frame = "screen px-6";

  if (!birth) {
    return <SkyOnly onCast={onCast ?? (() => {})} />;
  }

  if (error) {
    return (
      <div className={frame}>
        <div className="banner banner-error mt-4">{error}</div>
      </div>
    );
  }

  if (!data) {
    // The screen is drawn first and the reading lands inside it: the shape of
    // the page is there from the first paint, and no full screen loader ever
    // covers the app.
    return (
      <div className={frame}>
        <header className="mb-4">
          <div className="skeleton h-[26px] w-3/4 rounded-[6px]" aria-hidden />
          <div className="skeleton mt-3 h-[14px] w-full rounded-[4px]" aria-hidden />
          <div className="skeleton mt-2 h-[14px] w-5/6 rounded-[4px]" aria-hidden />
        </header>
        <p className="t-secondary text-[var(--muted)]">Reading today&apos;s sky for you.</p>
      </div>
    );
  }

  const { today, week, month } = data;
  const monthHits = month.filter((d) => d.hits.length > 0);
  const content = periodContent(period, {
    goodFor: today.goodFor,
    holdOff: today.holdOff,
    week,
    month,
    yearLord: data.varshaphal?.yearLord ?? null,
  });
  const doLine = lines.find((l) => l.key === "do");
  const avoidLine = lines.find((l) => l.key === "avoid");

  return (
    <div className={frame}>
      <header className="today-hero">
        <div className="today-hero-top">
          <span className="today-date">{today.weekday}</span>
          <span className="moon-badge">
            <span className="moon-badge-disc" aria-hidden>
              <span style={{ transform: `scale(${Math.max(0.08, today.phase.illumination / 100)})` }} />
            </span>
            {today.phase.name} · {today.phase.illumination}%
          </span>
        </div>
        <h1 className="today-headline">{heroLine(today)}</h1>
        <p className="today-summary">{heroSummary(today)}</p>
      </header>

      {data.decisions?.length ? (
        <div className="mt-4">
          <AutoCarousel
            items={data.decisions}
            getKey={(d) => d.id}
            label="Questions"
            className="qcarousel"
            renderItem={(decision, _index, active) => (
              <QuestionCard decision={decision} active={active} onOpen={() => {}} onFocus={() => {}} />
            )}
          />
        </div>
      ) : null}

      {data.decisions?.length ? <AskOwn decisions={data.decisions} /> : null}

      <div className="seg-sticky mt-5">
        <div className="seg" role="tablist" aria-label="Horoscope period">
          {PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={option === period}
              className="seg-item"
              data-on={option === period}
              onClick={() => setPeriod(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {period === "Daily" ? (
          <>
            <WearColour lines={lines} />
            <GoodHold
              good={today.goodFor}
              hold={today.holdOff}
              notes={{ good: doLine?.detail, hold: avoidLine?.detail }}
            />
          </>
        ) : (
          <>
            {content.meta ? (
              <div className="list-card">
                <p className="list-card-title">{content.meta}</p>
                {content.note ? <p className="mt-2 t-secondary leading-[1.55] text-[var(--text-soft)]">{content.note}</p> : null}
              </div>
            ) : null}
            <GoodHold good={content.good} hold={content.hold} notes={{}} />
          </>
        )}
      </div>

      <>
          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-3">Your sky today, planet by planet</p>
            <ul>
              {today.planets.map((p) => (
                <li key={p.planet} className="flex gap-3 border-t border-[var(--border)] py-3 first:border-0 first:pt-0">
                  <PlanetGlyph planet={p.planet} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="t-body font-semibold text-[var(--text)]">{p.planet}</span>
                      <span className="t-secondary text-[var(--muted)]">
                        {p.sign} {p.degree}°{p.house ? ` · ${p.house}H` : ""}
                      </span>
                    </div>
                    <p className="mt-1 t-secondary leading-[1.5] text-[var(--text-soft)]">
                      {p.nakshatra} pada {p.pada}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {p.retrograde ? <span className="pill">Retrograde</span> : null}
                      {p.aspect ? <span className="pill pill-soft">{p.aspect}</span> : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-2">The next seven days</p>
            <ul className="space-y-2">
              {week.slice(1).map((d) => (
                <li key={d.date} className="flex gap-2.5">
                  <span className="w-9 shrink-0 t-secondary font-semibold text-[var(--muted)]">{d.weekday}</span>
                  <span className="min-w-0">
                    <span className="block t-secondary text-[var(--text-soft)]">
                      {d.tithi} · {d.nakshatra}
                    </span>
                    {d.hits.length ? (
                      <span className="mt-0.5 block t-secondary leading-[1.5] text-[var(--accent)]">{d.hits.join(" · ")}</span>
                    ) : (
                      <span className="mt-0.5 block t-secondary text-[var(--muted)]">quiet day</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-2">The next thirty days, when it moves</p>
            {monthHits.length ? (
              <ul className="space-y-2">
                {monthHits.map((d) => (
                  <li key={d.date} className="flex gap-2.5">
                    <span className="w-14 shrink-0 t-secondary font-semibold text-[var(--muted)]">{d.date.slice(5)}</span>
                    <span className="min-w-0 t-secondary leading-[1.5] text-[var(--text-soft)]">{d.hits.join(" · ")}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="t-secondary text-[var(--muted)]">
                No tight transit to your Sun, Moon or ascendant in the next thirty days.
              </p>
            )}
          </section>

          <button
            type="button"
            className="mt-7 flex w-full items-center justify-between border-t border-[var(--border)] pt-5 text-left"
            onClick={onKundli}
          >
            <span className="t-body font-semibold">Your full kundli</span>
            <span className="t-body shrink-0 text-[var(--muted)]">→</span>
          </button>

          {panchang ? (
            <section className="mt-7 border-t border-[var(--border)] pt-6">
              <p className="eyebrow mb-2">Panchang</p>
              <div className="space-y-1.5 t-secondary leading-[1.62] text-[var(--text-soft)]">
                <p><span className="font-semibold text-[var(--text)]">Tithi</span> · {panchang.tithi.paksha} {panchang.tithi.name} ({panchang.tithi.percent}% through)</p>
                <p><span className="font-semibold text-[var(--text)]">Nakshatra</span> · {panchang.nakshatra.name}, pada {panchang.nakshatra.pada}</p>
                <p><span className="font-semibold text-[var(--text)]">Yoga</span> · {panchang.yoga.name}</p>
                <p><span className="font-semibold text-[var(--text)]">Karana</span> · {panchang.karana.name}</p>
                <p>
                  <span className="font-semibold text-[var(--text)]">Sunrise and sunset</span> · {panchang.sunrise ?? "no sunrise"} to {panchang.sunset ?? "no sunset"}
                  {panchang.daylightMinutes ? ` · ${Math.floor(panchang.daylightMinutes / 60)}h ${panchang.daylightMinutes % 60}m of daylight` : ""}
                </p>
              </div>
              <div className="mt-3 space-y-2">
                {[panchang.rahuKaal, panchang.gulikaKaal, panchang.abhijit].filter(Boolean).map((w) => (
                  <div key={w!.name} className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-2 t-secondary">
                    <span className="font-semibold text-[var(--text)]">{w!.name}</span>
                    <span className="text-[var(--muted)]">{w!.start} to {w!.end}</span>
                  </div>
                ))}
              </div>
              <p className="eyebrow mb-1 mt-3">Choghadiya, the eight parts of the day</p>
              <div className="flex flex-wrap gap-1.5">
                {panchang.choghadiya.map((c) => (
                  <span key={`${c.name}-${c.start}`} className="chip" style={c.good ? { borderColor: "var(--success)", color: "var(--success)" } : undefined}>
                    {c.name} {c.start}
                  </span>
                ))}
              </div>
              {panchang.hora.length ? (
                <div className="mt-3">
                  <p className="eyebrow mb-1">Hora · the planetary hours</p>
                  <p className="t-secondary leading-[1.5] text-[var(--text-soft)]">
                    {(() => {
                      const now = new Date();
                      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
                      const at = panchang.hora.find((h) => h.start <= hhmm && hhmm < h.end);
                      return at ? `Now: the ${at.lord} hora, until ${at.end}.` : "The horas for this day are listed below.";
                    })()}
                  </p>
                  <details className="mt-1.5">
                    <summary className="cursor-pointer t-secondary font-semibold text-[var(--text-soft)]">
                      All 24 hours, sunrise to sunrise
                    </summary>
                    <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
                      {panchang.hora.map((h) => (
                        <li key={`${h.lord}-${h.start}`} className="flex items-baseline justify-between gap-1 t-secondary">
                          <span className="text-[var(--text-soft)]">{h.lord}</span>
                          <span className="text-[var(--muted)]">{h.start}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-1">Today for each Moon sign</p>
            <details className="mt-2">
              <summary className="cursor-pointer t-secondary font-semibold text-[var(--text-soft)]">All twelve signs</summary>
              <ul className="mt-2 space-y-3">
                {data.moonSigns.map((m) => (
                  <li key={m.sign} className="border-t border-[var(--border)] pt-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="t-body font-semibold text-[var(--text)]">{m.sign}</span>
                      <span className="shrink-0 t-secondary text-[var(--muted)]">
                        Moon in the {m.moonHouse}th · Sun in the {m.sunHouse}th
                      </span>
                    </div>
                    <p className="mt-1 t-secondary leading-[1.6] text-[var(--text-soft)]">
                      Moon: {m.moonTheme}. Sun: {m.sunTheme}.
                    </p>
                  </li>
                ))}
              </ul>
            </details>
          </section>

          <MuhurtaCard birth={birth} />
      </>
    </div>
  );
}
