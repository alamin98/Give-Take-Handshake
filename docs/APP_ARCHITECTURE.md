# HandShake — Application Architecture (Initial Proposal)

> **Replaced on 28 December 2026.** The app is built with Expo (React Native + TypeScript), not Flutter, so that one codebase gives both the Android APK and the web link for iPhone. See [PROTOTYPE.md](PROTOTYPE.md). Kept for history.

## Product
HandShake / Give & Take is a free, community-first charity app for Bangladesh. It connects people donating useful reusable items with people who need them. It is not a marketplace: no prices, payments, commissions, paid delivery, or profit.

## Delivery strategy
Build in vertical, verifiable phases. Do not implement authentication, database, or admin features before the UI foundation is reviewed.

1. **Foundation & design system:** Flutter project, folder structure, typography, colors, spacing, radii, reusable UI components, navigation, responsive behavior.
2. **UI prototype:** implement approved Figma V3 onboarding/welcome, donor/receiver mode, receiver feed, search/filter sheet, item detail, and next agreed screens using local mock data. Keep interactions navigable; label mock-only behavior clearly.
3. **Product workflows:** refine donor posting, receiver request, donor selection, handover, cancellation, report, and notifications.
4. **Backend & data:** design API contracts and PostgreSQL schema from approved workflows; then implement backend and connect the app.
5. **Authentication & authorization:** Firebase Authentication; backend verifies Firebase ID tokens and enforces user/admin permissions.
6. **Admin panel:** separate web app for moderation, user reports, post review, requests/handover oversight, and audit history.
7. **Hardening & release:** tests, accessibility, performance, observability, privacy, CI/CD, staging, and production deployment.

## Proposed technology
- **Mobile:** Flutter + Dart, Android and iOS from one codebase.
- **State management:** Riverpod; keep UI state and server state organized, avoid global mutable state.
- **Navigation:** go_router; add route guards when authentication exists.
- **Architecture:** feature-first Clean Architecture; presentation, application/state, domain, and data layers; shared core and design system.
- **Backend (later):** NestJS + TypeScript as a modular monolith initially; REST API, DTO validation, centralized authorization, rate limits, structured logs, and tests. Avoid premature microservices.
- **Authentication:** Firebase Auth (phone/email providers to be decided); Firebase ID token verified server-side.
- **Database:** Neon PostgreSQL, accessed only through backend. Use migrations and a typed ORM such as Prisma; never expose database credentials or privileged keys in Flutter.
- **Admin panel (later):** Next.js/TypeScript web app using the same backend API and server-enforced admin roles.
- **Images (later):** private/controlled object storage with signed upload/download flow; do not store raw image blobs in relational tables.
- **CI:** format, analyze, unit/widget tests, and build checks before merge.

## Flutter structure proposal
~~~
app/
  lib/
    app/
      app.dart
      router/
      bootstrap/
    core/
      errors/
      utils/
    design_system/
      theme/
      tokens/
      components/
    features/
      onboarding/presentation/
      home/presentation/application/domain/data/
      item_details/presentation/application/domain/data/
      search_filters/presentation/
    l10n/
  test/
  assets/
    images/
    icons/
    fonts/
~~~

Only create layers that are actually used; do not add empty boilerplate to every feature. Start with a mock repository for UI; add networking only when API integration begins.

## Data/security direction (not implemented yet)
Potential entities to validate against final flows:
- users / public profiles / private contact details
- donation posts / categories / item photos
- donation requests
- donor selection and handover
- reports / moderation decisions
- notifications
- admin roles and audit events

Security principles:
- Flutter is an untrusted client; authorization always runs on the server.
- Keep public profile fields separate from private phone/contact data.
- Donor contact information stays hidden until the workflow explicitly permits disclosure.
- Enforce ownership, state transitions, rate limits, validation, and abuse controls in API.
- Use least-privilege roles, parameterized queries/ORM, secrets in server environment, audit sensitive admin actions, and never ship service credentials in app code.
- Database constraints and indexes must follow verified access patterns; do not guess final schema before requirements are reviewed.

## Design reference
Figma V3 Receiver Flow: https://www.figma.com/design/9rEftMLOu8BNDX3C1wp3v9/GIve-and-Take--HandShake-?node-id=61-628

Observed design direction:
- Bangla-first copy with English language option
- Brand green and warm yellow accent
- Baloo Da 2 for Bangla UI and Bricolage Grotesque for English brand/labels
- compact rounded cards, 14–24px corner radii, calm neutral surfaces
- privacy, free giving, and local pickup are core onboarding messages

This is a proposed baseline. Confirm actual screens, design tokens, providers, and workflows against the full Figma file before production implementation.
