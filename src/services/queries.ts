import { keepPreviousData, queryOptions, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import type { Trip } from '@/data/types';
import {
  getCompany,
  getLegalDocument,
  getOrganiser,
  getSupportTicket,
  getTrip,
  getTripReviews,
  listDepartureTravellers,
  listCities,
  listFaqs,
  listLegalDocuments,
  listSupportTickets,
  listTrips,
  type TripFilters,
} from '@/services/api';

export const tripKeys = {
  all: ['trips'] as const,
  lists: ['trips', 'list'] as const,
  list: (filters: TripFilters) => ['trips', 'list', filters] as const,
  detail: (id: string) => ['trips', 'detail', id] as const,
  reviews: (id: string) => ['trips', 'reviews', id] as const,
};

/** Published trips matching the filters. Keeps showing the last results while new ones load. */
export function useTrips(filters: TripFilters = {}) {
  return useQuery({
    queryKey: tripKeys.list(filters),
    queryFn: ({ signal }) => listTrips(filters, signal),
    placeholderData: keepPreviousData,
  });
}

function findCachedTrip(queryClient: QueryClient, id: string) {
  for (const [, trips] of queryClient.getQueriesData<Trip[]>({ queryKey: tripKeys.lists })) {
    const trip = trips?.find((t) => t.id === id);
    if (trip) return trip;
  }
  return undefined;
}

/** One trip; shows the copy from a list straight away while the fresh one loads. */
export function useTrip(id: string) {
  const queryClient = useQueryClient();
  return useQuery<Trip>({
    queryKey: tripKeys.detail(id),
    queryFn: ({ signal }) => getTrip(id, signal),
    placeholderData: () => findCachedTrip(queryClient, id),
    enabled: !!id,
  });
}

/** Star breakdown and the newest reviews for a trip. */
export function useTripReviews(id: string) {
  return useQuery({
    queryKey: tripKeys.reviews(id),
    queryFn: ({ signal }) => getTripReviews(id, signal),
    enabled: !!id,
  });
}

export function useOrganiser(id: string) {
  return useQuery({
    queryKey: ['organisers', id],
    queryFn: ({ signal }) => getOrganiser(id, signal),
    enabled: !!id,
  });
}

/** Pickup cities with bookable trips. Changes rarely. */
export function useCities() {
  return useQuery({ queryKey: ['cities'], queryFn: ({ signal }) => listCities(signal), staleTime: 10 * 60_000 });
}

/* ── App content: changes rarely, so it's reused for half an hour ── */

const CONTENT_STALE = 30 * 60_000;

/** Company details (brand, legal name, support contacts). Fetched once at launch. */
export const companyQuery = queryOptions({
  queryKey: ['company'],
  queryFn: ({ signal }) => getCompany(signal),
  staleTime: CONTENT_STALE,
});

export function useCompany() {
  return useQuery(companyQuery);
}

export function useLegalDocuments() {
  return useQuery({ queryKey: ['legal'], queryFn: ({ signal }) => listLegalDocuments(signal), staleTime: CONTENT_STALE });
}

export function useLegalDocument(slug: string) {
  return useQuery({
    queryKey: ['legal', slug],
    queryFn: ({ signal }) => getLegalDocument(slug, signal),
    staleTime: CONTENT_STALE,
    enabled: !!slug,
  });
}

export function useFaqs() {
  return useQuery({ queryKey: ['faqs'], queryFn: ({ signal }) => listFaqs(signal), staleTime: CONTENT_STALE });
}

/**
 * Who's going on a departure. Keyed by the viewer too: the list marks "you", and it must not
 * carry over to someone else who signs in on the same phone.
 */
export function useDepartureTravellers(departureId: string | undefined, viewerId: string | undefined) {
  return useQuery({
    queryKey: ['departures', departureId, 'travellers', viewerId],
    queryFn: ({ signal }) => listDepartureTravellers(departureId!, signal),
    enabled: !!departureId && !!viewerId,
    staleTime: 60_000,
  });
}

/** The traveller's help requests, newest first. */
export const supportKeys = {
  all: ['support'] as const,
  detail: (id: string) => ['support', id] as const,
};

export function useSupportTickets(enabled = true) {
  return useQuery({ queryKey: supportKeys.all, queryFn: listSupportTickets, enabled });
}

export function useSupportTicket(id: string) {
  return useQuery({ queryKey: supportKeys.detail(id), queryFn: () => getSupportTicket(id), enabled: !!id, refetchInterval: 30_000 });
}
