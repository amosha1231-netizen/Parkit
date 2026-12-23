// In-memory store used when Supabase is not configured, so the app runs with no setup.
// Data resets when the server restarts.
import { quote } from "../pricing";
import { covers, extensionWindows, freeWindows, presetWindows, type Preset } from "../time";
import { NEIGHBORHOODS, publicPin } from "../neighborhoods";
import { canReview, isValidRating, summarize } from "../reviews";
import type { Booking, HostBooking, NewSpotInput, Spot, SpotWithAvailability, Window } from "../types";
import { CANCEL_CUTOFF_MS, RepoError, type Repo } from "./types";

const DEMO_USER = { id: "demo-driver", email: "demo@parkit.local" };

interface StoredBooking {
  id: string;
  spotId: string;
  driverId: string;
  start: Date;
  end: Date;
  plate: string;
  priceAgorot: number;
  feeAgorot: number;
  status: "confirmed" | "cancelled";
}

interface StoredReview {
  bookingId: string;
  spotId: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
}

interface Store {
  spots: Spot[];
  reviews: StoredReview[];
  secrets: Map<string, { address: string; accessInstructions: string }>;
  availability: Map<string, Window[]>;
  bookings: StoredBooking[];
}

function seed(): Store {
  const now = new Date();
  const rows: [string, string, Spot["spotType"], Spot["access"], boolean, number, number, Preset, string | null][] = [
    ["הצפון הישן", "ארלוזורוב 112", "covered", "app", false, 1000, 6000, "weekdays", "חניה רחבה, מתאימה גם לרכב משפחתי."],
    ["לב העיר", "רוטשילד 45", "underground", "app", true, 1400, 7500, "always", "אני בחו״ל, החניה פנויה כל הזמן."],
    ["פלורנטין", "ויטל 8", "open", "code", false, 800, 4500, "nights", null],
    ["יפו", "שדרות ירושלים 3", "open", "open", false, 1200, 5500, "weekend", "חמש דקות הליכה מבלומפילד."],
    ["בבלי", "בבלי 14", "covered", "app", true, 1100, 6500, "nights", "קרוב לפארק הירקון, טוב להופעות."],
    ["רמת אביב", "איינשטיין 30", "underground", "app", false, 700, 4000, "weekdays", null],
    ["מונטיפיורי (ליד איכילוב)", "ויצמן 20", "covered", "code", false, 1300, 7000, "weekdays", "שלוש דקות מאיכילוב."],
    ["נווה צדק", "שבזי 50", "open", "open", false, 1500, 8000, "weekend", null],
  ];
  const store: Store = { spots: [], reviews: [], secrets: new Map(), availability: new Map(), bookings: [] };
  rows.forEach(([hood, address, spotType, access, hasEv, hour, day, preset, description], i) => {
    const id = `demo-${i + 1}`;
    const [lat, lng] = NEIGHBORHOODS[hood];
    store.spots.push({ id, ownerId: `host-${i + 1}`, neighborhood: hood, lat, lng, spotType, access, hasEv, priceHourAgorot: hour, priceDayAgorot: day, description, active: true, schedule: preset, rating: null });
    store.secrets.set(id, { address: `${address}, תל אביב`, accessInstructions: access === "code" ? "קוד לשער: 4821#. חניה מספר 7." : "" });
    store.availability.set(id, presetWindows(preset, now));
  });
  // One spot belongs to the demo user, with a booking from another driver, so the host screens have something to show.
  const mine = store.spots[5];
  mine.ownerId = DEMO_USER.id;
  const w = store.availability.get(mine.id)?.[1];
  if (w) {
    const start = w.start;
    const end = new Date(start.getTime() + 3 * 3600000);
    const q = quote(mine.priceHourAgorot, mine.priceDayAgorot, start, end);
    store.bookings.push({ id: "b-seed", spotId: mine.id, driverId: "driver-2", start, end, plate: "12-345-67", priceAgorot: q.price, feeAgorot: q.fee, status: "confirmed" });
  }
  // A few reviews from earlier drivers, and one finished booking the demo user can still rate.
  const seedReviews: [number, number, string | null][] = [
    [0, 5, "נכנסתי בלי בעיה, חניה רחבה."], [0, 4, null], [1, 5, "השער נפתח מהטלפון תוך שנייה."],
    [2, 4, "קצת צפוף אבל במחיר מעולה."], [4, 5, null], [4, 5, "מושלם להופעה בפארק."],
  ];
  seedReviews.forEach(([i, rating, comment], n) =>
    store.reviews.push({ bookingId: `seed-r${n}`, spotId: store.spots[i].id, rating, comment, createdAt: new Date(now.getTime() - (n + 2) * 86400000) }),
  );
  const pastSpot = store.spots[1];
  const pastStart = new Date(now.getTime() - 3 * 86400000);
  const pastEnd = new Date(pastStart.getTime() + 4 * 3600000);
  const pq = quote(pastSpot.priceHourAgorot, pastSpot.priceDayAgorot, pastStart, pastEnd);
  store.bookings.push({ id: "b-past", spotId: pastSpot.id, driverId: DEMO_USER.id, start: pastStart, end: pastEnd, plate: "12-345-67", priceAgorot: pq.price, feeAgorot: pq.fee, status: "confirmed" });
  return store;
}

const g = globalThis as unknown as { __parkitDemo?: Store };
const store = (g.__parkitDemo ??= seed());

function withFree(s: Spot): SpotWithAvailability {
  const busy = store.bookings.filter((b) => b.spotId === s.id && b.status === "confirmed");
  const rating = summarize(store.reviews.filter((r) => r.spotId === s.id).map((r) => r.rating));
  return { ...s, rating, free: freeWindows(store.availability.get(s.id) ?? [], busy, new Date()) };
}

function ownSpot(id: string): Spot {
  const s = store.spots.find((x) => x.id === id);
  if (!s) throw new RepoError("spot_not_found");
  if (s.ownerId !== DEMO_USER.id) throw new RepoError("not_owner");
  return s;
}

export const demoRepo: Repo = {
  mode: "demo",
  async currentUser() {
    return DEMO_USER;
  },
  async listSpots() {
    return store.spots.filter((s) => s.active).map(withFree).filter((s) => s.free.length > 0);
  },
  async getSpot(id) {
    const s = store.spots.find((x) => x.id === id);
    return s && (s.active || s.ownerId === DEMO_USER.id) ? withFree(s) : null;
  },
  async mySpots() {
    return store.spots.filter((s) => s.ownerId === DEMO_USER.id).map(withFree);
  },
  async createSpot(input: NewSpotInput) {
    const id = `spot-${Date.now()}`;
    const [lat, lng] = publicPin(input.neighborhood);
    store.spots.push({
      id, ownerId: DEMO_USER.id, neighborhood: input.neighborhood, lat, lng,
      spotType: input.spotType, access: input.access, hasEv: input.hasEv,
      priceHourAgorot: input.priceHourAgorot, priceDayAgorot: input.priceDayAgorot,
      description: input.description || null, active: true, schedule: input.schedule, rating: null,
    });
    store.secrets.set(id, { address: input.address, accessInstructions: input.accessInstructions });
    store.availability.set(id, input.windows);
    return id;
  },
  async book(spotId, start, end, plate) {
    if (end <= start || start.getTime() < Date.now() - 15 * 60000) throw new RepoError("invalid_period");
    const s = store.spots.find((x) => x.id === spotId && x.active);
    if (!s) throw new RepoError("spot_not_found");
    if (s.ownerId === DEMO_USER.id) throw new RepoError("own_spot");
    if (!covers(store.availability.get(spotId) ?? [], start, end)) throw new RepoError("not_available");
    const clash = store.bookings.some((b) => b.spotId === spotId && b.status === "confirmed" && b.start < end && b.end > start);
    if (clash) throw new RepoError("already_booked");
    const q = quote(s.priceHourAgorot, s.priceDayAgorot, start, end);
    const id = `b-${Date.now()}`;
    store.bookings.push({ id, spotId, driverId: DEMO_USER.id, start, end, plate, priceAgorot: q.price, feeAgorot: q.fee, status: "confirmed" });
    return id;
  },
  async myBookings() {
    return store.bookings
      .filter((b) => b.driverId === DEMO_USER.id)
      .sort((a, b) => b.start.getTime() - a.start.getTime())
      .map((b): Booking => {
        const s = store.spots.find((x) => x.id === b.spotId)!;
        const secret = store.secrets.get(b.spotId);
        const visible = b.status === "confirmed" && b.end.getTime() > Date.now() - 3600000;
        return {
          id: b.id, spotId: b.spotId, start: b.start, end: b.end, plate: b.plate,
          priceAgorot: b.priceAgorot, feeAgorot: b.feeAgorot, status: b.status,
          neighborhood: s.neighborhood, access: s.access,
          address: visible ? secret?.address ?? null : null,
          accessInstructions: visible ? secret?.accessInstructions || null : null,
          myRating: store.reviews.find((r) => r.bookingId === b.id)?.rating ?? null,
        };
      });
  },
  async cancelBooking(id) {
    const b = store.bookings.find((x) => x.id === id && x.driverId === DEMO_USER.id && x.status === "confirmed");
    if (!b) throw new RepoError("booking_not_found");
    if (b.start.getTime() - Date.now() < CANCEL_CUTOFF_MS) throw new RepoError("too_late_to_cancel");
    b.status = "cancelled";
  },
  async hostBookings() {
    const mine = new Map(store.spots.filter((s) => s.ownerId === DEMO_USER.id).map((s) => [s.id, s]));
    return store.bookings
      .filter((b) => mine.has(b.spotId))
      .sort((a, b) => b.start.getTime() - a.start.getTime())
      .map((b): HostBooking => ({
        id: b.id, spotId: b.spotId, neighborhood: mine.get(b.spotId)!.neighborhood,
        start: b.start, end: b.end, plate: b.plate, priceAgorot: b.priceAgorot, status: b.status,
      }));
  },
  async setSpotActive(id, active) {
    ownSpot(id).active = active;
  },
  async extendAvailability(id, preset) {
    ownSpot(id).schedule = preset;
    const existing = store.availability.get(id) ?? [];
    store.availability.set(id, [...existing, ...extensionWindows(preset, existing, new Date())]);
  },
  async ownSpot(id) {
    const s = store.spots.find((x) => x.id === id && x.ownerId === DEMO_USER.id);
    if (!s) return null;
    const secret = store.secrets.get(id);
    return { ...withFree(s), address: secret?.address ?? "", accessInstructions: secret?.accessInstructions || null };
  },
  async updateSpot(id, patch) {
    const s = ownSpot(id);
    Object.assign(s, {
      priceHourAgorot: patch.priceHourAgorot, priceDayAgorot: patch.priceDayAgorot,
      description: patch.description || null, hasEv: patch.hasEv,
    });
    const secret = store.secrets.get(id);
    if (secret) secret.accessInstructions = patch.accessInstructions;
  },
  async reviews(spotId) {
    return store.reviews
      .filter((r) => r.spotId === spotId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 20)
      .map(({ rating, comment, createdAt }) => ({ rating, comment, createdAt }));
  },
  async reviewBooking(bookingId, rating, comment) {
    if (!isValidRating(rating)) throw new RepoError("invalid_rating");
    const b = store.bookings.find((x) => x.id === bookingId && x.driverId === DEMO_USER.id && x.status === "confirmed");
    if (!b) throw new RepoError("booking_not_found");
    const myRating = store.reviews.find((r) => r.bookingId === bookingId)?.rating ?? null;
    if (myRating != null) throw new RepoError("already_reviewed");
    if (!canReview({ ...b, myRating })) throw new RepoError("not_finished");
    store.reviews.push({ bookingId, spotId: b.spotId, rating, comment: comment || null, createdAt: new Date() });
  },
  async deleteAccount() {
    // The demo user is built in and comes back on every start, so there is nothing to delete.
    throw new RepoError("demo_mode");
  },
};
