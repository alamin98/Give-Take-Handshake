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

Design iterations include V1 (original concept), V2 (UX improvements), and V3 (updated donor/receiver experience and design system). Admin-panel design is planned as a later phase.

Figma project: https://www.figma.com/design/9rEftMLOu8BNDX3C1wp3v9/GIve-and-Take--HandShake-?node-id=61-628

## Product principles

- **Charity first:** Giving is voluntary and free.
- **Dignity:** Make it comfortable to ask for and offer help.
- **Community:** Encourage direct, local support.
- **Reuse:** Help useful items find a new home instead of going to waste.
- **Trust and safety:** Build clear reporting, moderation, and safe handover practices.
- **Accessibility:** Keep the experience simple and approachable for a broad range of users.

## Project status

**Clickable prototype.** Every donor and receiver screen works with made-up data. There is no real login, database, AI, call or SMS yet.

- **iPhone / any browser:** https://alamin98.github.io/Give-Take-Handshake/ (Safari: Share, then Add to Home Screen)
- **Android:** [download the APK](https://github.com/alamin98/Give-Take-Handshake/releases/latest/download/Handshake-prototype.apk)
- **Demo menu:** tap the logo or avatar at the top of the home screen 5 times quickly. Switch between guest, receiver and donor, move time forward, or reset.
- **What is mocked, and what differs from Figma:** [docs/PROTOTYPE.md](docs/PROTOTYPE.md)

## Run it

Needs Node 22.13 or newer.

```sh
npm ci
npx expo start --web     # try it in a browser
npm run typecheck
npm run build:web        # web version in dist/
```

Built with Expo (React Native + TypeScript). Screens are in `src/app`, shared pieces in `src/components`, Figma tokens in `src/theme/tokens.ts`. All data goes through `src/services`; the real backend replaces `src/services/mock` without touching the screens.

## Mission

**Help someone. Share kindness. Build community.**

---

Give & Take / HandShake is a community-focused charity concept. This repository will document and support its product and technical development.
