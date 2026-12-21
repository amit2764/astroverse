import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "AstroVerse Pro: terms",
  description: "What AstroVerse Pro is, what it costs, and how refunds and support work.",
};

/**
 * The terms a buyer has to be able to read before paying, at an address they can open
 * from the app, a link or a support reply. Plain sentences, no clauses invented: what is
 * sold, what it costs, what it is not, and who to ask.
 */
export default function TermsPage() {
  return (
    <div className="app-shell">
      <div className="screen px-6 pb-16 pt-6">
        <h1 className="serif t-headline leading-[1.15]">AstroVerse Pro: terms</h1>

        <h2 className="serif t-title mt-8">What you buy</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Pro opens the thirteen methods beyond Western, Vedic and Tarot, the screen that
          compares every method and rules once, Match, and the week, month and year readings in
          Today. Today&apos;s reading, the topic list, Western, Vedic, Tarot and your chart stay
          free.
        </p>

        <h2 className="serif t-title mt-8">Price</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          199 Stars, paid once. There is no subscription and no renewal: nothing is charged
          again, and there is nothing to cancel. Telegram handles the payment and shows the
          price in its own payment sheet before you confirm.
        </p>

        <h2 className="serif t-title mt-8">Refunds</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Write to @Ak2764 with the payment and it is looked at individually. Nothing is
          promised in advance. Telegram support cannot help with purchases made in this bot;
          the same handle is the support route, and it is also available as /paysupport in the
          bot.
        </p>

        <h2 className="serif t-title mt-8">What this is not</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          The readings are for guidance. They are not medical, legal or financial advice, and
          nothing in the app is a promise about what will happen.
        </p>

        <h2 className="serif t-title mt-8">Your details</h2>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Your birth details are sent to the server to be worked out, and are not kept there.
          The chart, the readings and the comparisons are calculated on the server from your
          birth date, time and place: that calculation is what turns them into a chart. Nothing
          about your birth is written to a database, a log or a file, and a reading needs no
          account at all. The profile itself, meaning your name, date, time and place, stays in
          this browser on your device.
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          The card you send is drawn on your device. When you send the Moon card, the image is
          made in your own browser from the chart your browser already holds, so no name and no
          placement travels in a link. There is no address to forward by accident and nothing
          about your chart to read out of a server&apos;s request log.
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          Pro is tied to your Telegram account, which is what a payment is checked against. What
          is kept on the server, and for how long, is set out in full in the{" "}
          <Link href="/privacy" className="underline">
            privacy note
          </Link>
          .
        </p>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">
          A link into the app can carry a short source tag. It is kept in a cookie so we know which
          link brought someone, and if you buy Pro it goes with the payment record, so a sale can be
          counted against the link it came from. It holds no birth details, no chart and nothing
          about what was asked.
        </p>
        <Link href="/" className="btn btn-secondary mt-8 inline-block">
          Back
        </Link>
      </div>
    </div>
  );
}
