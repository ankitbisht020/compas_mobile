/**
 * Booking money rules from the Traveller app designs (the API enforces the same rules in
 * backend/src/domain/pricing.ts; these are for showing prices before anything is booked):
 * - Pay 30% now (rounded to ₹100 per seat) to hold seats, balance due 7 days before departure.
 * - Prices include 5% GST.
 * - Refund tiers: 90% until 30 days out, 70% until 15 days out, 25% until 7 days out, then 0%.
 *   The tier is applied to the amount paid so far. If the organiser cancels, 100% back.
 */
import type { RefundRules } from '@/data/types';
import { addDays, dayMonth, parseDate, startOfToday } from '@/lib/format';

export const DEPOSIT_RATE = 0.3;
export const GST_RATE = 0.05;
export const BALANCE_DAYS_BEFORE = 7;
/** Seats are held this long on the Review and pay screen. */
export const HOLD_SECONDS = 10 * 60;

export function depositPerSeat(price: number) {
  return Math.round((price * DEPOSIT_RATE) / 100) * 100;
}

export function gstIncluded(total: number) {
  return Math.round((total * GST_RATE) / (1 + GST_RATE));
}

export function balanceDueDate(departureIso: string) {
  return addDays(parseDate(departureIso), -BALANCE_DAYS_BEFORE);
}

/** A deposit is only offered while the balance isn't due yet; after that, pay in full. */
export function depositAllowed(departureIso: string) {
  return startOfToday() < balanceDueDate(departureIso);
}

export type RefundTier = {
  percent: number;
  /** Last day this tier applies (inclusive); null for the final 0% tier. */
  until: Date | null;
  label: string;
};

/**
 * Refunds when the traveller cancels: `percent` of the amount paid, if they cancel up to
 * `daysBefore` days before departure (inclusive). Closer than the last step: no refund.
 */
export const REFUND_SCHEDULE = [
  { percent: 90, daysBefore: 30 },
  { percent: 70, daysBefore: 15 },
  { percent: 25, daysBefore: BALANCE_DAYS_BEFORE },
] as const;

/** The rules most trips use; a trip's own rules come with it from the API. */
export const STANDARD_REFUND_RULES: RefundRules = {
  refundable: true,
  tiers: REFUND_SCHEDULE.map(({ daysBefore, percent }) => ({ daysBefore, percent })),
};

export function refundTiers(departureIso: string, rules: RefundRules = STANDARD_REFUND_RULES): RefundTier[] {
  const start = parseDate(departureIso);
  const steps = rules.refundable ? rules.tiers : [];
  const tiers: RefundTier[] = steps.map((step, i) => {
    const until = addDays(start, -step.daysBefore);
    return { percent: step.percent, until, label: `${i === 0 ? 'until' : 'to'} ${dayMonth(until)}` };
  });
  const last = steps.at(-1);
  return [
    ...tiers,
    { percent: 0, until: null, label: last ? `from ${dayMonth(addDays(start, -last.daysBefore + 1))}` : 'any time' },
  ];
}

/** The tier that applies if the traveller cancels on `on` (defaults to today). */
export function currentRefundTier(departureIso: string, rules?: RefundRules, on: Date = startOfToday()) {
  const tiers = refundTiers(departureIso, rules);
  return tiers.find((tier) => tier.until && on <= tier.until) ?? tiers[tiers.length - 1]!;
}

/** First day with no refund, "12 Dec"; null for a non-refundable trip. */
export function noRefundFrom(departureIso: string, rules: RefundRules = STANDARD_REFUND_RULES) {
  const last = rules.refundable ? rules.tiers.at(-1) : undefined;
  return last ? dayMonth(addDays(parseDate(departureIso), -last.daysBefore + 1)) : null;
}

export function quote(price: number, seats: number, mode: 'deposit' | 'full') {
  const total = price * seats;
  const deposit = depositPerSeat(price) * seats;
  const payNow = mode === 'deposit' ? deposit : total;
  return { total, deposit, payNow, balance: total - payNow, gst: gstIncluded(total) };
}
