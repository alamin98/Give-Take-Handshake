# Give & Take / HandShake

A free community charity platform that helps people donate useful, reusable items to people who need them. The goal is to make giving and receiving easier, more dignified, and safer within local communities in Bangladesh.

## Core idea

Give & Take is a charity platform—not a commercial marketplace. People share items to help others, without financial conditions.

- No buying or selling
- No item prices or payments
- No commissions, profit, or paid delivery model
- Donors choose who receives their donated items
- Donors and receivers coordinate a direct handover
- Respect, dignity, trust, safety, and reuse are central principles

## How it works

1. A donor posts an item that they are willing to give away.
2. A receiver browses available donations and submits a request.
3. The donor reviews requests and chooses a receiver.
4. Both parties coordinate a safe handover.
5. The donation is marked complete.

## Planned capabilities

- User profiles and basic trust signals
- Create, browse, search, and filter donation posts
- Request an item and manage requests
- Donor selection and donation status tracking
- Donation history
- Report and safety workflows
- Admin moderation and platform management
- AI-assisted content and safety checks, with human review where needed

These are planned product capabilities; implementation status will be documented as development progresses.

## UX and design

Design iterations include V1 (original concept), V2 (UX improvements), V3 (updated donor/receiver experience and design system) and V3.2 (the version the app follows). The admin panel is designed in V4 and V4.1.

Figma project: https://www.figma.com/design/9rEftMLOu8BNDX3C1wp3v9/GIve-and-Take--HandShake-?node-id=61-628

## Product principles

- **Charity first:** Giving is voluntary and free.
- **Dignity:** Make it comfortable to ask for and offer help.
- **Community:** Encourage direct, local support.
- **Reuse:** Help useful items find a new home instead of going to waste.
- **Trust and safety:** Build clear reporting, moderation, and safe handover practices.
- **Accessibility:** Keep the experience simple and approachable for a broad range of users.

## Try it

The app talks to a real server: real Google login, database and photo storage. Handle what you post as real.

- **iPhone / any browser:** https://alamin98.github.io/Give-Take-Handshake/ (Safari: Share, then Add to Home Screen)
- **Android:** [download the APK](https://github.com/alamin98/Give-Take-Handshake/releases/latest/download/Handshake.apk)
- **Team review screen:** profile page, "রিভিউ করুন". Only for accounts whose role is `admin`.

## Run it

Needs Node 22.13 or newer.

```sh
npm ci
npx expo start --web     # try it in a browser
npm run typecheck
npm run build:web        # web version in dist/
EXPO_PUBLIC_DEMO=1 npm run build:web   # the demo with made-up data, used by tests/flows.py
```

The server is in `server/` (`npm ci && npm test` there). To test app and server together on one computer, start `server/test/dev-server.ts` and run `tests/live.py`.

Built with Expo (React Native + TypeScript). Screens are in `src/app`, shared pieces in `src/components`, Figma tokens in `src/theme/tokens.ts`. All data goes through `src/services`; the real backend replaces `src/services/mock` without touching the screens.

## Project status and handover (chat summary)

_Last updated: 29 December 2026. If the chat with Claude is lost, start a new one and paste this repository link with: "README-r Project status pore kaj continue koro". Reply to the owner in Banglish. He does not code, so do everything yourself and give click-by-click steps only where his login is needed._

### Ekhon porjonto ki hoyeche

1. Figma design ar business idea puro review kora hoyeche.
2. Figma-te design fix kora hoyeche: page-e notun section **V3.2 · Fixes before coding** (41 screen) ar admin-er jonno **V4.1 · Admin fixes before coding** (8 frame).
3. Donor ar receiver-er puro clickable app banano hoyeche. Shob data nokol (demo).
4. Owner phone-e test korar por update (v0.2, 28 December): Figma **V3.3** home, splash-er shade ar logo animation, map theke area bachai, phone onujayi boro/choto hoya font ar icon, Bangla/English alada font, donor/receiver bodlanor age confirmation, home-er message close kora jay.
5. **Asol app shuru (29 December).** Server banano ar chalu: Firebase Google login, Neon (Singapore) database, photo storage, ghontay ghontay auto kaj, team-er review screen. Code push korlei server, web ar APK nije update hoy.

### Where the live parts are

| Part | Where |
|---|---|
| Login | Firebase project `handshake-givetake` |
| Database, server, photos | Neon project "Handshake Live" (`muddy-queen-66364467`), function `api`, buckets `items` (public) and `ids` (private). The other Neon project, "Handshake" in Ohio, is empty and unused. |
| Deploy key | GitHub secret `NEON_API_KEY`. Optional: `GEMINI_API_KEY` turns AI on. |
| Daily check | Neon trigger `daily check` tests photo storage and AI; the result is in the function logs, look for `check ai` and `check storage` |
| Health check | `/health` on the address in `src/config.ts` |

Without `GEMINI_API_KEY` nobody's post is described by AI, and a donor's first posts wait for the team. ID photos never go to AI: a person checks them, then they are deleted.

Free limits to watch: Neon gives 100 compute hours, 5 GB of data transfer and 5 GB of photos a month. When a limit is passed the app stops until the next month.

### Fixed decisions (do not change without asking the owner)

- Charity app: no money changes hands, no paid services, no OTP or SMS. Running cost must stay zero.
- The donor chooses the receiver, from 24 hours after posting. No need to wait for 5 requests.
- Anyone 18 or older can join.
- Every receiver verifies an ID once. The aim is to stop fraud and people reselling what they were given. Donors do not need an ID.
- AI is the first reviewer. Clean posts go live at once, doubtful ones wait for a person, AI never makes the final refusal. The team checks now and then.
- Exact addresses are never shown. Name and phone are shown only after selection.
- The home page follows Figma V3.3. Donor or receiver is chosen on the welcome page, not on home. Changing it from the profile or account menu always asks for confirmation.
- Bangla text uses Baloo Da 2 and English text uses Bricolage Grotesque. The code does this by itself.
- Admin panel comes after the app.

### Next steps, in order

1. Done on 29 December: the owner logged in and is `admin`; `GEMINI_API_KEY` is set and the AI was checked with a real photo.
2. **Owner:** if not done yet, add the SHA-1 fingerprint to the Android app in Firebase (login in the APK needs it).
3. Try the full path with 2-3 real people, on Android and iPhone.
4. Push notifications (Firebase Cloud Messaging). Now the news list only updates while the app is open.
5. Play Store: private signing key and AAB file, public pages for privacy policy and account deletion, store texts and pictures. Google asks a one-time $25, and new personal accounts need 12 testers for 14 days in a row.
6. A lawyer checks the terms and privacy text (the app still says it is a draft).
7. Full admin panel from Figma V4.1.

### How publishing works

- Changes in `server/` run `.github/workflows/server.yml`: tests, database update, deploy to Neon.
- Push to `main` runs `.github/workflows/web.yml` (tests in Chrome and WebKit, then publishes to the `gh-pages` branch) and `android.yml` (builds the APK, opens it on an Android 14 emulator, then creates a release).
- GitHub Pages is set to: branch `gh-pages`, folder `/ (root)`. Public repositories use Pages and Actions for free.
- Expo libraries must stay on the versions Expo supports. A newer `react-native-worklets` broke the Android build once, so it is pinned in `package.json`.

## Mission

**Help someone. Share kindness. Build community.**

---

Give & Take / HandShake is a community-focused charity concept. This repository will document and support its product and technical development.
