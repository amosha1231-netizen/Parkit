import type { Preset } from "../time";
import type { Booking, HostBooking, NewSpotInput, OwnSpot, Review, SpotUpdate, SpotWithAvailability } from "../types";

export type BookingErrorCode =
  | "not_authenticated"
  | "invalid_period"
  | "spot_not_found"
  | "own_spot"
  | "not_available"
  | "already_booked"
  | "too_late_to_cancel"
  | "booking_not_found"
  | "not_owner"
  | "not_finished"
  | "already_reviewed"
  | "invalid_rating"
  | "has_upcoming_bookings"
  | "demo_mode";

export class RepoError extends Error {
  constructor(public code: BookingErrorCode | string) {
    super(code);
  }
}

export const ERROR_TEXT: Record<BookingErrorCode, string> = {
  not_authenticated: "צריך להתחבר כדי להזמין.",
  invalid_period: "שעת הסיום חייבת להיות אחרי שעת ההתחלה, ולא בעבר.",
  spot_not_found: "החניה כבר לא מפורסמת.",
  own_spot: "אי אפשר להזמין חניה שלך.",
  not_available: "החניה לא פנויה בכל הטווח שבחרת. בחרו זמן בתוך אחד מחלונות הזמינות.",
  already_booked: "מישהו הזמין את החניה בזמן הזה ממש עכשיו. נסו טווח אחר.",
  too_late_to_cancel: "אפשר לבטל רק עד שעה לפני תחילת ההזמנה.",
  booking_not_found: "ההזמנה לא נמצאה או שכבר בוטלה.",
  not_owner: "רק בעל החניה יכול לשנות אותה.",
  not_finished: "אפשר לדרג רק אחרי שההזמנה הסתיימה.",
  already_reviewed: "כבר דירגתם את ההזמנה הזו. תודה!",
  invalid_rating: "בחרו דירוג בין 1 ל-5 כוכבים.",
  has_upcoming_bookings: "יש הזמנות פעילות או עתידיות (שלכם או על החניות שלכם). בטלו אותן או חכו שיסתיימו, ואז נסו שוב.",
  demo_mode: "במצב הדגמה אין חשבון אמיתי למחוק.",
};

/** Drivers can cancel up to this long before the booking starts. Keep in sync with cancel_booking() in SQL. */
export const CANCEL_CUTOFF_MS = 3600000;

export interface User {
  id: string;
  email: string | null;
}

export interface Repo {
  mode: "demo" | "supabase";
  currentUser(): Promise<User | null>;
  listSpots(): Promise<SpotWithAvailability[]>;
  getSpot(id: string): Promise<SpotWithAvailability | null>;
  mySpots(): Promise<SpotWithAvailability[]>;
  createSpot(input: NewSpotInput): Promise<string>;
  book(spotId: string, start: Date, end: Date, plate: string): Promise<string>;
  myBookings(): Promise<Booking[]>;
  cancelBooking(id: string): Promise<void>;
  /** Bookings drivers made on the current user's spots, newest first. */
  hostBookings(): Promise<HostBooking[]>;
  setSpotActive(id: string, active: boolean): Promise<void>;
  /** Adds two more weeks of the given pattern after the spot's last availability window. */
  extendAvailability(id: string, preset: Preset): Promise<void>;
  /** One of the current user's spots with its private details, or null if it is not theirs. */
  ownSpot(id: string): Promise<OwnSpot | null>;
  updateSpot(id: string, patch: SpotUpdate): Promise<void>;
  /** Newest reviews of a spot. Reviewer identity is never exposed. */
  reviews(spotId: string): Promise<Review[]>;
  /** Driver rates a booking that has ended. One review per booking. */
  reviewBooking(bookingId: string, rating: number, comment: string): Promise<void>;
  /** Deletes the signed-in user and all their data. Fails with has_upcoming_bookings while a booking is still ahead. */
  deleteAccount(): Promise<void>;
}
