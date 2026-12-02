import type { Rating } from "./types";

/** Average rounded to one decimal, or null when there are no ratings yet. */
export function summarize(ratings: number[]): Rating | null {
  if (ratings.length === 0) return null;
  const avg = ratings.reduce((a, r) => a + r, 0) / ratings.length;
  return { avg: Math.round(avg * 10) / 10, count: ratings.length };
}

/** A driver may rate a confirmed booking once it has ended, and only once. Keep in sync with review_booking() in SQL. */
export function canReview(b: { status: string; end: Date; myRating: number | null }, now = new Date()): boolean {
  return b.status === "confirmed" && b.end <= now && b.myRating == null;
}

export const isValidRating = (r: number) => Number.isInteger(r) && r >= 1 && r <= 5;

export function formatRating(r: Rating): string {
  return `★ ${r.avg.toLocaleString("he-IL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} (${r.count})`;
}
