import type { Departure, Trip } from '@/data/types';
import { addDays, parseDate, startOfToday } from '@/lib/format';

export function departureEnd(trip: Pick<Trip, 'days'>, departure: Departure) {
  return addDays(parseDate(departure.start), trip.days - 1);
}

/** Departures that haven't left yet, soonest first (the API already sends only these). */
export function upcomingDepartures(trip: Trip) {
  const today = startOfToday();
  return trip.departures
    .filter((d) => parseDate(d.start) >= today)
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Soonest departure that still has seats, falling back to the soonest one. */
export function nextDeparture(trip: Trip) {
  const upcoming = upcomingDepartures(trip);
  return upcoming.find((d) => d.seatsLeft > 0) ?? upcoming[0];
}
