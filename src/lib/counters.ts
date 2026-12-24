import { getSql } from "@/lib/db/neon";

/**
 * The only usage numbers the app keeps.
 *
 * One row per day and per name, nothing per person: no ids, no addresses, no user agents.
 * A counter must never be able to break the thing it counts, so every write here is
 * fire-and-forget and every failure is swallowed.
 */
let ready: Promise<void> | null = null;

async function ensure(): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  if (!ready) {
    ready = (async () => {
      try {
        await sql`
          CREATE TABLE IF NOT EXISTS counters (
            day DATE NOT NULL,
            name TEXT NOT NULL,
            count BIGINT NOT NULL DEFAULT 0,
            PRIMARY KEY (day, name)
          )
        `;
      } catch {
        // Left to the reads below to report as unreadable.
      }
    })();
  }
  await ready;
}

export async function bump(name: string, delta = 1): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  try {
    await ensure();
    await sql`
      INSERT INTO counters (day, name, count) VALUES ((now() AT TIME ZONE 'Asia/Kolkata')::date, ${name}, ${delta})
      ON CONFLICT (day, name) DO UPDATE SET count = counters.count + EXCLUDED.count
    `;
  } catch {
    // A counter that fails is not worth an error to the person reading.
  }
}

export interface CounterRow {
  name: string;
  today: number;
  week: number;
}

export interface CounterRead {
  readable: boolean;
  rows: CounterRow[];
  /** Accounts whose last sign-in is a later day than the day they first signed in. */
  returning: number | null;
  /** Accounts that signed in today. */
  activeToday: number | null;
}

export async function readCounters(): Promise<CounterRead> {
  const sql = getSql();
  if (!sql) return { readable: false, rows: [], returning: null, activeToday: null };
  try {
    await ensure();
    const rows = (await sql`
      SELECT name,
        COALESCE(SUM(CASE WHEN day = (now() AT TIME ZONE 'Asia/Kolkata')::date THEN count ELSE 0 END), 0)::int AS today,
        COALESCE(SUM(count), 0)::int AS week
      FROM counters
      WHERE day > (now() AT TIME ZONE 'Asia/Kolkata')::date - 7
      GROUP BY name
      ORDER BY name
    `) as CounterRow[];
    const totals = (await sql`
      SELECT
        COUNT(*) FILTER (WHERE updated_at::date > created_at::date)::int AS returning,
        COUNT(*) FILTER (WHERE updated_at::date = CURRENT_DATE)::int AS active_today
      FROM users
    `) as { returning: number; active_today: number }[];
    return {
      readable: true,
      rows,
      returning: Number(totals[0]?.returning ?? 0),
      activeToday: Number(totals[0]?.active_today ?? 0),
    };
  } catch {
    return { readable: false, rows: [], returning: null, activeToday: null };
  }
}

export interface DayCounts {
  day: string;
  counts: Record<string, number>;
}

/** Every counter for the last `days` days, one row per day. Counts only: nothing here can
 *  name a person, because nothing in the table ever did. */
export async function dailyCounters(days = 30): Promise<DayCounts[] | null> {
  const sql = getSql();
  if (!sql) return null;
  try {
    await ensure();
    // `count` is quoted: unquoted it reads as the aggregate and the query fails outright.
    const rows = (await sql`
      SELECT to_char(day, 'YYYY-MM-DD') AS day, name, "count"::int AS n
      FROM counters
      WHERE day >= CURRENT_DATE - CAST(${days} AS integer)
      ORDER BY day DESC, name
    `) as { day: string; name: string; n: number }[];
    const byDay = new Map<string, Record<string, number>>();
    for (const row of rows) {
      const held = byDay.get(row.day) ?? {};
      held[row.name] = Number(row.n);
      byDay.set(row.day, held);
    }
    return [...byDay.entries()].map(([day, counts]) => ({ day, counts }));
  } catch {
    return null;
  }
}

/** Deletes today's rows for the named counters and says how many went. Used once, to clear a
 *  day of test traffic so the first real day is a real day. */
export async function clearToday(names: string[]): Promise<number | null> {
  const sql = getSql();
  if (!sql) return null;
  try {
    await ensure();
    const rows = (await sql`
      DELETE FROM counters
      WHERE day = CURRENT_DATE AND name = ANY(${names})
      RETURNING name
    `) as { name: string }[];
    return rows.length;
  } catch {
    return null;
  }
}
