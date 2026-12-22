import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "AstroVerse: privacy",
  description:
    "What AstroVerse keeps on your device, what it sends to the server, what is stored there and for how long.",
};

/**
 * The privacy note, written to match the code rather than the other way round. Every claim
 * here is a fact about this app: the profile lives in the browser, birth details are sent to
 * be calculated and are not stored, the card is drawn on the device, and the server holds a
 * Telegram account row, a daily-line record, anonymous counters and the Pro cookie.
 */
export default function PrivacyPage() {
  return (
    <div className="app-shell">
      <div className="screen px-6 pb-16 pt-6">
        <h1 className="serif t-headline leading-[1.15]">AstroVerse: privacy</h1>
        <p className="mt-3 t-body leading-[1.62] text-[var(--text-soft)]">
          Short version: your birth details stay on your device and are sent only to be
          calculated. Nothing about your birth is stored on the server. What is stored is a
          Telegram account row, a record of the daily line, anonymous daily counts, and a Pro
          cookie on your device.
        </p>

        <h2 className="serif t-title mt-8">What stays on your device</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Your profile: the name you type, your birth date, time and place, and which system you
          last chose. It is kept in this browser&apos;s local storage and nowhere else. Clearing
          site data removes it.
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Two cookies live beside it: a one-character flag that says this device has a profile,
          so the app can open on your chart without a flash of the welcome screen, and the Pro
          unlock if you bought it. The Pro cookie is signed, holds your Telegram id and an expiry,
          and lasts a year.
        </p>

        <h2 className="serif t-title mt-8">What is sent, and why</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          To draw a chart and to write a reading, your birth date, time and place go to the
          server in the body of a request. The server calculates and answers. It does not write
          your birth details to a database, a file or a log line, and the request is not tied to
          an account: a reading works without signing in.
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          The Moon card you can send is drawn inside your browser from the chart your browser
          already holds. No name, no sign and no placement is put in a URL, so a card cannot be
          forwarded as a link that carries someone&apos;s chart, and nothing about it reaches a
          server log. The link preview a share points at shows the day&apos;s sky and is the same
          image for everyone.
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Four counters are sent: when the app opens, when a chart is cast, when a day&apos;s card
          is drawn and when a share is tapped. Each one is the day, a name for the moment, and one.
          Nothing else rides along, no account, no device and no birth detail, so two people doing
          the same thing on the same day and one person doing it twice are indistinguishable in
          that table. They exist so the app can tell whether it is working.
        </p>

        <h2 className="serif t-title mt-8">What is stored on the server</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Signing in through Telegram writes one row: your Telegram id, your username, your first
          and last name as Telegram gives them, your language code, and a referral code made from
          your id. That row is what a purchase is checked against.
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          The daily line keeps one row per person per day, your Telegram id and the date, so the
          same morning is not sent twice. Counters keep a day, a name and a number. The source
          tag from a link is kept in a cookie on your device, and if you buy Pro it goes with the
          payment so a sale can be counted against the link it came from.
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Payments are Telegram Stars. Telegram holds the transaction and its own ledger; the app
          does not see or store a card, a bank account or an address.
        </p>

        <h2 className="serif t-title mt-8">What is never collected</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          No third-party analytics, no advertising or tracking pixels, no location, no contacts,
          no address book, no camera or microphone, and no birth details kept anywhere on the
          server. There is no consent banner because there is nothing to consent to beyond what
          is described here.
        </p>

        <h2 className="serif t-title mt-8">How long it is kept</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Your account row stays until you ask for it to be deleted. The daily-line record stays
          as one row per person per day. Counters are numbers by day, kept as counts and nothing
          else. A sign-in session lasts seven days, and the Pro cookie lasts a year. Your profile
          stays in your browser until you clear it.
        </p>

        <h2 className="serif t-title mt-8">Who else is involved</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Telegram delivers the app, the messages and the payment. The app runs on Vercel, which
          keeps ordinary request logs of the addresses requested, without request bodies. The
          database is a hosted Postgres instance holding the account row, the daily-line record
          and the counters. None of them is given your birth details, because the app does not
          keep them to give.
        </p>

        <h2 className="serif t-title mt-8">Asking about your data</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Write to @Ak2764 with the Telegram account you used and say what you want deleted: the
          account row, the daily-line record, or both. It is done by hand and confirmed back to
          you. Clearing this browser&apos;s site data removes the profile, the Pro cookie and the
          source tag without asking anyone.
        </p>

        <Link href="/" className="btn btn-secondary mt-8 inline-block">
          Back
        </Link>
      </div>
    </div>
  );
}
