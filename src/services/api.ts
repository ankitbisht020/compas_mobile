/**
 * Compass API endpoints. See backend/README.md for the full contract.
 */
import { File as ExpoFile } from 'expo-file-system';
import { Platform } from 'react-native';

import type {
  Booking,
  Category,
  City,
  Company,
  DepartureTraveller,
  FaqGroup,
  Gender,
  LegalDocument,
  LegalSummary,
  Me,
  OrganiserProfile,
  PaymentOrder,
  PrivateRequest,
  ReviewPage,
  SavedTraveller,
  SeatHold,
  SupportThread,
  SupportTicket,
  SupportTopic,
  Traveller,
  Trip,
  User,
} from '@/data/types';
import { request, type Tokens } from '@/services/http';

export { ApiError, errorMessage } from '@/services/http';

/* ── Sign-in ── */

export type OtpSent = { resendAfterSeconds: number; expiresInSeconds: number; devCode?: string };

export function requestOtp(phone: string, channel: 'sms' | 'whatsapp' = 'sms') {
  return request<OtpSent>('/v1/auth/otp', { method: 'POST', body: { phone, channel } });
}

export type VerifyResult = Tokens & { isNew: boolean; user: User };

export function verifyOtp(phone: string, code: string) {
  return request<VerifyResult>('/v1/auth/verify', { method: 'POST', body: { phone, code } });
}

export function logout(refreshToken: string) {
  return request<void>('/v1/auth/logout', { method: 'POST', body: { refreshToken } });
}

/* ── Me ── */

export function getMe() {
  return request<Me>('/v1/me');
}

export type ProfileUpdate = Partial<{
  name: string;
  email: string;
  gender: Gender;
  /** "YYYY-MM-DD" */
  dob: string;
  city: string;
  emergencyName: string;
  emergencyPhone: string;
  whatsappOptIn: boolean;
}>;

export async function updateProfile(update: ProfileUpdate) {
  return (await request<{ user: User }>('/v1/me', { method: 'PATCH', body: update })).user;
}

/** A photo chosen with expo-image-picker. `file` is set on web only. */
export type PickedPhoto = { uri: string; mimeType?: string | null; fileName?: string | null; file?: File };

/** Uploads a new profile picture; the server crops it square and strips location data. */
export async function uploadAvatar(photo: PickedPhoto) {
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('photo', photo.file ?? (await (await fetch(photo.uri)).blob()), photo.fileName ?? 'photo.jpg');
  } else {
    // Expo's fetch (the app's global fetch in this SDK) can't send React Native's `{ uri, name, type }` file
    // references: it throws before the request leaves the phone. An expo-file-system File works: it gives
    // the bytes, the file name and the MIME type.
    form.append('photo', new ExpoFile(photo.uri) as unknown as Blob);
  }
  return (await request<{ user: User }>('/v1/me/avatar', { method: 'PUT', body: form })).user;
}

export async function removeAvatar() {
  return (await request<{ user: User }>('/v1/me/avatar', { method: 'DELETE' })).user;
}

/** Wipes the traveller's personal data and ends every session. Refused while a trip is upcoming. */
export function deleteAccount() {
  return request<void>('/v1/me', { method: 'DELETE' });
}

export function saveTrip(tripId: string) {
  return request<void>(`/v1/me/saved/${encodeURIComponent(tripId)}`, { method: 'PUT' });
}

export function unsaveTrip(tripId: string) {
  return request<void>(`/v1/me/saved/${encodeURIComponent(tripId)}`, { method: 'DELETE' });
}

export async function createRequest(input: { organiserId: string; title: string; dates: string; groupSize: number; notes?: string }) {
  return (await request<{ request: PrivateRequest }>('/v1/me/requests', { method: 'POST', body: input })).request;
}

export type TravellerInput = Omit<SavedTraveller, 'id'>;

export async function addTraveller(input: TravellerInput) {
  return (await request<{ traveller: SavedTraveller }>('/v1/me/travellers', { method: 'POST', body: input })).traveller;
}

export async function updateTraveller(id: string, input: TravellerInput) {
  return (await request<{ traveller: SavedTraveller }>(`/v1/me/travellers/${id}`, { method: 'PUT', body: input })).traveller;
}

export function removeTraveller(id: string) {
  return request<void>(`/v1/me/travellers/${id}`, { method: 'DELETE' });
}

/* ── Catalogue ── */

export type TripSort = 'recommended' | 'soonest' | 'price_low' | 'price_high' | 'rating';

export type TripFilters = {
  q?: string;
  categories?: Category[];
  maxPrice?: number;
  /** Pickup city */
  from?: string;
  sort?: TripSort;
};

export async function listTrips(filters: TripFilters = {}, signal?: AbortSignal) {
  const res = await request<{ trips: Trip[] }>('/v1/trips', {
    signal,
    query: {
      q: filters.q?.trim(),
      category: filters.categories?.join(','),
      maxPrice: filters.maxPrice,
      from: filters.from,
      sort: filters.sort,
    },
  });
  return res.trips;
}

export async function getTrip(id: string, signal?: AbortSignal) {
  return (await request<{ trip: Trip }>(`/v1/trips/${encodeURIComponent(id)}`, { signal })).trip;
}

export async function getTripReviews(id: string, signal?: AbortSignal) {
  return request<ReviewPage>(`/v1/trips/${encodeURIComponent(id)}/reviews`, { signal });
}

export async function getOrganiser(id: string, signal?: AbortSignal) {
  return (await request<{ organiser: OrganiserProfile }>(`/v1/organisers/${encodeURIComponent(id)}`, { signal })).organiser;
}

export async function listCities(signal?: AbortSignal) {
  return (await request<{ cities: City[] }>('/v1/cities', { signal })).cities;
}

/* ── App content ── */

export async function getCompany(signal?: AbortSignal) {
  return (await request<{ company: Company }>('/v1/company', { signal })).company;
}

export async function listLegalDocuments(signal?: AbortSignal) {
  return (await request<{ documents: LegalSummary[] }>('/v1/legal', { signal })).documents;
}

export async function getLegalDocument(slug: string, signal?: AbortSignal) {
  return (await request<{ document: LegalDocument }>(`/v1/legal/${encodeURIComponent(slug)}`, { signal })).document;
}

export async function listFaqs(signal?: AbortSignal) {
  return (await request<{ groups: FaqGroup[] }>('/v1/faqs', { signal })).groups;
}

/* ── Booking ── */

export async function holdSeats(departureId: string, seats: number) {
  return (await request<{ hold: SeatHold }>('/v1/holds', { method: 'POST', body: { departureId, seats } })).hold;
}

export function releaseHold(holdId: string) {
  return request<void>(`/v1/holds/${holdId}`, { method: 'DELETE' });
}

export function createBooking(input: { holdId: string; payMode: 'deposit' | 'full'; travellers: Traveller[] }) {
  return request<{ booking: Booking; payment: PaymentOrder }>('/v1/bookings', { method: 'POST', body: input });
}

/** A payment order for whatever is due on the booking (the balance, or a retry). */
export async function startPayment(bookingId: string) {
  return (await request<{ payment: PaymentOrder }>(`/v1/bookings/${bookingId}/payments`, { method: 'POST' })).payment;
}

export async function confirmPayment(paymentId: string, payload: unknown) {
  return (await request<{ booking: Booking }>(`/v1/payments/${paymentId}/confirm`, { method: 'POST', body: { payload } })).booking;
}

export async function reviewBooking(bookingId: string, input: { rating: number; body?: string }) {
  return (await request<{ booking: Booking }>(`/v1/bookings/${bookingId}/review`, { method: 'POST', body: input })).booking;
}

/** Asks Compass to cancel; nothing is cancelled or refunded until the team approves it. */
export async function requestCancellation(bookingId: string, reason?: string) {
  return (await request<{ booking: Booking }>(`/v1/bookings/${bookingId}/cancel`, { method: 'POST', body: { reason } })).booking;
}

/** Takes back a cancellation request Compass hasn't decided yet. */
export async function withdrawCancellation(bookingId: string) {
  return (await request<{ booking: Booking }>(`/v1/bookings/${bookingId}/cancel`, { method: 'DELETE' })).booking;
}

/** Who's on a departure's confirmed bookings. Needs sign-in. */
export async function listDepartureTravellers(departureId: string, signal?: AbortSignal) {
  return (
    await request<{ travellers: DepartureTraveller[] }>(`/v1/departures/${encodeURIComponent(departureId)}/travellers`, { signal })
  ).travellers;
}

/* ── Help requests ── */

export async function listSupportTickets() {
  return (await request<{ tickets: SupportTicket[] }>('/v1/me/support')).tickets;
}

export async function getSupportTicket(id: string) {
  return (await request<{ ticket: SupportThread }>(`/v1/me/support/${encodeURIComponent(id)}`)).ticket;
}

export async function createSupportTicket(input: { topic: SupportTopic; subject: string; message: string; bookingId?: string }) {
  return (await request<{ ticket: SupportThread }>('/v1/me/support', { method: 'POST', body: input })).ticket;
}

export async function replyToSupportTicket(id: string, body: string) {
  return (await request<{ ticket: SupportThread }>(`/v1/me/support/${encodeURIComponent(id)}/messages`, { method: 'POST', body: { body } })).ticket;
}
