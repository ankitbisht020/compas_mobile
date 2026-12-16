/**
 * Shapes returned by the Compass API (backend/src/services/*). Dates are "YYYY-MM-DD" strings
 * in India time; money is whole rupees, GST included.
 */
import type { ArtPalette } from '@/components/mountain-art';

export type Category = 'trek' | 'weekend' | 'snow' | 'women' | 'backpack';

export type Organiser = {
  id: string;
  name: string;
  initials: string;
  tripsRun: number;
  since: number;
  verified: boolean;
  /** e.g. "Kasol, Himachal Pradesh" */
  basedIn?: string;
  about?: string;
};

/** Organiser profile with their bookable trips. */
export type OrganiserProfile = Organiser & {
  rating: number;
  reviewCount: number;
  trips: Trip[];
};

/** Image link from the API: relative ("/uploads/…", on the API server) or absolute (CDN). */
export type Photo = {
  url: string;
  caption?: string;
  /** Photographer and licence, e.g. "Jane Doe · CC BY-SA 4.0". */
  credit?: string;
};

export type Departure = {
  id: string;
  /** "YYYY-MM-DD" */
  start: string;
  /** Excludes seats other travellers are holding at checkout right now. */
  seatsLeft: number;
  /** Per person, GST included; departures of one trip can differ. */
  price: number;
  /** Seats on confirmed bookings. Who they are needs sign-in (`DepartureTraveller`). */
  going?: number;
};

/** Someone on a confirmed booking for a departure, as other signed-in travellers see them. */
export type DepartureTraveller = {
  id: string;
  /** First name and last initial, e.g. "Ananya N." */
  name: string;
  age: number;
  gender: Gender;
  /** Only account holders can have a photo; friends they booked for don't. */
  avatarUrl?: string;
  /** The signed-in traveller themself. */
  you: boolean;
  /** On the signed-in traveller's own booking. */
  withYou: boolean;
};

/**
 * Refund rules: cancel at least `daysBefore` days before departure and get `percent` of what
 * you paid back; later than the last tier, nothing. Most trips use the standard Compass rules.
 */
export type RefundRules = { refundable: boolean; tiers: { daysBefore: number; percent: number }[] };

export type Trip = {
  id: string;
  title: string;
  /** Used in "You're going to Kasol!" */
  destination: string;
  organiserId: string;
  organiser: Organiser;
  categories: Category[];
  typeLabel: string;
  difficulty: 'Easy' | 'Moderate' | 'Difficult';
  /** Average stars from reviews, one decimal place. */
  rating: number;
  /** 0 means the trip is new and has no rating yet. */
  reviewCount: number;
  /** Per person, GST included. */
  price: number;
  days: number;
  pickupCity: string;
  pickupPoint: string;
  pickupTime: string;
  maxGroup: number;
  trekKm?: number;
  /** Illustration shown when the trip has no photos. */
  palette: ArtPalette;
  /** First one is the cover. */
  photos: Photo[];
  /** Optional badge shown on cards, e.g. "Snow likely". */
  highlight?: string;
  itinerary: { title: string; body: string }[];
  included: string[];
  excluded: string[];
  /** Upcoming open departures, soonest first. */
  departures: Departure[];
  nights?: number;
  ageMin?: number;
  ageMax?: number;
  /** Refund rules for bookings made now. */
  cancellation: RefundRules;
};

export type Review = {
  id: string;
  /** "Priya N." */
  authorName: string;
  authorCity?: string;
  rating: number;
  body?: string;
  /** Departure the reviewer went on, "YYYY-MM-DD". */
  tripDate?: string;
  /** "YYYY-MM-DD" */
  date: string;
};

export type ReviewPage = {
  rating: number;
  reviewCount: number;
  stars: { stars: number; count: number }[];
  reviews: Review[];
};

export type City = { name: string; trips: number };

/* ── App content (company details, policies, help) ── */

export type Company = {
  brand: string;
  legalName: string;
  supportEmail: string;
  grievanceOfficer: string;
  grievanceEmail: string;
  /** WhatsApp support number with country code and no "+"; null when there isn't one. */
  whatsapp: string | null;
};

/** A paragraph, or a bullet list when it's an array. */
export type LegalBlock = string | string[];
export type LegalSection = { heading: string; blocks: LegalBlock[] };
export type LegalSummary = { slug: string; title: string; summary: string; version: number; effectiveFrom: string };
export type LegalDocument = LegalSummary & { sections: LegalSection[] };

export type Faq = { id: string; q: string; a: string; /** Policy slug to link to under the answer. */ policy?: string };
export type FaqGroup = { title: string; items: Faq[] };

export type Gender = 'Female' | 'Male' | 'Other';

/** Someone the traveller often books for. */
export type SavedTraveller = {
  id: string;
  name: string;
  gender: Gender;
  /** "YYYY-MM-DD" */
  dob: string;
  phone: string;
};

export type User = {
  id: string;
  /** Profile picture; undefined until the traveller adds one. */
  avatarUrl?: string;
  phone: string;
  name: string | null;
  email: string | null;
  gender: Gender | null;
  /** "YYYY-MM-DD" */
  dob: string | null;
  city: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
  whatsappOptIn: boolean;
  /** False until the "Your details" step is done. */
  profileComplete: boolean;
};

/** A user who finished sign-up: every profile field is filled in. */
export type Traveller = {
  name: string;
  age: number;
  gender: Gender;
  phone: string;
  isYou?: boolean;
};

export type PaymentMethod = 'UPI' | 'Card' | 'Netbanking';

export type Payment = {
  id: string;
  kind: 'deposit' | 'full' | 'balance';
  amount: number;
  method: PaymentMethod | null;
  /** "YYYY-MM-DD" */
  date: string;
};

export type BookingStatus = 'pending_payment' | 'confirmed' | 'cancelled' | 'expired';

export type Booking = {
  /** "CMP-24817" */
  id: string;
  status: BookingStatus;
  tripId: string;
  departureId: string;
  seats: number;
  pricePerSeat: number;
  total: number;
  payMode: 'deposit' | 'full';
  refund?: number;
  cancelledBy?: 'traveller' | 'organiser' | 'system';
  travellers: Traveller[];
  payments: Payment[];
  trip: {
    id: string;
    title: string;
    destination: string;
    days: number;
    palette: ArtPalette;
    /** Cover photo, if the trip has one. */
    photo?: string;
    pickupCity: string;
    pickupPoint: string;
    pickupTime: string;
    organiser: Pick<Organiser, 'id' | 'name' | 'initials'>;
  };
  departure: {
    id: string;
    start: string;
    end: string;
    /** From this day ("YYYY-MM-DD") the trip leader's details are shared. */
    leaderFrom: string;
    leader?: { name: string; phone: string };
    /** WhatsApp group for confirmed travellers, once the organiser adds it. */
    groupChatUrl?: string;
  };
  /** The traveller's review, once written. */
  review?: Review;
  /** The latest request to cancel, waiting for or decided by Compass. */
  cancellationRequest?: CancellationRequest;
  /** The refund rules this booking follows (the trip's when it was booked). */
  cancellation: RefundRules;
  /** Money figures worked out by the server, so the app never repeats the rules. */
  summary: {
    paid: number;
    balance: number;
    balanceDueDate: string;
    /** null when the booking is non-refundable. */
    noRefundFrom: string | null;
    refundPercentNow: number;
    refundIfCancelledNow: number;
    isPast: boolean;
    /** Trip finished and not reviewed yet. */
    canReview: boolean;
    /** Confirmed, not started, and no request already waiting. */
    canRequestCancellation: boolean;
  };
};

/**
 * Travellers ask to cancel; Compass makes the final call and sends the refund.
 * `refundQuote` is what the booking's rules gave on the day of the request.
 */
export type CancellationRequest = {
  id: string;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  reason?: string;
  /** ISO timestamp */
  requestedAt: string;
  paidAtRequest: number;
  refundPercent: number;
  refundQuote: number;
  /** What Compass approved. */
  refundAmount?: number;
  /** Compass's message to the traveller. */
  adminNote?: string;
  decidedAt?: string;
};

export const SUPPORT_TOPICS = [
  { id: 'booking', label: 'A booking' },
  { id: 'payment', label: 'Payment' },
  { id: 'refund', label: 'Refund or cancellation' },
  { id: 'trip', label: 'A trip or organiser' },
  { id: 'account', label: 'My account' },
  { id: 'other', label: 'Something else' },
] as const;
export type SupportTopic = (typeof SUPPORT_TOPICS)[number]['id'];

/** A help request ("HELP-1001") and its replies from the Compass team. */
export type SupportTicket = {
  id: string;
  topic: SupportTopic;
  subject: string;
  /** open: waiting for Compass · answered: Compass replied · closed */
  status: 'open' | 'answered' | 'closed';
  bookingId?: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: { body: string; fromStaff: boolean; at: string };
};

export type SupportThread = SupportTicket & {
  messages: { id: string; body: string; fromStaff: boolean; at: string }[];
};

export type PrivateRequest = {
  id: string;
  title: string;
  organiserId: string;
  organiser: { id: string; name: string };
  dates: string;
  groupSize: number;
  notes?: string;
  status: 'awaiting' | 'quote' | 'accepted' | 'declined';
  quotePerPerson?: number;
};

export type SeatHold = {
  id: string;
  departureId: string;
  seats: number;
  /** ISO timestamp */
  expiresAt: string;
  seatsLeft: number;
};

/** A payment order to complete in the gateway's checkout. */
export type PaymentOrder = {
  id: string;
  kind: Payment['kind'];
  amount: number;
  provider: string;
  orderId: string;
};

export type Me = {
  user: User;
  saved: string[];
  bookings: Booking[];
  requests: PrivateRequest[];
  travellers: SavedTraveller[];
};
