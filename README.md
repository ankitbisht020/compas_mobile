# Compass traveller app

The traveller app for Compass, a marketplace for group trips in India: find a trek or weekend
trip, book seats with a deposit or in full, and manage the booking. Built with Expo (SDK 58) for
iOS, Android and web.

All data comes from the Compass API ([compas_backend](https://github.com/ankitbisht020/compas_backend)):
trips, photos, reviews, bookings, and also the terms, policies, help questions and company
details. Nothing is hardcoded in the app.

## What's in it

- **Explore and search**: trips by category, pickup city, price and date; top rated and departing soon.
  On first open the app asks which city the traveller will start from (no location permission);
  the city chip on Explore changes it.
- **Trip page**: photo gallery (with photo credits), itinerary, inclusions, departures with seats
  left, reviews, and the organiser's profile with a "plan a private trip" request.
- **Who's going**: on the trip page (for the chosen date) and on a confirmed booking, the people
  already booked: first name and initial, age, gender and photo. Signed-out visitors see only how
  many have booked and are asked to log in.
- **Sign-in**: phone number and one-time code, then a short profile with an emergency contact.
- **Booking**: seats held for 10 minutes while paying, 30% deposit or full payment, saved
  travellers to fill in co-travellers quickly.
- **My trips**: balance payments, cancellation requests with the refund shown up front (the Compass
  team approves them; a waiting request can be withdrawn), trip leader and WhatsApp group (from 2
  days before), PDF voucher, and a review once the trip is over.
- **Account**: personal details, saved trips and travellers, payments and refunds, settings,
  help centre with in-app messages to the Compass team (`support/`), policies, and account deletion.

## Requirements

- Node.js 22.13+ or 24.3+ (developed on Node 24)
- The API running locally (see the backend README), or `EXPO_PUBLIC_API_URL` pointing at one
- To try it on a phone: the Expo Go app, with the phone on the same Wi-Fi as your computer

## Run it

Start the API first, then the app:

```bash
# terminal 1: the API, on http://localhost:4000
cd compas_backend && npm install && npm run dev

# terminal 2: the app
cd compas_mobile && npm install && npx expo start
```

Press `w` to open it in the browser, or scan the QR code with Expo Go. On a phone, the app finds
the API on the computer running `expo start` automatically. If a phone can't connect, allow port
4000 through the computer's firewall.

To use a different API, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`. Anything in
`EXPO_PUBLIC_*` is built into the app, so never put secrets there.

### Signing in during development

- **98765 43210** is the demo traveller, with an upcoming booking, a finished trip to review and
  saved travellers. Any other number signs up a new account.
- No SMS is sent in development. The code is shown on the code screen ("Development code: …") and
  printed in the API's log.
- Payments go through the API's mock gateway, so every payment succeeds straight away.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run web` / `android` / `ios` | Start and open on that platform |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint (Expo config) |

Run `typecheck` and `lint` before pushing; CI runs both on every push and pull request.
Typed routes are generated when the dev server starts, so run `npx expo start` once after adding
a screen.

Add libraries with `npx expo install <package>` (not `npm install`) so the versions match the SDK.

## Project layout

```
src/
  app/              screens; every file is a route (Expo Router)
    (tabs)/         Explore, Saved, My trips, Profile
    trip/ checkout/ confirmed/ booking/   finding and booking a trip
    account/ legal/ support/ help.tsx settings.tsx about.tsx
  components/       UI kit (ui.tsx), icons, trip cards and images, reviews, policy pages
  services/         API client: http.ts (tokens and refresh), api.ts (endpoints),
                    queries.ts (TanStack Query hooks), payments.ts (mock now, Razorpay later)
  store/            signed-in session and the traveller's data (useApp)
  lib/              formatting, price preview, voucher PDF, dialogs, booking helpers
  constants/        design tokens (theme.ts), categories, app version
  data/types.ts     shapes returned by the API
assets/             app icon, splash and Android icon images
```

Designs: "Compass — Brand and App Designs" (Brand board v2, Traveller app screens). Colours and
type in `src/constants/theme.ts` follow them.

## Not done yet

- **App icon and splash screen** are still the Expo template's; replace the files in
  `assets/images` and `assets/expo.icon` with Compass artwork before a store build.
- Razorpay checkout (the API's payment gateway is a mock).
- Google sign-in (hidden until it's set up).
- Messages between travellers and organisers.
- Store builds with EAS (`npx eas-cli@latest build`); no `eas.json` yet.
