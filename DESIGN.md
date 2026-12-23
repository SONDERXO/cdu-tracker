# Design rules

Approved on December 23, 2026: a mix of the Tiles and Headline mockups. The tokens live in `app/globals.css`. Use them instead of new values.

## The idea

A blue and white tool that tells a nursing student what to do next. It is a website that also works well on phones. Apple's website is the inspiration for the space, the short headlines and the rounded buttons. Never copy its pages, images or font.

## Every screen

1. **One job.** If a screen needs a second job, make a second screen.
2. **One big plain line on top** that says where the student stands: "3 things to do." or "8 cases to go."
3. **One focal point.** Only one tile per screen is large and dark. On a phone, its main button shows without scrolling.
4. **"Log a case" is always there**, in the menu.
5. The menu is a blue panel on the left, and a blue header at 900 px and below. No hidden menu, no bottom tab bar.
6. Reading order, keyboard order and visual order are the same.

## The tour

A first visit opens `/start`: a blue page like the login page, then the site with practice cases, then a choice of color, then a choice of how to begin. It has the student's own color.

- It uses the real screens, not pictures of them, so it is never out of date. Nothing a student does there is saved, and the first page says so.
- Only the big line and the sentence under it talk. The line says what the screen is for, or what was just finished. The sentence says what to do and names the button. No pop-ups, no arrows, no dimmed screen.
- What to press next has a soft band around it. Everything else works too, and the next step follows from what is done, not from a step count.
- In the color step the blue page is only half open. The other half is the page itself, so light and dark show too. This choice is saved for real, and the page says so.
- "Skip" is there during the practice. Settings opens the tour again, without the color step: Settings has the colors.

## Size

`--zoom` in `app/globals.css` sets the size of everything: 0.8 on laptops, 0.9 at 900 px and below. Every size in this file is before zoom, so 18 px text shows as 14.4 px on a laptop. Use `--screen` for the height of the window, never `100dvh`.

A screen that nearly fits must fit. In laptop windows of 840 px high and less, `--space-6`, `--space-7`, `--row` and `--title-l` shrink in steps, and only at 640 px and less does `--zoom`. Use those tokens for the space between parts and for lines of a list, not fixed sizes. Long lists on a phone may scroll.

## Color

Color has a meaning. It always comes with a word or an icon too, so nobody has to rely on color.

| Token | Value | Use |
|---|---|---|
| `--blue` | `#1A5AE0` | Verified cases, main buttons, the menu |
| `--blue-press` | `#1347BE` | Hover on blue |
| `--navy` | `#0C2F7E` | Needs you now: unsigned or returned cases. Also the current menu item |
| `--white` with a blue outline | `#FFFFFF` | Waiting for the teacher |
| `--pale` | `#DCE7FB` | Empty: not done yet. Also hover on white |
| `--mist` | `#F1F5FC` | Quiet tiles |
| `--ink` | `#0E1B33` | Text |
| `--grey` | `#55657F` | Second-level text |
| `--field` | `#6583C8` | Outline of input fields |
| `--on-navy` | `#D5E1FB` | Second-level text on navy |
| `--select` | `#BFD4FB` | Text the visitor has selected |

There is no red or green. An error is bold text next to the control that caused it.

**Presets, on the Settings screen:** Teal `#0B7A75`, Green `#1F7A3D`, Berry `#B0235F`, Rust `#B4470F`, Slate `#3B4A63`, each with light or dark. A preset swaps the tokens at the top of `app/globals.css`. The meaning stays the same. The login page is always blue.

So that dark mode works, use `--page` for the background of a page or a field, `--raised` for the moving part of a switch, and `--link` for blue text, thin lines and small marks. Use `--white` only on the accent color.

## Type

Albert Sans everywhere. Weights: 400 for text, 500 and 600 for emphasis, 700 for the name and the counter. Headings have tight letter spacing, but never below -0.04em.

| Token | Size | Use |
|---|---|---|
| `--title-l` | 60 px, 44 px on phones | The one big line |
| `--title-m` | 38 px, 30 px on phones | Title of the focal tile |
| `--title-s` | 26 px | Tile titles |
| `--text-lead` | 20 px, 18 px on phones | The sentence under the big line |
| `--text-l` | 18 px | Text |
| `--text-m` | 17 px | Buttons |
| `--text-s` | 16 px | Smallest text anywhere |
| `--figure` | 150 px, 104 px on phones | The one number of the large tile: a countdown, or how many are done |

## Space, corners, depth

- **Space:** `--space-1` to `--space-8` are 4, 8, 12, 16, 24, 32, 40 and 72 px. Use small steps inside a group and large steps between groups.
- **Corners:** `--round-s` 14 px for fields, `--round-m` 18 px for menu items, `--round-l` 24 px for case blocks, `--round-xl` 32 px for tiles, `--round-full` for buttons.
- **Depth:** tiles are flat. `--shadow` is only for the moving part of a switch. Never put a tile inside a tile.

## Motion

`--quick` (150 ms) for hover and press, `--slow` (600 ms) for the countdown bar, both with `--ease`. Motion shows a change and nothing else, with one exception: confetti (`components/confetti.ts`) falls once when a student marks something as done or signed, also their own to-do. It uses the blues, never blocks a click, and is for those moments only. In the tour, the band around what to press next beats three times. A choice switches color at once, so its text stays readable. All motion stops when the visitor's device asks for less.

Lines of a list glide to their new place in 300 ms (`useGlide` in `components/hooks.ts`), so a student sees where something went. A tap must still count while they move, so never use the browser's view transitions for this. Those are only for the blue page of the tour, which closes into the menu and opens again at the end, halfway for the color and then all the way. A ticked line stays 0.7 seconds first: the next one must not jump away from under a quick finger.

## Controls and states

- Four button styles: `solid` (the main action), `outline` (second action), `white` and `ghost` (the same two on a dark tile). One main action per tile.
- Everything you can press is at least 44 px high and wide on phones, after zoom. Use `--tap`.
- Every control shows hover, press, keyboard focus and busy ("Saving…"). A text field shows focus only in the color of its border, without the ring.
- After a save, the keyboard moves to the next control, and the big line is read out by screen readers.
- Every screen has a loading, an empty and an error state. The empty state offers the next step. The error state says what to do.
- Of the empty blocks in a row, only the next one can be pressed and says "Log it". The others are outlines.
- A case from the Excel tracker without its details counts, but looks unfinished: a blue outline on the page color, "Done" and "Add details".
- Undo is better than "Are you sure?".
- What a student wrote opens in its place when they tap it. "Remove" is in there, so one wrong tap deletes nothing.
- Native controls first: a real date field, a real select. The likely days (today, tomorrow, next week) come before the calendar. A due date is never in the past, but a late to-do may keep the one it has.

## Words

Short, plain and friendly. Say what to do ("Get your assisted delivery signed"), not what the system thinks ("Status: pending"). Buttons name their action. Put a time in words: "until 9:40 tonight". A deadline at 1 am is "tonight", not "tomorrow".

The small line under the heading may be warm and a little funny: "All caught up. Go eat something." Those lines live in `lib/voice.ts`. Never joke about a deadline, a patient or an error.

## Logo

An original white stallion (`Stallion` in `components/icon.tsx`), always white on the accent color: small beside the name, and large at the bottom of the menu. Never use the logo of a school or a team. There is no mascot.

The large one reacts, and on a phone the small one does. When confetti falls, its ear flicks twice. When nothing is left to do, it closes its eye and lowers its ear. It does nothing else.

## Never

Gradients, glows, glass effects, emoji as icons, small labels above headings, stripes on one side of a box, invented numbers or reviews, streaks or leaderboards.
