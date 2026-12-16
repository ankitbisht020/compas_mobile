/**
 * Session and the signed-in traveller's data.
 *
 * - The session (tokens) is saved on the device, so the app opens signed in.
 * - Profile, saved trips, bookings and requests come from `GET /v1/me` and are cached by
 *   TanStack Query under ['me']; screens read them through `useApp()`.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Booking, Gender, Me, SavedTraveller, User } from '@/data/types';
import { showAlert } from '@/lib/dialog';
import {
  deleteAccount as deleteAccountRequest,
  getMe,
  logout,
  saveTrip,
  unsaveTrip,
  updateProfile as updateProfileRequest,
  uploadAvatar,
  removeAvatar,
  type PickedPhoto,
  type ProfileUpdate,
  type VerifyResult,
} from '@/services/api';
import {
  clearTokens,
  currentRefreshToken,
  errorMessage,
  restoreTokens,
  saveTokens,
  setSessionExpiredHandler,
} from '@/services/http';
import { readItem, removeItem, writeItem } from '@/services/session-storage';
import { tripKeys } from '@/services/queries';

const ENTERED_KEY = 'compass.entered';
const CITY_KEY = 'compass.city';
/** Saved under CITY_KEY when the traveller picks "All cities", so we know they've already been asked. */
const ALL_CITIES = '*';
export const ME_KEY = ['me'] as const;

/** A traveller who finished sign-up: every profile field is filled in. */
export type Profile = User & {
  name: string;
  email: string;
  gender: Gender;
  dob: string;
  city: string;
  emergencyName: string;
  emergencyPhone: string;
};

type Status = 'restoring' | 'signed-out' | 'signed-in';

type AppValue = {
  /** False until the saved session (and the traveller's data) has loaded. */
  ready: boolean;
  /** True once the user has signed in or chosen "Explore trips first". */
  entered: boolean;
  /** Null for guests and for accounts that haven't finished "Your details". */
  user: Profile | null;
  saved: string[];
  bookings: Booking[];
  requests: Me['requests'];
  /** People the traveller often books for. */
  travellers: SavedTraveller[];
  /** Pickup city chosen on Explore; null shows trips from every city. Kept on the device. */
  city: string | null;
  /** False until the traveller has picked a city (or "All cities") once; Explore asks on first open. */
  cityChosen: boolean;
  setCity: (city: string | null) => void;
  exploreAsGuest: () => void;
  /** Stores the session from OTP verification and loads the traveller's data. */
  signIn: (result: VerifyResult) => Promise<void>;
  /** Reloads profile, bookings and requests (e.g. after "Your details"). */
  refreshMe: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Saves profile changes and updates the app with the result. */
  updateProfile: (update: ProfileUpdate) => Promise<void>;
  /** Uploads a new profile picture, or removes it when given null. */
  setAvatar: (photo: PickedPhoto | null) => Promise<void>;
  /** Deletes the account on the server, then signs out on this device. */
  deleteAccount: () => Promise<void>;
  toggleSaved: (tripId: string) => void;
  /** Puts a booking the API just returned into My trips, and refreshes seat counts. */
  upsertBooking: (booking: Booking) => void;
};

const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('restoring');
  const [entered, setEntered] = useState(false);
  const [city, setCityState] = useState<string | null>(null);
  const [cityChosen, setCityChosen] = useState(false);

  useEffect(() => {
    void (async () => {
      const [hasSession, enteredFlag, savedCity] = await Promise.all([
        restoreTokens(),
        readItem(ENTERED_KEY),
        readItem(CITY_KEY),
      ]);
      setCityState(savedCity && savedCity !== ALL_CITIES ? savedCity : null);
      setCityChosen(!!savedCity);
      setEntered(hasSession || enteredFlag === '1');
      setStatus(hasSession ? 'signed-in' : 'signed-out');
    })();
  }, []);

  const endSession = useCallback(() => {
    queryClient.removeQueries({ queryKey: ME_KEY });
    setStatus('signed-out');
  }, [queryClient]);

  useEffect(() => {
    setSessionExpiredHandler(endSession);
    return () => setSessionExpiredHandler(null);
  }, [endSession]);

  const me = useQuery({ queryKey: ME_KEY, queryFn: getMe, enabled: status === 'signed-in' });

  const setCity = useCallback((next: string | null) => {
    setCityState(next);
    setCityChosen(true);
    void writeItem(CITY_KEY, next ?? ALL_CITIES);
  }, []);

  const exploreAsGuest = useCallback(() => {
    setEntered(true);
    void writeItem(ENTERED_KEY, '1');
  }, []);

  const signIn = useCallback(
    async (result: VerifyResult) => {
      await saveTokens({ accessToken: result.accessToken, refreshToken: result.refreshToken });
      await writeItem(ENTERED_KEY, '1');
      await queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: getMe });
      setEntered(true);
      setStatus('signed-in');
    },
    [queryClient],
  );

  const refreshMe = useCallback(async () => {
    await queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: getMe, staleTime: 0 });
  }, [queryClient]);

  const signOut = useCallback(async () => {
    const refreshToken = currentRefreshToken();
    if (refreshToken) logout(refreshToken).catch(() => {}); // Best effort; the device forgets the session anyway.
    await Promise.all([clearTokens(), removeItem(ENTERED_KEY)]);
    setEntered(false);
    endSession();
  }, [endSession]);

  const updateProfile = useCallback(
    async (update: ProfileUpdate) => {
      const user = await updateProfileRequest(update);
      queryClient.setQueryData<Me>(ME_KEY, (current) => (current ? { ...current, user } : current));
    },
    [queryClient],
  );

  const setAvatar = useCallback(
    async (photo: PickedPhoto | null) => {
      const user = photo ? await uploadAvatar(photo) : await removeAvatar();
      queryClient.setQueryData<Me>(ME_KEY, (current) => (current ? { ...current, user } : current));
    },
    [queryClient],
  );

  const deleteAccount = useCallback(async () => {
    await deleteAccountRequest();
    // The server already ended every session; just forget it here.
    await Promise.all([clearTokens(), removeItem(ENTERED_KEY)]);
    setEntered(false);
    endSession();
  }, [endSession]);

  const toggleSaved = useCallback(
    (tripId: string) => {
      const before = queryClient.getQueryData<Me>(ME_KEY);
      if (!before) return;
      const wasSaved = before.saved.includes(tripId);
      queryClient.setQueryData<Me>(ME_KEY, {
        ...before,
        saved: wasSaved ? before.saved.filter((id) => id !== tripId) : [tripId, ...before.saved],
      });
      (wasSaved ? unsaveTrip(tripId) : saveTrip(tripId)).catch((e: unknown) => {
        queryClient.setQueryData<Me>(ME_KEY, (current) => (current ? { ...current, saved: before.saved } : current));
        showAlert(wasSaved ? "Couldn't remove trip" : "Couldn't save trip", errorMessage(e));
      });
    },
    [queryClient],
  );

  const upsertBooking = useCallback(
    (booking: Booking) => {
      queryClient.setQueryData<Me>(ME_KEY, (current) => {
        if (!current) return current;
        const exists = current.bookings.some((b) => b.id === booking.id);
        return {
          ...current,
          bookings: exists
            ? current.bookings.map((b) => (b.id === booking.id ? booking : b))
            : [booking, ...current.bookings],
        };
      });
      void queryClient.invalidateQueries({ queryKey: tripKeys.all });
    },
    [queryClient],
  );

  const data = me.data;
  const value = useMemo<AppValue>(
    () => ({
      ready: status !== 'restoring' && !(status === 'signed-in' && me.isPending),
      entered,
      user: status === 'signed-in' && data?.user.profileComplete ? (data.user as Profile) : null,
      saved: (status === 'signed-in' && data?.saved) || [],
      bookings: (status === 'signed-in' && data?.bookings) || [],
      requests: (status === 'signed-in' && data?.requests) || [],
      travellers: (status === 'signed-in' && data?.travellers) || [],
      city,
      cityChosen,
      setCity,
      exploreAsGuest,
      signIn,
      refreshMe,
      signOut,
      updateProfile,
      setAvatar,
      deleteAccount,
      toggleSaved,
      upsertBooking,
    }),
    [
      status,
      me.isPending,
      entered,
      data,
      city,
      cityChosen,
      setCity,
      exploreAsGuest,
      signIn,
      refreshMe,
      signOut,
      updateProfile,
      setAvatar,
      deleteAccount,
      toggleSaved,
      upsertBooking,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
