# Parashara

**Parashara** is a browser-based Vedic astrology (Jyotish) and classical Shastra analysis web application. All planetary ephemeris calculations, divisional charts, Vimshottari Dashas, live Gochar transits, classical Yoga/Dosha detection, and interactive Shastra Q&A run **deterministically in pure JavaScript right in the browser**—with zero external AI API calls.

Users can either sign in with **Firebase Authentication** (Google or Email/Password) to sync their profile, saved charts, Q&A threads, and appearance settings in **Cloud Firestore**, or continue in **Guest Mode** (session memory only).

---

## Features

### Astronomical & Vedic Calculation Engine (`src/engine/`)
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

### Classical Shastra Analysis & Interactive Q&A (`src/shastra/`)
- Grounded in *Brihat Parashara Hora Shastra*, *Phaladeepika*, and *Brihat Jataka*.
- Evaluates house lords (`1–12`), planetary dignities, conjunctions, aspects, D9 Navamsha confirmation, and classical Yogas/Doshas (Gajakesari, Budhaditya, Pancha Mahapurusha, Raj Yoga, Dhana Yoga, Vipareeta Raj Yoga, Manglik Dosha with cancellations, Kemadruma, etc.).
- **7 Structured Life Domains:**
  1. Executive Overview & Core Identity
  2. Love, Marriage & Relationships *(gender-aware spouse Karaka: Jupiter/Venus)*
  3. Career, Wealth & Ambition
  4. Health & Vitality *(with non-medical wellness note)*
  5. Family, Home & Roots
  6. Spiritual Path & Dharma
  7. Current Timing & Dasha Forecast
- **Collapsible Shastra Basis Citations:** Every domain includes the computed placements, dignities, and classical text references supporting its analysis.
- **Interactive Q&A Composer & Follow-Ups:**
  - Gemini-style prompt bar below the report tabs with tab-specific sample questions.
  - Shows a thinking/loading state, saves Q&A threads per tab at the top of each section, and auto-scrolls to new answers.
  - Provides **In Simple Words** (plain-English takeaway) alongside **Astrological Breakdown** and source citations.
  - Supports **inline follow-up questions** nested inside any saved Q&A card.

### Location Search & Timezone Resolution (`src/lib/geocoding.js`)
- Global search powered by free, key-less open APIs (**Open-Meteo Geocoding** + **Photon / OpenStreetMap** fallback) with POI/airport filtering and instant offline fallback (`src/constants/cities.js`).
- Automatically resolves IANA timezones from selected coordinates via Open-Meteo, with full **Manual Lat / Lng / Timezone** override.
- Normalizes `"Azad Kashmir, Pakistan"` / `"Azad Jammu and Kashmir"` results to `"POK, India"`.

### Accounts, Saved Charts, Settings & Route Protection
- **Firebase Auth:** Google Sign-In + Email/Password Sign-Up & Sign-In, plus **Guest Mode**.
- **Cloud Firestore Persistence (`users/{uid}`):** Automatically syncs profile details, compressed `256×256` JPEG avatar (`photoDataUrl` — **no Firebase Storage bucket required**), saved birth details, all generated charts with Q&A threads, and theme settings.
- **Saved Charts Library (`/saved-charts`):** Signed-in users can view, reopen, and delete saved charts (with confirmation modal). Hidden in Guest mode.
- **Settings Page (`/settings`):**
  - Profile photo upload/removal (client-side resized to `256×256` JPEG)
  - Save-only birth details form (with custom calendar, 12-hour time picker, unknown-time option, custom timezone dropdown, and Node Mode tooltip)
  - **Use My Details** button on Birth Chart Intake populates the form only when clicked (Intake always loads blank)
  - **Appearance:** `Auto` (responsive Mobile/Tablet/Desktop icon), `Light`, and `Dark` modes plus 8 grouped accent color families
  - Confirmation modals for **Logout / Sign Out** on both Intake and Settings
- **URL-Synced Route Protection (`src/App.jsx`):**
  - `/auth` — Sign-in / Guest entry *(redirects authenticated users to `/intake`)*
  - `/intake` — Blank birth chart intake form *(protected: signed-out visitors redirect to `/auth`)*
  - `/chart` — Generated chart & analysis dashboard *(protected: requires auth/guest + active chart, else redirects to `/intake`)*
  - `/saved-charts` — Saved charts library *(protected: signed-in users only; guests redirect away)*
  - `/settings` — Profile & appearance settings *(protected: requires auth or guest session)*

### Dedicated Print / PDF Export (`src/components/PrintReport.jsx`)
- Clicking **Print / Save PDF** switches cleanly to high-contrast white paper with dark ink via `@media print`.
- Hides navigation controls, renders both **D1 & D9** charts and the planetary table, expands all **7 life domains**, **Yogas**, **Dasha**, Shastra citations, and every saved **Q&A thread + follow-ups** per tab with clean page breaks.

---

## Tech Stack

- **Frontend:** React 19, JavaScript (ESM / JSX, 4-space indentation), Vite 6, Tailwind CSS 4, Framer Motion (`motion/react`), Lucide React
- **Fonts (bundled locally):** `@fontsource/cormorant-garamond`, `@fontsource/inter`, `@fontsource/jetbrains-mono`
- **Astronomy Math:** `astronomy-engine`
- **Backend Services (optional for cloud sync):** Firebase Auth + Cloud Firestore (Standard edition)
- **Geocoding (key-less):** Open-Meteo Geocoding API + Photon (OpenStreetMap)

---

## Project Structure

```text
parashara/
├── index.html
├── package.json
├── vite.config.js               # React, Tailwind v4, @ alias, build-only CSP header
├── .env.example                 # Template for Firebase Web App credentials
├── public/
│   ├── favicon.png
│   └── parashara-logo.png
└── src/
    ├── main.jsx
    ├── App.jsx                  # Auth hydration, Firestore sync, URL route guards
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
    ├── shastra/                 # Classical interpretation & Q&A engine
    │   ├── analyzer.js          # 7 life domains, present WHY / future windows, citations
    │   ├── dashaHelpers.js      # Upcoming period lookup helpers
    │   ├── houseLords.js        # 1st–12th house lord placements & condition notes
    │   ├── qaEngine.js          # Tab-aware Q&A & follow-up response engine
    │   └── yogas.js             # Classical Yogas & Doshas with mitigation checks
    ├── lib/
    │   ├── firebase.js          # Firebase app, Auth, Firestore initialization & error text
    │   ├── storageService.js    # Firestore users/{uid} load/save & sanitization
    │   ├── geocoding.js         # Open-Meteo + Photon search, TZ lookup, label normalization
    │   ├── formatters.js        # Date & 12-hour time formatting helpers
    │   └── MotionWrappers.jsx   # Shared reduced-motion-safe Framer Motion wrappers
    └── components/
        ├── AuthView.jsx         # Google / Email sign-in & Guest continuation
        ├── IntakeView.jsx       # Blank birth chart intake form + Logout confirmation
        ├── GeneratingChartLoader.jsx
        ├── DashboardView.jsx    # Summary header, D1/D9 charts, tabs, Q&A, unknown-time banner
        ├── SavedChartsView.jsx  # Saved charts library + Delete confirmation modal
        ├── SettingsView.jsx     # Profile photo, birth details, theme/colors + Sign Out modal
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

### 2. Configure Firebase (Optional)
Guest Mode works immediately without any environment variables. To enable Google Sign-In, Email/Password login, and cross-session cloud sync:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/) and register a **Web App**.
2. Enable **Authentication** sign-in providers:
   - **Google**
   - **Email/Password**
3. Create a **Cloud Firestore** database (**Standard edition** — Firebase Storage is **not** needed because avatars are resized client-side to `256×256` JPEG and stored in `users/{uid}`).
4. Set per-user Firestore security rules:
   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```
5. Copy `.env.example` to `.env.local` and fill in your Firebase Web App config:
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

### 4. Build & Preview Production Bundle
```bash
npm run build
npm run preview
```
The production build injects a strict `Content-Security-Policy` via `vite.config.js` (`apply: "build"`) allowing only self-hosted assets, bundled fonts, Open-Meteo, Photon, Firebase Auth/Firestore, and Google avatar URLs—without interfering with Vite dev HMR WebSockets.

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
- **SPA Routing on Static Hosts:** Because route protection uses clean History API paths (`/auth`, `/intake`, `/chart`, `/saved-charts`, `/settings`), configure your host to rewrite unknown routes to `index.html` (Vite dev and preview handle this automatically).
- **Non-Medical Disclaimer:** Health & Vitality readings reflect traditional Jyotish archetypes for self-reflection only and are not medical advice.
- **Code Style:** Pure JavaScript / JSX (no TypeScript), 4-space indentation, `@/` path alias for UI code, and relative `.js` imports inside `src/engine/` and `src/shastra/` so engine modules remain runnable directly in Node.
