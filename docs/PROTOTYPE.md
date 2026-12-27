# Clickable prototype

## Still mocked

| Part | Now | Later |
|---|---|---|
| Google login | Pick one of three demo accounts | Firebase Auth |
| Data | Saved only on this phone, seeded with demo posts | API + PostgreSQL |
| AI (description, rewrite, voice, summary, first review) | Fixed answers and simple word rules | A real AI service, called from the backend |
| ID check | No camera, no real ID; result is chosen in the demo menu | Private upload, checked, then deleted |
| Call, SMS, WhatsApp to the other person | Shows a message only; demo numbers are never dialled | Opens the phone's own apps |
| Notifications | A list inside the app | Push notifications |
| Our own review of held posts and disputes | Buttons in the demo menu | Admin panel |
| English | "শীঘ্রই আসছে" | English texts |

Working for real: camera and gallery for item photos, sharing, copying a link.

## Rules it follows

- A donor can choose a receiver 24 hours after posting. No minimum number of requests.
- 18 or older. Every receiver shows an ID once; donors do not.
- 2 items a month, 3 waiting requests, the same category once in 3 months.
- AI reviews first. Clean posts go live at once. Doubtful ones wait for a person, and AI never makes the final refusal.
- After "দিয়েছি": can be undone for 1 hour, completes by itself after 3 days without an objection.
- "আসেননি" opens 3 days after choosing, and the receiver has 24 hours to answer. Two confirmed no-shows pause requests for 30 days.

## Differences from Figma

Compared with the section "V3.2 · Fixes before coding".

1. ID is asked from **all** receivers. V3.2 still says only for laptops and similar items.
2. "Volunteers will look" became "AI looks first, then us, in 1-2 days".
3. There are demo-only parts: the demo menu, demo photos, and an account picker in place of Google's screen.
4. Item photos are taken from the Figma screens at a small size, so they look softer.
5. Icons are redrawn as vectors to match, so line shapes differ slightly.
6. Short messages (toasts) appear at the top, so they never cover the main button.
7. "একটু বদলাতে হবে" (D5.2) opens the normal editor instead of an edit box on the same screen.
8. The faint pattern on the splash screen and the weekly "নতুন হাতে পৌঁছেছে" line on home are left out. That line needs real numbers.
9. The admin panel is not built.

The comparison was made by eye against saved Figma screenshots of the main screens, not pixel by pixel.

## Tests

`tests/flows.py` clicks through 19 flows and fails on any page error or a page wider than the screen. GitHub runs them on every push in Chrome (360px) and in WebKit, the engine of iPhone Safari (390px), and opens the APK on an Android 14 emulator.

```sh
pip install playwright
npm run build:web && python3 tests/serve.py 8099 &
python3 tests/flows.py 360
```
