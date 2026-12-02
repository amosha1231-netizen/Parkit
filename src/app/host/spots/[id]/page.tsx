import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { repo } from "@/lib/repo";
import { formatRating } from "@/lib/reviews";
import { formatRange } from "@/lib/time";
import { EditSpotForm } from "@/components/EditSpotForm";

export const dynamic = "force-dynamic";

export default async function EditSpotPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await repo.currentUser())) redirect(`/login?next=/host/spots/${encodeURIComponent(id)}`);
  const spot = await repo.ownSpot(id);
  if (!spot) notFound();
  const reviews = await repo.reviews(id);

  return (
    <div className="two">
      <EditSpotForm spot={spot} />
      <div className="list">
        <section className="panel">
          <Link href="/host" className="meta">→ חזרה לחניות שלי</Link>
          <h2>מצב הפרסום</h2>
          <div className="meta">
            {spot.active ? "מוצגת במפה" : "מושהית, לא מוצגת במפה"} · <Link href={`/spots/${spot.id}`}>כך נהגים רואים אותה</Link>
          </div>
          <strong>חלונות פנויים קרובים</strong>
          {spot.free.length === 0 ? (
            <p className="meta">אין חלונות פנויים. הוסיפו זמינות במסך החניות שלי.</p>
          ) : (
            <ul className="windows">
              {spot.free.slice(0, 6).map((w) => <li key={w.start.toISOString()}>{formatRange(w)}</li>)}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2>מה נהגים אומרים {spot.rating && <span className="stars">{formatRating(spot.rating)}</span>}</h2>
          {reviews.length === 0 ? (
            <p className="meta">עוד אין דירוגים. נהגים יכולים לדרג אחרי שההזמנה מסתיימת.</p>
          ) : (
            <ul className="windows">
              {reviews.map((r, i) => (
                <li key={i}>
                  <span className="stars">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> {r.comment}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
