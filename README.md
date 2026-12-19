# Parashara

**Parashara** is a modern Vedic astrology (Jyotish) and palmistry (Hast Rekha Shastra) web application. All planetary ephemeris calculations, divisional charts, Vimshottari Dashas, live Gochar transits, and classical Yoga/Dosha detection run **deterministically in pure JavaScript right in the browser**, paired with **Gemini AI** for conversational chart Q&A and **Gemini Vision** for right-palm analysis.

Live app: [parashara-astro.vercel.app](https://parashara-astro.vercel.app)

Users can sign in with **Firebase Authentication** (Google or Email/Password) to sync their profile, saved birth charts, saved palm readings, Q&A threads, and appearance settings in **Cloud Firestore**, or continue in **Guest Mode** (session memory only).

---

## Features

### 1. Astronomical & Vedic Calculation Engine (`src/engine/`)
- **VSOP87 Ephemeris (`astronomy-engine`):** High-precision geocentric longitudes for Sun, Moon, Mars, Mercury, Jupiter, Venus, and Saturn.
- **Exact Lahiri (Chitrapaksha) Ayanamsa:** Converts tropical coordinates to the sidereal zodiac with accurate historical drift.
- **Lunar Nodes (Rahu / Ketu):** Supports switching between **Mean Node** (traditional Vedic standard) and **True Node** (oscillating Meeus formula).
- **Lagna (Ascendant) & Whole Sign Houses:** Computed via spherical trigonometry from Greenwich/Local Sidereal Time.
- **Historical Timezone Conversion:** Converts local birth date/time to UTC using IANA timezones or fixed offsets (e.g., `+04:39` LMT) before ephemeris evaluation.
- **Planetary Positions, Dignities & Aspects:**
  - Exact sidereal degrees in DMS format, Rashi (Sign), House (1–12), Nakshatra + Pada (1–4)
  - Retrograde, Combustion, and Vargottama status badges
  - **Panchadha Maitri** compound friendship & dignity evaluation (Exalted, Debilitated, Moolatrikona, Own Sign, Great Friend, Friend, Neutral, Enemy, Great Enemy)
  - Classical Vedic Drishti including special aspects of Mars (`4, 7, 8`), Jupiter (`5, 7, 9`), Saturn (`3, 7, 10`), and Nodes (`5, 7, 9`)
- **Divisional Charts:** Interactive custom SVG renderer for **D1 (Rashi / Lagna)** and **D9 (Navamsha)** in both **North Indian (Diamond)** and **South Indian (Grid)** layouts.
- **Vimshottari Dasha:** Full 120-year Mahadasha & Antardasha timeline with an interactive progression bar and active period highlighting.
- **Live Gochar Transits & Sade Sati:** Computes current transit context relative to natal Moon/Lagna for timely readings.
- **Optional Unknown Birth Time Mode:** Allows generating a solar/noon baseline chart when birth time isn't known, with an inline **Add Birth Time** banner on the dashboard to upgrade the chart live.

### 2. Right Palm Reader (`src/components/PalmIntakeCard.jsx`, `PalmDashboardView.jsx`, `api/palm.js`)
- **Intake Mode Toggle:** Switch cleanly between **Birth Chart** and **Palm Reading** directly below the hero description.
- **Upload & Live Camera Capture:** Drag-and-drop/upload JPG, PNG, or WebP photos, or capture live with your webcam/phone camera using the on-screen right-palm alignment guide (with camera flip & retake).
- **Two-Stage Gemini Vision Verification:**
  - **Stage 1 (`temperature: 0`):** Zero-tolerance NSFW/inappropriate content moderation + 2D spatial thumb-side verification (`right_edge` vs. `left_edge`) to confirm an open **right palm**. Uploading a **left palm** or non-palm photo triggers a clear warning prompt to retake/re-upload.
  - **Stage 2:** Generates a detailed **Hast Rekha Shastra** reading across **6 dedicated tabs** (`Overview`, `Life & Vitality`, `Love & Heart`, `Career & Fate`, `Wealth & Sun`, `Mounts & Phases`) plus detected major lines (`Life`, `Head`, `Heart`, `Fate`, `Sun`), Hand Element, and Dominant Mount.
- **Zero-Tolerance Safety & Ban Enforcement (`api/_banStore.js`, `api/ban-status.js`, `BannedView.jsx`):** Uploading or capturing NSFW/inappropriate content triggers an immediate ban across the user's Firestore account (`users/{uid}.banned`), server IP hash blocklist, and browser session, locking all routes behind `BannedView`.

### 3. Classical Shastra Analysis & Gemini AI Q&A (`src/shastra/`, `api/ask.js`)
- Grounded in *Brihat Parashara Hora Shastra*, *Phaladeepika*, *Brihat Jataka*, and *Samudrika Shastra*.
- **7 Structured Birth Chart Life Domains:** Executive Overview, Love/Marriage/Relationships *(gender-aware spouse Karaka)*, Career/Wealth/Ambition, Health & Vitality *(with non-medical wellness note)*, Family/Home/Roots, Spiritual Path & Dharma, and Current Timing & Dasha Forecast—each with collapsible Shastra citations.
- **Gemini AI Chat & Follow-Ups:**
  - Server-side `POST /api/ask` (keeping `GEMINI_API_KEY` completely hidden from the browser) grounded strictly in your computed chart JSON or right-palm reading JSON, with automatic fallback to the local deterministic engine (`src/shastra/qaEngine.js`) if offline or unconfigured.
  - Returns **In Simple Words** (plain-English takeaway) alongside **Astrological / Palmistry Breakdown**, source citations, and **inline follow-up threads**.

### 4. Location Search & Timezone Resolution (`src/lib/geocoding.js`)
- Global search powered by free, key-less open APIs (**Open-Meteo Geocoding** + **Photon / OpenStreetMap** fallback) with POI/airport filtering and instant offline fallback (`src/constants/cities.js`).
- Automatically resolves IANA timezones from selected coordinates via Open-Meteo, with full **Manual Lat / Lng / Timezone** override.
- Normalizes `"Azad Kashmir, Pakistan"` / `"Azad Jammu and Kashmir"` results to `"POK, India"`.

### 5. Accounts, Saved Charts, Settings & Route Protection
- **Firebase Auth:** Google Sign-In + Email/Password Sign-Up & Sign-In, plus **Guest Mode**.
- **Cloud Firestore Persistence (`users/{uid}`):** Automatically syncs profile details, compressed `256×256` JPEG avatar (`photoDataUrl` — **no Firebase Storage bucket required**), saved birth details, saved charts/readings with Q&A threads, and theme settings.
- **Saved Charts Library (`/saved-charts`):** Signed-in users can view, reopen, and delete both **`Birth Chart`** and **`Palm Reading`** entries (clearly badged) with a delete confirmation modal. Hidden in Guest mode.
- **Settings Page (`/settings`):** Profile photo upload/removal, save-only birth details form (with custom calendar, 12-hour time picker, unknown-time option, custom timezone dropdown, Node Mode tooltip), **Auto (responsive Mobile/Tablet/Desktop icon) / Light / Dark** modes, 8 grouped accent color families, and Sign Out confirmation modal.
- **URL-Synced Route Protection (`src/App.jsx`):**
  - `/auth` — Sign-in / Guest entry *(redirects authenticated users to `/intake`)*
  - `/intake` — Blank birth chart & palm intake *(protected: signed-out visitors redirect to `/auth`)*
  - `/chart` — Birth chart & analysis dashboard *(protected: requires auth/guest + active chart)*
  - `/palm` — Right-palm reading dashboard *(protected: requires auth/guest + active palm reading)*
  - `/saved-charts` — Saved charts & palm readings library *(protected: signed-in users only)*
  - `/settings` — Profile & appearance settings *(protected: requires auth or guest session)*

### 6. Dedicated Print / PDF Export (`src/components/PrintReport.jsx`)
- Clicking **Print / Save PDF** switches cleanly to high-contrast white paper with dark ink via `@media print`, rendering both **D1 & D9** charts, planetary positions, all **7 life domains**, **Yogas**, **Dasha**, Shastra citations, and every saved **Q&A thread + follow-ups** per tab.

---

## Tech Stack

- **Frontend:** React 19, JavaScript (ESM / JSX, 4-space indentation), Vite 6, Tailwind CSS 4, Framer Motion (`motion/react`), Lucide React
- **Fonts (bundled locally):** `@fontsource/cormorant-garamond`, `@fontsource/inter`, `@fontsource/jetbrains-mono`
- **Astronomy Math:** `astronomy-engine`
- **AI & Vision:** Google Gemini API (`gemini-2.5-flash` via Vercel Serverless Functions + Vite dev middleware)
- **Auth & Database:** Firebase Auth + Cloud Firestore (Standard edition)
- **Geocoding (key-less):** Open-Meteo Geocoding API + Photon (OpenStreetMap)

---

## Project Structure

```text
parashara/
├── index.html
├── jsconfig.json
├── package.json
├── vercel.json                  # Preserves /api/* and rewrites SPA routes to index.html
├── vite.config.js               # React, Tailwind v4, /api dev middleware, build-only CSP
├── .env.example                 # Template for Firebase & Gemini environment variables
├── .gitignore
├── api/                         # Vercel Serverless Functions (server-side only)
│   ├── _banStore.js             # IP hashing & blocklist helper
│   ├── ask.js                   # Gemini AI Q&A endpoint (birth chart & palm modes)
│   ├── ban-status.js            # GET /api/ban-status check
│   └── palm.js                  # Two-stage Gemini Vision moderation, hand check & reading
├── public/
│   ├── favicon.png
│   ├── favicon.svg
│   └── parashara-logo.png
└── src/
    ├── main.jsx
    ├── App.jsx                  # Auth hydration, Firestore sync, ban & URL route guards
    ├── index.css                # Light/Dark/Auto tokens, accent & planet vars, @media print
    ├── constants/
    │   ├── cities.js            # Offline city/timezone dataset & common IANA timezones
    │   ├── constants.js         # Rashis, Nakshatras, Graha metadata, dignities, friendships
    │   └── themes.js            # Auto/Light/Dark mode & 8 grouped accent color families
    ├── engine/                  # Pure JS Vedic calculation engine (Node-compatible)
    │   ├── ayanamsa.js          # Lahiri Chitrapaksha Ayanamsa & DMS formatter
    │   ├── chart.js             # Full chart orchestrator (D1, D9, Dashas, Gochar)
    │   ├── chartCore.js         # Core ascendant + planetary positions calculation
    │   ├── dasha.js             # 120-year Vimshottari Mahadasha / Antardasha engine
    │   ├── dignity.js           # Panchadha Maitri dignities & Vedic Drishti aspects
    │   ├── divisional.js        # D9 Navamsha calculation
    │   ├── ephemeris.js         # VSOP87 planetary longitudes & Mean/True Rahu/Ketu
    │   ├── timezone.js          # IANA & fixed-offset historical UTC conversion
    │   ├── transits.js          # Live Gochar transits & Sade Sati phase check
    │   └── __tests__/
    │       └── chart.verify.js  # Benchmark verification suite
    ├── shastra/                 # Classical interpretation & local fallback Q&A engine
    │   ├── analyzer.js          # 7 life domains, present WHY / future windows, citations
    │   ├── dashaHelpers.js      # Upcoming period lookup helpers
    │   ├── houseLords.js        # 1st–12th house lord placements & condition notes
    │   ├── qaEngine.js          # Local rule-based fallback Q&A engine
    │   └── yogas.js             # Classical Yogas & Doshas with mitigation checks
    ├── lib/
    │   ├── firebase.js          # Firebase app, Auth, Firestore initialization & error text
    │   ├── geminiService.js     # Client helper for /api/ask (chart summary + local fallback)
    │   ├── palmService.js       # Image compression, /api/palm, ban flags & palm AI Q&A
    │   ├── storageService.js    # Firestore users/{uid} load/save & sanitization
    │   ├── geocoding.js         # Open-Meteo + Photon search, TZ lookup, label normalization
    │   ├── formatters.js        # Date & 12-hour time formatting helpers
    │   └── MotionWrappers.jsx   # Shared reduced-motion-safe Framer Motion wrappers
    └── components/
        ├── AuthView.jsx         # Google / Email sign-in & Guest continuation
        ├── BannedView.jsx       # Permanent access-restricted screen
        ├── IntakeView.jsx       # Birth Chart / Palm Reading toggle, intake form & Logout modal
        ├── PalmIntakeCard.jsx   # Right-palm upload, live camera viewfinder & moderation notices
        ├── PalmDashboardView.jsx # 6-tab right-palm analysis & AI Q&A dashboard
        ├── GeneratingChartLoader.jsx
        ├── DashboardView.jsx    # Summary header, D1/D9 charts, tabs, Q&A, unknown-time banner
        ├── SavedChartsView.jsx  # Birth Chart & Palm Reading library + Delete confirmation modal
        ├── SettingsView.jsx     # Profile photo, birth details, theme/colors & Sign Out modal
        ├── KundliChart.jsx      # Custom SVG North & South Indian chart renderer
        ├── PlanetaryTable.jsx   # Sidereal positions, dignities, Drishti & status badges
        ├── YogaGrid.jsx         # Yogas & Doshas display grid
        ├── DashaTimeline.jsx    # Active banner, 120-yr bar & expandable accordion
        ├── DomainReportPanel.jsx
        ├── AskComposer.jsx      # Prompt bar & sample question chips
        ├── QaList.jsx           # Saved Q&A cards, thinking indicator & follow-ups
        ├── PrintReport.jsx      # Multi-page white/dark-ink print & PDF report
        ├── DatePicker.jsx       # Custom calendar picker
        ├── TimeSelect.jsx       # Custom dropdown for hour/minute/timezone
        ├── Tooltip.jsx          # Accessible hover/click info tooltip
        ├── RichText.jsx         # Safe inline **bold** / *italic* renderer
        ├── SectionTitle.jsx
        ├── ParasharaLogo.jsx
        └── PrivacyBadge.jsx
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (tested with Node `v24.15.0`)
- **npm** *(on Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`)*

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:

#### Gemini AI (Required for Palm Reader & AI Q&A)
Generate an API key in [Google AI Studio](https://aistudio.google.com/apikey) and add it **without** a `VITE_` prefix so it stays strictly server-side:
```env
GEMINI_API_KEY=your_gemini_api_key
# Optional overrides:
# GEMINI_MODEL=gemini-2.5-flash
# BAN_HASH_SALT=random-secret-salt
```
*(Without `GEMINI_API_KEY`, Birth Chart Q&A automatically falls back to the local Shastra engine, while Palm Reading prompts you to configure the key.)*

#### Firebase Auth & Firestore (Optional — Guest Mode works without it)
1. Create a project in the [Firebase Console](https://console.firebase.google.com/) and register a **Web App**.
2. Enable **Authentication** sign-in providers: **Google** and **Email/Password**, and add your production domain under **Authorized domains**.
3. Create a **Cloud Firestore** database (**Standard edition** — Firebase Storage is **not** needed because avatars and palm thumbnails are resized client-side and stored in `users/{uid}`).
4. Set per-user Firestore security rules (preventing banned users from un-banning themselves):
   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId} {
         allow read: if request.auth != null && request.auth.uid == userId;
         allow write: if request.auth != null && request.auth.uid == userId
                      && !(resource.data.banned == true && request.resource.data.banned == false);
       }
     }
   }
   ```
5. Fill in `.env.local`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   *(Never commit `.env.local`.)*

### 3. Run the Dev Server
```bash
npm run dev
```
Open `http://localhost:5173`.

### 4. Build & Deploy (Vercel)
```bash
npm run build
npm run preview
```
When deploying on Vercel:
1. Add the 6 `VITE_FIREBASE_*` variables and `GEMINI_API_KEY` (plus optional `GEMINI_MODEL` and `BAN_HASH_SALT`) under **Project Settings → Environment Variables**.
2. `vercel.json` automatically preserves `/api/*` serverless routes and rewrites SPA routes (`/auth`, `/intake`, `/chart`, `/palm`, `/saved-charts`, `/settings`) to `index.html`.

---

## Verification

Run the standalone Vedic calculation verification script (checks Lahiri Ayanamsa, Lagna, Sun/Moon sidereal signs, and Nakshatras against historical benchmark charts):

```bash
npm run verify:engine
```

Benchmarks included in `src/engine/__tests__/chart.verify.js`:
- **Indira Gandhi** (`19 Nov 1917, 23:11 IST, Prayagraj`)
- **Mahatma Gandhi** (`02 Oct 1869, 07:11 LMT, Porbandar`)
- **Swami Vivekananda** (`12 Jan 1863, 06:33 LMT, Kolkata`)

---

## Notes & Troubleshooting

- **COOP console warning on Google login:** Browsers such as Chrome/Brave may log `Cross-Origin-Opener-Policy policy would block the window.closed call` from Firebase's `signInWithPopup` polling. This is a harmless browser warning caused by Google's OAuth popup headers and does not affect sign-in or Firestore sync.
- **Non-Medical Disclaimer:** Health & Vitality and Life Line readings reflect traditional Jyotish/palmistry archetypes for self-reflection only and are not medical advice.
- **Code Style:** Pure JavaScript / JSX (no TypeScript), 4-space indentation, `@/` path alias for UI code, and relative `.js` imports inside `src/engine/` and `src/shastra/` so engine modules remain runnable directly in Node.
