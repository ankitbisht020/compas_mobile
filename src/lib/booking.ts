import type { Booking } from '@/data/types';
import { dayMonth, parseDate } from '@/lib/format';

/** Everything the booking screens show, from the booking the API returned. */
export function describeBooking(booking: Booking) {
  const { summary } = booking;
  return {
    trip: booking.trip,
    organiser: booking.trip.organiser,
    start: parseDate(booking.departure.start),
    end: parseDate(booking.departure.end),
    paid: summary.paid,
    balance: summary.balance,
    dueDate: parseDate(summary.balanceDueDate),
    /** null when the booking is non-refundable. */
    noRefundFrom: summary.noRefundFrom ? dayMonth(parseDate(summary.noRefundFrom)) : null,
    refundable: booking.cancellation.refundable,
    refundPercent: summary.refundPercentNow,
    refundIfCancelled: summary.refundIfCancelledNow,
    isPast: summary.isPast,
  };
}

export type BookingView = ReturnType<typeof describeBooking>;
