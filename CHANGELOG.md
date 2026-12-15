# Changelog

All notable changes to Lucky Seat are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.19.3] - 2026-12-16

### Changed

- Examples in the guide, READMEs and templates use made-up names only. The Settings templates now use `Tim Kantor` / `Office Team` as the sample Subtitle.

## [1.19.2] - 2026-12-16

### Fixed

- Seat map with a **Layout** tab: the hover border of a seat next to your own seat now shows on all four sides.

## [1.19.1] - 2026-12-16

### Fixed

- Seat map with a **Layout** tab: the hover and focus border of a seat now shows on all four sides.

## [1.19.0] - 2026-12-16

### Fixed

- **Seats Together**: when a group lists exactly as many seats as it has people, it uses those seats even if the numbers aren't consecutive, e.g. a 2×2 desk block `{Gita, Hadi, Indah, Joko} 15;16;23;24`. Before, this showed an error.

### Apps Script

- Supports exact seat sets for Seats Together. Apps Script: create a New version in Manage deployments.

## [1.18.0] - 2026-12-16

### Fixed

- **Seats Together**: seat numbers after a group can be separated by semicolons too, e.g. `{Gita, Hadi, Indah, Joko} 9;8;10;11`. Before, this showed a "Can't read" error.

### Apps Script

- Reads semicolons in Seats Together seat ranges. Apps Script: create a New version in Manage deployments.

### Changed

- Seat map with a **Layout** tab: seats next to each other join into one desk block, like the room plan. Aisles stay as gaps.

## [1.17.0] - 2026-12-16

### Added

- **Seats Together**: seat numbers after a group keep it within those seats, e.g. `{Gita, Hadi, Indah, Joko} 5-14`. The group still gets consecutive numbers, and where it sits in the range is drawn each day. Applies from **Limits Start**.

### Apps Script

- Supports seat ranges for Seats Together. Apps Script: create a New version in Manage deployments.

## [1.16.0] - 2026-12-16

### Added

- Optional **Layout** tab (`Denah`): type seat numbers in cells where they sit in the room, and the seat map on the draw page follows that layout. Empty cells are aisles, and `0` keeps an otherwise empty row or column as a gap. Seats missing from the layout show below it. The draw doesn't change.
- Templates `Layout-EN.csv` and `Denah-ID.csv`, and a guide section on the seat layout.

### Apps Script

- Reads the Layout tab and sends it to the site. Apps Script: create a New version in Manage deployments.

## [1.15.0] - 2026-12-15

### Changed

- **Shared Seats**: a pair doesn't repeat within a week (5 workdays). Before, only the previous workday's pairs were avoided. In Option 1 this changes past results of days with Shared Seats.

### Apps Script

- Shared Seats avoid pairs from the last 4 workdays. Apps Script: create a New version in Manage deployments.

## [1.14.0] - 2026-12-15

### Fixed

- **Shared Seats**: people who share a seat now also avoid the seat number they had on the previous workday, like everyone else. In Option 1 this changes past results of days with Shared Seats.

### Apps Script

- Shared Seats avoid the previous seat number. Apps Script: create a New version in Manage deployments.

## [1.13.0] - 2026-12-15

### Fixed

- With **Seats Together** set, members outside the groups were seated in Members tab order every day instead of being drawn. They are drawn again. In Option 1 this changes results from **Limits Start** on.

### Apps Script

- Fixes the draw with Seats Together. Apps Script: create a New version in Manage deployments.

## [1.12.0] - 2026-12-15

### Added

- Settings: **Shared Seats** (`Kursi Berbagi`) seats the listed people two per seat, e.g. `Kiki, Lina, Maya, Nanda`. Partners change each day, avoiding the previous workday's pairs. Each pair counts as one seat. Each person picks their own name to find the shared seat.
- Guide: how to let two people share one seat.

### Apps Script

- Supports Shared Seats. Apps Script: create a New version in Manage deployments.

## [1.11.1] - 2026-12-09

### Added

- Guide: how to seat some people next to each other with **Seats Together**.

## [1.11.0] - 2026-12-09

### Added

- Settings: **Seats Together** (`Kursi Berdekatan`) gives each group of members consecutive seat numbers, e.g. `{Adi, Budi, Citra} {Dewi, Eko}`. Where the group sits is still drawn each day. It applies from **Limits Start**, so earlier days keep their results.

### Apps Script

- Apps Script: create a New version in Manage deployments to use groups with Option 2.

## [1.10.0] - 2026-11-23

### Added

- Settings: **Limited Seats** (`Kursi Terbatas`) lets a member draw only from chosen seats, e.g. `Adi {8, 18, 23-24}`. Other members still get any free seat.
- Settings: **Limits Start** (`Batasan Mulai`) sets the first day Limited Seats apply. Results before that day stay the same.

### Apps Script

- Apps Script: create a New version in Manage deployments. Archived days in `Riwayat` never change.

## [1.9.1] - 2026-11-23

### Changed

- Seat list: fixed seats show a pin icon instead of the "Fixed" label. The label stays as the tooltip and for screen readers.

### Fixed

- Setup guide: the "Made by" line is centered and its links match the main page.

## [1.9.0] - 2026-11-20

### Added
- Footer credit: "Made by Karsawave.com" and a GitHub link to the source code.

## [1.8.2] - 2026-11-20

### Changed
- New typefaces: Archivo for text and IBM Plex Mono for numbers and codes (both SIL Open Font License). The JPG share images use them too.

## [1.8.1] - 2026-11-20

### Fixed

- The Settings paste templates (TSV) keep the Key / Kunci name and its value in separate cells again.

## [1.8.0] - 2026-11-20

### Added

- `Skipped Seats` / `Kursi Dilewati` setting: seat numbers left out of the draw (e.g. `5, 9, 12-14`). They stay empty and show as "not in use". Without `Seats`, enough seats are added to fit every member. Setting it changes all results in Option 1.
- The Members templates now include the `abaikan` / `ignore` column (`Yes` = left out of the draw, a number = fixed seat) and a `notes` column that explains it.

### Apps Script

- Supports `Skipped Seats`. Create a New version in Manage deployments. Archived days keep their results.

## [1.7.1] - 2026-11-16

### Removed

- The "Admin" link in the footer of the draw page, so members no longer see it. Admins open the setup screen by adding `?admin` to the site address.

## [1.7.0] - 2026-11-16

### Changed

- After the `List Opens` time, tapping a seat or pressing "Draw number" shows the name and number at once, with no shuffle or blur.

## [1.6.1] - 2026-11-16

### Fixed

- Tapping a seat on the map no longer shows the name for a moment before it blurs.

## [1.6.0] - 2026-11-16

### Added

- Optional `panggilan` / `nickname` column in the Members tab. When filled, the site shows only the nickname, so the real name never leaves the sheet. Fixed Seats can use the nickname.

### Apps Script

- Apps Script: create a New version in Manage deployments to use nicknames with Option 2.

## [1.5.0] - 2026-11-16

### Changed

- "Your name" is now a search box. Type a few letters to filter the list, then tap your name. Arrow keys, Enter and Esc also work.
- Tapping a seat on the map blurs the name while the number shuffles, then shows it together with the number.
- Names with three or more words get an initial for each extra word ("Ahmad Rofiq Hidayat" shows as "Ahmad R. H.").

### Apps Script

- Apps Script: create a New version in Manage deployments to get the new name format with Option 2.

## [1.4.0] - 2026-11-16

### Changed

- "Copy invite link" moved from the page footer to the links under the card. The footer now links to the setup guide.
- Names now show the first name plus the initial of the second word ("Ahmad Rofiq" shows as "Ahmad R."). Single-word names stay as they are. Fixed Seats written with the first name only ("Vina: 3") still match.

### Apps Script

- Apps Script: create a New version in Manage deployments to get the new name format with Option 2.

## [1.3.0] - 2026-11-16

### Fixed

- Names that start with an initial ("R. Andi Wijaya", "M Rizky") now show the first real name ("Andi", "Rizky") instead of "R.".

### Apps Script

- Apps Script: create a New version in Manage deployments to get the name fix with Option 2.

## [1.2.0] - 2026-11-16

### Added

- New setting `Daftar Dibuka` / `List Opens` (Manual mode). Before this time each member sees only their own seat after drawing; at this time the full list opens for everyone, without a reload. Leave it empty to keep the current behaviour.

### Apps Script

- Apps Script: create a New version in Manage deployments to use `List Opens` with Option 2.

## [1.1.8] - 2026-11-16

### Fixed

- Manual mode: the seat list, seat map and share buttons stay locked until the selected person presses "Draw number". Before, they opened as soon as anyone on the same phone had drawn.

## [1.1.7] - 2026-11-16

### Fixed

- Manual mode on a shared phone: each person now presses "Draw number" and sees the shuffle for their own name. Before, only the first person did.

## [1.1.6] - 2026-11-16

### Changed

- Manual mode: pressing "Draw number" now runs a short shuffle across the seat map that slows down and stops on your seat. The list and share buttons open after it stops.

## [1.1.5] - 2026-11-10

### Added
- A short demo GIF at the top of the README (English) and `docs/README.id.md` (Indonesian): pick a name, draw a number, get a seat.
- Promo video sources in `docs/promo/`: one template renders the Indonesian and English videos in 9:16 and 16:9, at 25 or 15 seconds, from real screens of the site.

### Fixed
- Phones narrower than about 410px (most Android phones and the iPhone mini/SE): the seat details next to the big number (Position, Drawn, Draw code) no longer run past the edge of the card. On a narrow screen each label now sits above its value.
- 320px screens: the "Draw number" button no longer runs past the edge of the card.

## [1.1.4] - 2026-11-10

### Changed
- Every screen now ends with the same footer: a divider, a back or main link on the left, another destination on the right, and the app version. This covers the setup guide, admin screens, the "Invite link needed" screen and the error screen.
- Setup guide: "Back to Admin" moved to the left of the footer, like on the other pages.
- Admin "Invite link ready": "Open draw page" moved from the link row into the footer as "← Draw page".

### Fixed
- Invite links no longer include `index.html` (`…/lucky-seat/?s=…` instead of `…/lucky-seat/index.html?s=…`) when the admin arrived from the setup guide.

## [1.1.3] - 2026-11-09

### Fixed
- Setup guide: the version line at the bottom is centered again (it was squeezed to the left).

## [1.1.2] - 2026-11-09

### Changed
- Apps Script now has its own API version (`API_VERSION` in `Code.gs`, `CODE_GS_API` in `version.js`), separate from the website version. Option 2 admins are asked to redeploy only when `Code.gs` changes, not after every website release. Scripts deployed from v1.0.0 on keep working without a warning.
- The "update Apps Script" warning text no longer shows version numbers.
- Day arrows: an active arrow is now filled with a clear border and bright icon; a disabled arrow stays faint, so the two are easy to tell apart.
- Seat map numbers are bigger and easier to tap: 36px tall on wide screens, and 6 per row at 40px on phones.

## [1.1.1] - 2026-11-09

### Changed
- Tapping a taken seat on the map now also switches "Your name" to that person, so the big number and details follow. Tapping an empty seat still shows "Seat 16: empty". The saved name only changes when picked from the dropdown.

## [1.1.0] - 2026-11-09

### Added
- Seat map numbers can be tapped to see who sits there ("Seat 05: Eka"); the same row is highlighted in the seat list. "Your name" stays unchanged.

### Changed
- The seat list is now a card, like the ticket above it.
- "Change data source" on the admin screen moved into the link row under the WhatsApp button.

## [1.0.2] - 2026-11-09

### Changed
- License copyright holder is now Karsa Wave (https://github.com/karsawave).
- The repository moved to the Karsa Wave organization. The site is live at https://karsawave.github.io/lucky-seat/, linked from both READMEs.
- CI uses the current GitHub Actions versions (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5), all on Node.js 24.

## [1.0.1] - 2026-11-09

### Added
- MIT license (`LICENSE`), with a License section in both READMEs.

## [1.0.0] - 2026-11-09

### Added
- Light/dark theme toggle next to the language switcher; follows the device by default and remembers the choice.
- Redesigned "Invite link needed" screen: numbered steps, paste-a-link box, and an admin card.
- App version shown in the footer of the app and the setup guide.
- Warning for admins when the deployed Apps Script version doesn't match the website.
- Automated test that checks `sheet.js` and `Code.gs` produce identical draws (`npm test`).
- `CHANGELOG.md`, English `README.md` and Indonesian `README.id.md`.

### Changed
- English is now the default language; Indonesian is the second language (EN | ID).
- Action-based colors: WhatsApp green, link blue, brand for the primary action, separate error red and warning amber.
- File names are now English: `panduan.html` → `guide.html`; templates carry a language suffix (`*-EN`, `*-ID`).
- Apps Script messages fall back to English when no language is set.
- WhatsApp seat-list message: title and date are now separated by `·` instead of a dash.
- README diagrams are now Mermaid (rendered by GitHub); writing cleaned up (no em dashes, no emoji in sentences).
- Old standalone prototype moved to `archive/lucky-seat.html`.
- Project layout: the whole website now lives in `public/` (pages, `config.js`, `assets/{css,js,img}`, `templates/`, `apps-script/Code.gs`); `README.id.md` and the archive moved to `docs/`. Site URLs are unchanged.
- Deployment: GitHub Actions now runs the tests and publishes `public/` to GitHub Pages on every push to `main`. **One-time setting:** Settings → Pages → Source: GitHub Actions.
- Added `.editorconfig` and `.gitattributes` (UTF-8, LF line endings).

### Fixed
- Switching language no longer shifts the layout.

### Apps Script
- `Code.gs` changed (version info, English fallback). Admins using Option 2: paste the new `Code.gs`, then **Manage deployments → New version**.
