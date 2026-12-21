import type { AdminStats } from "@/lib/admin/stats";

/** The owner's numbers, rendered from the server's answer. Counts and dates only. */
export function StatsTable({ stats }: { stats: AdminStats }) {
  const n = (value: number | null) => (value === null ? "not counted" : value.toLocaleString("en-IN"));
  const when = (iso: string | null) => (iso ? new Date(iso).toISOString().replace("T", " ").slice(0, 16) + " UTC" : "none yet");

  const week = (prefix: string) =>
    stats.usage.rows
      .filter((r) => r.name.startsWith(prefix))
      .reduce((sum, r) => sum + r.week, 0);

  const rows: { label: string; value: string; note?: string }[] = [
    {
      label: "Readings generated, last 7 days",
      value: stats.usage.readable ? n(week("reading:") + week("insight:")) : "not counted",
      note: stats.usage.readable ? "Every method and every insight kind the app draws." : undefined,
    },
    {
      label: "Paywall shown, last 7 days",
      value: stats.usage.readable ? n(week("paywall")) : "not counted",
    },
    {
      label: "Purchase attempts that reached payment, last 7 days",
      value: stats.usage.readable ? n(week("pay:invoice")) : "not counted",
    },
    {
      label: "Payments completed, last 7 days",
      value: stats.usage.readable ? n(week("pay:paid")) : "not counted",
      note: stats.usage.readable ? "Counted when Telegram tells the bot the payment landed." : undefined,
    },
    {
      label: "Accounts active today",
      value: n(stats.usage.activeToday),
    },
    {
      label: "Accounts that came back on a later day",
      value: n(stats.usage.returning),
    },
    { label: "Telegram accounts that have signed in", value: n(stats.accounts.total) },
    { label: "Most recent sign-in", value: when(stats.accounts.lastSignIn) },
    { label: "Stars purchases recorded", value: n(stats.stars.purchases) },
    { label: "Stars taken in total", value: n(stats.stars.totalStars) },
    { label: "Distinct accounts that have paid", value: n(stats.stars.payers) },
    { label: "Refunds issued", value: n(stats.stars.refunds) },
    { label: "Pro grants held right now", value: "not counted", note: stats.grants.note },
    {
      label: "Webhook registered with Telegram",
      value: stats.webhook.checked ? (stats.webhook.set ? "yes" : "no") : "could not check",
      note: stats.webhook.error ?? undefined,
    },
    { label: "Webhook address", value: stats.webhook.url ?? "none" },
    {
      label: "Points at this deployment",
      value: stats.webhook.checked ? (stats.webhook.matches ? "yes" : "no") : "could not check",
      note:
        stats.webhook.checked && !stats.webhook.matches
          ? "A payment would not reach this app: Telegram posts to the address above."
          : undefined,
    },
    { label: "Updates waiting to be delivered", value: n(stats.webhook.pending) },
    {
      label: "Last error Telegram reported",
      value: stats.webhook.lastErrorMessage ?? "none",
      note: stats.webhook.lastErrorDate ? `at ${when(stats.webhook.lastErrorDate)}` : undefined,
    },
  ];

  return (
    <dl className="mt-6 divide-y divide-[var(--line,#2c231c)]">
      {rows.map((row) => (
        <div key={row.label} className="py-3">
          <dt className="t-body text-[var(--text-soft)]">{row.label}</dt>
          <dd className="serif t-title mt-1">{row.value}</dd>
          {row.note ? (
            <dd className="t-body mt-1 text-[var(--text-soft)]">{row.note}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

/** The same counters broken down by method, for the last seven days. */
export function UsageBreakdown({ stats }: { stats: AdminStats }) {
  if (!stats.usage.readable || stats.usage.rows.length === 0) {
    return (
      <p className="mt-6 t-body text-[var(--text-soft)]">
        No usage has been counted yet. The counters started with this build.
      </p>
    );
  }
  return (
    <div className="mt-6">
      <p className="eyebrow mb-2">By method, today and last 7 days</p>
      <ul className="divide-y divide-[var(--line,#2c231c)]">
        {stats.usage.rows.map((row) => (
          <li key={row.name} className="flex items-center justify-between py-2">
            <span className="t-body text-[var(--text-soft)]">{row.name}</span>
            <span className="t-body">
              {row.today.toLocaleString("en-IN")} today · {row.week.toLocaleString("en-IN")} in 7 days
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One line naming the sources, so a number can never be read as coming from somewhere else. */
export function StatsSources({ stats }: { stats: AdminStats }) {
  return (
    <p className="mt-8 t-body leading-[1.6] text-[var(--text-soft)]">
      Accounts come from the app&apos;s own database, written when Telegram signs someone in.
      Purchases, totals and refunds come from the bot&apos;s Stars ledger, read live on this
      request.{" "}
      {stats.accounts.error ? `Accounts: ${stats.accounts.error} ` : ""}
      {stats.stars.error ? `Stars: ${stats.stars.error}` : ""}
    </p>
  );
}
