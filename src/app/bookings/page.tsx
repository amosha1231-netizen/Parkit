import Link from "next/link";
import { redirect } from "next/navigation";
import { repo, ERROR_TEXT, CANCEL_CUTOFF_MS, type BookingErrorCode } from "@/lib/repo";
import { shekels } from "@/lib/pricing";
import { formatRange } from "@/lib/time";
import type { Booking } from "@/lib/types";
import { canReview } from "@/lib/reviews";
import { cancelBooking, reviewBooking } from "../actions";

export const dynamic = "force-dynamic";

/** Google Calendar "add event" link; times are UTC in the compact basic format. */
function calendarUrl(b: Booking) {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `חניה ב${b.neighborhood} (Parkit)`,
    dates: `${fmt(b.start)}/${fmt(b.end)}`,
    details: [`רכב ${b.plate}`, b.accessInstructions].filter(Boolean).join("\n"),
    location: b.address ?? b.neighborhood,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; cancelled?: string; reviewed?: string; error?: string }>;
}) {
  if (!(await repo.currentUser())) redirect("/login?next=/bookings");
  const [params, bookings] = await Promise.all([searchParams, repo.myBookings()]);
  const now = Date.now();
  const isUpcoming = (b: Booking) => b.status === "confirmed" && b.end.getTime() > now;
  const upcoming = bookings.filter(isUpcoming).sort((a, b) => a.start.getTime() - b.start.getTime());
  const past = bookings.filter((b) => !isUpcoming(b));
  // Ask for a rating on recent finished bookings only; older ones just sit in the history.
  const toRate = past.filter((b) => canReview(b) && now - b.end.getTime() < 30 * 86400000);
  const errorText = params.error ? ERROR_TEXT[params.error as BookingErrorCode] ?? "הפעולה נכשלה. נסו שוב." : null;

  return (
    <div className="list">
      {params.new && <div className="notice">ההזמנה אושרה. הכתובת והוראות הכניסה מופיעות למטה.</div>}
      {params.cancelled && <div className="notice">ההזמנה בוטלה.</div>}
      {params.reviewed && <div className="notice">תודה על הדירוג! הוא עוזר לנהגים אחרים לבחור.</div>}
      {errorText && <div className="error" role="alert">{errorText}</div>}
      {bookings.length === 0 && (
        <div className="empty">
          עוד אין הזמנות. <Link href="/">מצאו חניה במפה</Link>.
        </div>
      )}
      {upcoming.length > 0 && <h2>הזמנות קרובות</h2>}
      {upcoming.map((b) => {
        const wazeUrl = b.address ? `https://waze.com/ul?q=${encodeURIComponent(b.address)}&navigate=yes` : null;
        const active = b.start.getTime() <= now;
        return (
          <section key={b.id} className="panel">
            <h2>{b.address ?? b.neighborhood}</h2>
            <div className="meta">
              {active && <span className="tag ok">פעילה עכשיו</span>} {formatRange(b)} · רכב <span dir="ltr">{b.plate}</span> ·{" "}
              {shekels(b.priceAgorot + b.feeAgorot)}
            </div>
            {b.accessInstructions && <div className="secret">{b.accessInstructions}</div>}
            <div className="row">
              {wazeUrl && <a className="ghost" href={wazeUrl} target="_blank" rel="noreferrer">ניווט ב-Waze</a>}
              {!active && <a className="ghost" href={calendarUrl(b)} target="_blank" rel="noreferrer">הוספה ליומן</a>}
              {b.start.getTime() - now > CANCEL_CUTOFF_MS ? (
                <form action={cancelBooking}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="ghost" type="submit">ביטול הזמנה</button>
                </form>
              ) : (
                !active && <span className="meta">אפשר לבטל עד שעה לפני ההתחלה.</span>
              )}
            </div>
          </section>
        );
      })}
      {toRate.map((b) => (
        <form key={b.id} action={reviewBooking} className="panel">
          <h2>איך הייתה החניה ב{b.neighborhood}?</h2>
          <div className="meta">{formatRange(b)}</div>
          <input type="hidden" name="id" value={b.id} />
          <fieldset className="rate">
            <legend className="meta">דירוג</legend>
            {[5, 4, 3, 2, 1].map((n) => (
              <label key={n}>
                <input type="radio" name="rating" value={n} required />
                <span aria-label={`${n} כוכבים`}>{"★".repeat(n)}</span>
              </label>
            ))}
          </fieldset>
          <div className="field">
            <label htmlFor={`comment-${b.id}`}>מה כדאי לנהג הבא לדעת? (לא חובה)</label>
            <input id={`comment-${b.id}`} name="comment" maxLength={500} placeholder="הכניסה הייתה קלה, החניה רחבה" />
          </div>
          <button className="primary" type="submit">שליחת דירוג</button>
        </form>
      ))}
      {past.length > 0 && (
        <details className="panel">
          <summary><strong>הזמנות קודמות ומבוטלות ({past.length})</strong></summary>
          <ul className="windows">
            {past.map((b) => (
              <li key={b.id}>
                {b.neighborhood} · {formatRange(b)} · {shekels(b.priceAgorot + b.feeAgorot)}
                {b.status === "cancelled" && " · בוטלה"}
                {b.myRating != null && <span className="stars"> · {"★".repeat(b.myRating)}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
