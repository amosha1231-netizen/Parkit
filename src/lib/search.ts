import { quote } from "./pricing.ts";
import { covers } from "./time.ts";
import type { SpotWithAvailability, Window } from "./types";

/** Spots free for the whole requested period, each with the total the driver would pay. */
export function spotsForPeriod(spots: SpotWithAvailability[], period: Window) {
  return spots
    .filter((s) => covers(s.free, period.start, period.end))
    .map((s) => ({ spot: s, total: quote(s.priceHourAgorot, s.priceDayAgorot, period.start, period.end).total }));
}

/**
 * Reads ?start=&end= (ISO) from a link, as passed from the search on the map page.
 * Returns null unless both are valid, in order, and the period is not already over.
 */
export function periodFromParams(start: string | undefined, end: string | undefined, now = new Date()): Window | null {
  if (!start || !end) return null;
  const s = new Date(start);
  const e = new Date(end);
  if (isNaN(s.getTime()) || isNaN(e.getTime()) || e <= s || e <= now) return null;
  return { start: s, end: e };
}
