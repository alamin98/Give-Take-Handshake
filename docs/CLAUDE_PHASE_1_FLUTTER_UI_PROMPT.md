# Claude Free — HandShake Flutter UI Phase 1 Prompt

> **Replaced on 28 December 2026.** The app is built with Expo (React Native + TypeScript), not Flutter, so that one codebase gives both the Android APK and the web link for iPhone. See [PROTOTYPE.md](PROTOTYPE.md). Kept for history.

Act as a senior Flutter engineer and software architect. Build the first clean, maintainable, production-minded **UI foundation and navigable frontend prototype** for HandShake / Give & Take in the existing repository `https://github.com/alamin98/Give-Take-Handshake` (branch `main`). First inspect the repository and `docs/APP_ARCHITECTURE.md`, then inspect the linked Figma V3 designs. Do not assume existing code or invent screens not present in the designs.

## Product rules
HandShake is a free charity/community platform in Bangladesh, not a marketplace. Users donate useful reusable items to people who need them. No buying/selling, prices, payments, commission, profit, or paid delivery. Privacy, dignity, trust, local handover, and safe use are essential. Donor contact information must not be shown to receivers before the product flow explicitly allows it.

## Design source
Figma: https://www.figma.com/design/9rEftMLOu8BNDX3C1wp3v9/GIve-and-Take--HandShake-?node-id=61-628
This link points to the V3 Receiver Flow section. Inspect actual frames and component styles before coding; use design screenshots as visual references, not as code assets. If you cannot access other donor-flow screens, list the missing node/screens and implement only confirmed frames.

Design clues from inspected Figma: Bangla-first UI with English language option, brand green `#0E8F7E` / deep green primary around `#0B7567`, warm yellow accent `#F5A524`, calm pale background around `#F7F8F8`, subtle surface `#EEF0F0`; Baloo Da 2 for Bangla UI and Bricolage Grotesque for English brand/labels. Verify exact tokens and font availability in Figma before finalizing. Layout uses rounded cards, clear spacing, privacy/free/local pickup value propositions.

## Scope — UI only for this phase
Implement the design system and screens that are confirmed in Figma, starting with:
1. App bootstrap and theme/design tokens
2. Welcome/onboarding screen
3. Donor vs receiver mode selection / switch as shown in V3
4. Receiver home feed: header/location, search, filter entry, category chips, feed cards, bottom navigation
5. Filter bottom sheet: area, nearby toggle, category, item condition, reset/apply
6. Item detail screen: image gallery, item info, request-count/status, description, area and pickup info, privacy/safety notice, how-it-works, report action, sticky request CTA

Use local, clearly labeled mock data only. Build navigation and meaningful UI state for mode switch, search input, category selection, filter open/apply/reset, card tap, detail view, and language selector if designed. Do not fake live backend or authentication. Buttons that are not functional yet should be disabled or clearly treated as prototype-only.

## Engineering quality
- Flutter stable + Dart; Android and iOS support from one codebase.
- Feature-first, pragmatic Clean Architecture. Shared `app`, `core`, `design_system`, and `features` folders. Do not over-engineer or create empty boilerplate layers.
- Use Riverpod for state where appropriate and go_router for navigation; keep dependencies minimal and justified.
- Reusable components, immutable models, null safety, consistent naming, small focused widgets, no giant screen files, no duplicated style literals, no business logic inside UI widgets.
- Responsive layouts for small and large phones, safe areas, scroll behavior, keyboard handling, accessibility semantics, readable contrast, and proper loading/empty/error states (even when mocked).
- Extract theme tokens for color, typography, spacing, radius, shadows, and component variants. Use design assets and fonts correctly; do not leave temporary Figma asset URLs in code. If assets cannot be obtained, document that and use a deliberate placeholder—not a random image.
- Add unit/widget tests for key UI state and navigation. Run `dart format`, `flutter analyze`, and tests/build checks if the environment supports Flutter. Report actual results; never claim commands passed if not run.
- Keep project documentation up to date. Do not add secrets, API keys, Firebase service credentials, or Neon connection strings.

## Future architecture — document, do NOT implement now
Mobile: Flutter. Authentication: Firebase Auth, with Firebase ID token verified by backend. Backend: NestJS/TypeScript REST API, initially a modular monolith. Database: Neon PostgreSQL accessed only server-side through migrations and a typed ORM. Admin panel: separate Next.js/TypeScript web app using the same API and server-enforced admin role. Later entities likely include users/private contacts, donation posts/photos, requests, donor selection/handover, reports/moderation, notifications, and audit events. Do not create final DB schema until user workflows and privacy rules are approved. Never put privileged database keys or admin role enforcement in Flutter.

## Work process and output
1. Inspect repo, architecture doc, Figma screens/assets, and available Flutter environment.
2. Summarize the exact screens, components, design tokens, and any design ambiguities before implementation. Make reasonable low-risk decisions, but list assumptions.
3. Implement this UI phase in small coherent commits or a clean PR-style change set; use clear commit messages.
4. Verify formatting, analysis, tests, and app run/build to the extent possible.
5. Finish with a concise report: screens completed, folder structure, important packages, test/build results, files changed, known gaps, and the **next recommended phase** (complete donor flow + UI review before Firebase/backend/database).

Do not start Firebase integration, Neon schema, backend endpoints, or admin panel in this first UI phase. Keep the code ready for those future layers without coupling the prototype to them.
