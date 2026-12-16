"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { DaySnapshot } from "@/lib/astrology/daily";
import type { Decision } from "@/lib/astrology/decisions";
import { fetchInsight, prefetchToday } from "@/lib/insight-cache";
import { readDayCache, writeDayCache } from "@/lib/day-cache";
import { todayBox } from "@/lib/astrology/todaybox";
import { AutoCarousel, QuestionCard } from "@/components/ShouldCarousel";
import type { BirthPayload } from "@/components/screens/Today";

export type Period = "Daily" | "Weekly" | "Monthly" | "Yearly";
const PERIODS: Period[] = ["Daily", "Weekly", "Monthly", "Yearly"];

interface Payload {
  today: DaySnapshot;
  decisions?: Decision[];
}

/**
 * The landing page: the questions this app can answer at the top, the four
 * horoscope periods under them, and a Today box that says what to do today in
 * four lines. Everything on it is computed from the same day the Today screen
 * uses; nothing is written per person.
 */
export function Front({
  birth,
  onPickQuestion,
  onOpenPeriod,
  onSetup,
}: {
  birth: BirthPayload | null;
  onPickQuestion: (decision: Decision) => void;
  onOpenPeriod: (period: Period) => void;
  onSetup: () => void;
}) {
  const [data, setData] = useState<Payload | null>(() => {
    if (!birth) return null;
    // The reading kept from an earlier open today, drawn before the fetch even
    // starts, so hydration does not blank the screen.
    return readDayCache<Payload>({
      date: birth.birthDate,
      time: birth.birthTime,
      place: { latitude: birth.latitude, longitude: birth.longitude },
    });
  });
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const json = await fetchInsight<Payload>(birth, "today");
        if (live) setData(json);
        // Keep the day on the device so the next open draws it with the
        // document instead of waiting for this fetch again.
        writeDayCache(
          { date: birth.birthDate, time: birth.birthTime, place: { latitude: birth.latitude, longitude: birth.longitude } },
          json
        );
        // Warm what the Today screen will ask for, so tapping Today is not a
        // second round trip.
        prefetchToday(birth);
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  const lines = useMemo(() => (data ? todayBox(data.today) : []), [data]);

  return (
    <div className="screen front">
      {!birth ? (
        <button type="button" className="front-empty" onClick={onSetup}>
          <span className="front-empty-title">Your birth details are not here yet</span>
          <span className="front-empty-line">
            Today&apos;s reading and the horoscope need the date, the time and the place you were born.
            Tap to add them.
          </span>
        </button>
      ) : null}

      {data?.today.headline ? (
        <div className="front-top">
          <h1 className="front-headline">{data.today.headline}</h1>
          {data.today.summary ? <p className="front-summary">{data.today.summary}</p> : null}
        </div>
      ) : null}

      {birth && data?.decisions?.length ? (
        <AutoCarousel
          items={data.decisions}
          getKey={(d) => d.id}
          label="Questions"
          className="qcarousel"
          renderItem={(decision, _index, active) => (
            <QuestionCard
              decision={decision}
              active={active}
              onOpen={() => onPickQuestion(decision)}
              onFocus={() => {}}
            />
          )}
        />
      ) : null}

      <div className="period-row" role="tablist" aria-label="Horoscope period">
        {PERIODS.map((period) => (
          <button
            key={period}
            type="button"
            role="tab"
            className="period-chip"
            data-on={period === "Daily"}
            onClick={() => onOpenPeriod(period)}
          >
            {period}
          </button>
        ))}
      </div>

      {birth && lines.length ? (
        <div className="tbox">
          {lines.map((line) => (
            <div key={line.key} className="tbox-item">
              <button
                type="button"
                className="tbox-row"
                aria-expanded={open === line.key}
                onClick={() => setOpen(open === line.key ? null : line.key)}
              >
                <span className="tbox-label">{line.label}</span>
                <span className="tbox-line">{line.line}</span>
              </button>
              {open === line.key ? (
                <p className="tbox-detail">
                  {line.detail}
                  {line.tradition ? <span className="tbox-tag">Tradition</span> : null}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {birth && failed ? (
        <p className="front-quiet">Today&apos;s sky could not be computed just now. Open Today to try again.</p>
      ) : null}

      {birth && !data && !failed ? <div className="front-quiet" /> : null}
    </div>
  );
}
