# Wassalni · وصّلني

Live public-bus app for Tunis, for **iOS and Android** (Expo / React Native).

- **Passengers** pick a destination. The app suggests the bus lines to take, the station to walk to, when the bus will reach that station (calculated from the bus's live position) and when they will arrive.
- **Drivers** use a separate account. Their phone is the bus GPS: once the service starts, the bus position is sent every ~4 s, including in the background.
- **Reports**: passengers report a breakdown, accident, full bus, big delay, AC/cleanliness problem or anything else. Everyone following that line is alerted (in-app banner plus push notification). Other passengers can confirm a report. A breakdown declared by a driver, or confirmed by 2 passengers, removes that bus from trip suggestions.
- **Languages**: Arabic (Tunisian), French and English.
- **Look (v2)**: premium, calm interface on top of the brand.
  - **Kept**: the logo yellow, the logo itself, the intro animation, and the bus and station illustrations.
  - **Fonts**: Instrument Serif for titles, Plus Jakarta Sans for the interface, and Amiri / IBM Plex Sans Arabic for Arabic.
  - **Layout**: full-screen map, frosted-glass pill controls, large rounded bottom sheets, dark line chips, a floating tab bar with a yellow "report" button, and "poster" tiles showing the illustrations.
  - **Where it lives**: tokens in `src/theme.ts`, components in `src/components/ui.tsx`, and every element on the `/brand` screen.

See `docs/ui-frames.png` for every screen.

---

## 1. Run it now (demo mode, no server)

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone.

Without server keys, the app runs in **demo mode**:

- The network is the real TRANSTU one across Greater Tunis (see section 4). About 180 simulated vehicles run on the metro, the TGM and every bus line that comes at least every 45 minutes. The other lines get estimates from their published frequency.
- One bus on line 11 is broken down just after La Kasbah.
- About 40 seconds after launch, a "new accident" report arrives so you can see the alert.
- Driver login for the demo: **ID `D-1024`, password `wassalni`**.

If you are outside the area TRANSTU serves (Tunis, Ariana, Ben Arous, La Manouba), your trip start is placed on Avenue Habib Bourguiba so the routes still make sense.

`npx expo start --web` gives a browser preview. The map there is a drawn version; phones use real Google Maps (Android) or Apple Maps (iOS).

## 2. Go live (real accounts, real buses)

1. Create a free project at supabase.com.
2. In the **SQL editor**, run `supabase/migrations/0001_wassalni.sql`, then `supabase/seed.sql`.
3. Copy `.env.example` to `.env` and fill in your project URL and anon key. The app switches to live mode automatically.
4. **Create driver accounts.** Drivers cannot sign up from the app.
   - In Supabase, go to Authentication → Users → Add user, with email `d-1024@drivers.wassalni.tn` and a password.
   - Then, in the SQL editor, run: `select public.admin_make_driver('d-1024@drivers.wassalni.tn', 'D-1024', 'Driver Name');`
   - The driver signs in with ID `D-1024` and that password.
5. **Push notifications** (alerts while the app is closed):
   - Run `npx eas-cli@latest init`.
   - Run `supabase functions deploy notify-report`.
   - In Supabase, go to Database → Webhooks and add a webhook on `reports` INSERT that calls this function.
6. **Cleanup (optional):** enable `pg_cron` and schedule `public.cleanup_live()`. The command is in the SQL file. It expires old reports and removes buses that went silent.

### Security (enforced by the database, not just the app)

- Every sign-up becomes a passenger. Nobody can make themselves a driver.
- Only a driver with an active shift can move a bus, and only their own bus.
- Positions outside Tunisia are rejected.
- Each person is limited to 5 reports per 10 minutes. A person can confirm a given report only once.

These rules were tested against Postgres 16.

## 3. Build the store apps

- **Google Maps keys:** add them in `app.json` under the `react-native-maps` plugin. Enable "Maps SDK for Android" and "Maps SDK for iOS".
- **Build:**

  ```bash
  npx eas-cli@latest build --platform android   # .aab / .apk
  npx eas-cli@latest build --platform ios
  ```

Background GPS for drivers needs these real builds. Expo Go only tracks while the app is open.

## 4. The network (TRANSTU, winter 2026-2027)

`src/data/network.json` is generated. Do not edit it by hand. It holds **165 lines and 204 stations** across Tunis, Ariana, Ben Arous and La Manouba:

- 158 bus lines
- the 6 metro lines
- the TGM (Tunis Marine to La Marsa)

| Data | Source |
| --- | --- |
| Line codes, both ends of each line, first and last departures, peak frequency | [TRANSTU winter 2026-2027 timetable](https://www.transtu.tn/fr/0143-marche-horaire-hiver-2026-2027.html). TRANSTU publishes it as 18 images, one per station. They were transcribed by hand into `scripts/transtu/timetable-winter-2026-27.txt`. |
| Station positions | OpenStreetMap (© OpenStreetMap contributors, ODbL), in `scripts/transtu/stations.json`. Each station records its source. `approx: true` marks a station placed at a district centre or best match. Check those on the ground. |
| Every stop of the metro, TGM and bus lines 11 and 12 | OpenStreetMap route data |

**Limits of the published data:**

- TRANSTU's sheets give only the **two ends** of a bus line, not its stops in between. Most bus lines are therefore *hub → destination*, with a middle stop when the sheet names one (for example 94: Slimen Kahia → Borj El Amri → Tebourba). Add real stops to `routes` in `stations.json` as you collect them, the way lines 11 and 12 are done.
- **Left out (54 lines):**
  - 28 lines from the "بقية الخطوط" sheet, which does not print where they start
  - 11 lines with no times on the sheet
  - 15 lines whose destination could not be placed with confidence. These are listed under `unresolved` in `stations.json`.

  Run `npm run network:build` to see the exact list.

**To update** (new season, new stops, a fixed position):

1. Edit the files in `scripts/transtu/`.
2. Run `npm run network:build`.
3. Run `npm run seed:sql` to regenerate `supabase/seed.sql`.

## How ETAs are calculated (`src/lib/planner.ts`)

1. **Which stations:** stations within about 1.1 km of where you are and of your destination are considered.
2. **Which buses:** each bus is placed on its route by projecting its GPS point onto the line. Buses that have already passed your station, or that will be gone before you can walk there, are skipped.
3. **Bus arrival time:** the remaining road distance divided by the bus's speed (its live speed blended with a 16 km/h city average), plus 25 s at each stop.
4. **No live bus:** if no tracked bus can make it, the estimate is half the line's headway, and the option is labelled "Estimated" instead of "LIVE".
5. **Trips:** direct trips plus 1-transfer trips are compared. An active accident or delay report on the line adds 4 minutes.

## Project map

```
src/app/            screens (expo-router)
  index.tsx         intro animation
  welcome.tsx       passenger / driver choice
  auth/             separate passenger and driver logins
  (passenger)/      map, alerts, profile tabs (+ report button)
  search.tsx, trip.tsx, station/[id].tsx, report.tsx
  driver.tsx        driver space (GPS sharing, breakdown)
  brand.tsx         brand kit (/brand)
src/components/     illustrations.tsx, map/, ui.tsx
src/lib/            planner.ts (routes + ETA), geo.ts
src/services/       demo backend, Supabase backend, driver GPS task, notifications
supabase/           schema + security, seed, push edge function
```
