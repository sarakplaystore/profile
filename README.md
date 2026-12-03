# Profile Manager

A local-first people directory: create, search, filter, pin, edit and export team profiles.
Built with React 18 + TypeScript + Vite, no backend required — everything persists in
`localStorage`, so it works offline and deploys as a static site.

![stack](https://img.shields.io/badge/React-18-149eca) ![stack](https://img.shields.io/badge/TypeScript-5-3178c6) ![stack](https://img.shields.io/badge/Vite-6-646cff)

## Features

- **Directory views** — responsive card grid or dense table, remembered between visits.
- **Search & filters** — full-text search across name, role, department, location, bio and
  skills, plus department, status and sort controls.
- **Saved views** — All profiles, Pinned and Online counts in the sidebar, with per-department
  counts that update as you edit.
- **Create / edit** — validated form with inline errors, duplicate-email detection, status
  toggle, skills-as-tags, and social links (GitHub, LinkedIn, website).
- **Photos** — upload an image; it is centre-cropped, resized to 256×256 and stored as a
  compact data URL. With no photo, a deterministic gradient avatar with initials is generated.
- **Profile drawer** — full detail view with click-to-copy email, `mailto:` / `tel:` links and
  record metadata.
- **Delete with undo** — confirmation dialog, then an undo action in the toast.
- **Import / export** — JSON export of the whole directory; import merges by email and skips
  duplicates instead of overwriting.
- **Keyboard shortcuts** — `/` focuses search, `N` opens a new profile, `Esc` closes dialogs.
- **Accessible** — labelled controls, focus trapping in dialogs, focus restoration, visible
  focus rings and `prefers-reduced-motion` support.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle in dist/
npm run preview  # serve the production build
```

The app starts with eight sample profiles. **Restore sample data** in the footer resets the
directory at any time, and all state can be cleared with the export/import round-trip.

## Project structure

```
src/
├─ App.tsx                  # shell, state, filtering, dialogs
├─ components/              # card, row, drawer, form, modal, toasts, icons
├─ data/seed.ts             # sample directory + department list
├─ lib/utils.ts             # ids, initials, avatars, dates, validation helpers
├─ lib/usePersistentState.ts# debounced localStorage-backed state hook
└─ styles.css               # design tokens + layout
```

## Data model

```ts
interface Profile {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  tags: string[];
  status: "active" | "away" | "offline";
  avatar: string;          // data URL or ""
  favorite: boolean;
  socials: { github?: string; linkedin?: string; website?: string };
  createdAt: string;
  updatedAt: string;
}
```

Exported files look like `{ "exportedAt": "...", "profiles": [ ... ] }`; a plain array of
profiles is also accepted on import.

## Deploying

Any static host works. On Vercel: framework preset **Vite**, build command `npm run build`,
output directory `dist`.
