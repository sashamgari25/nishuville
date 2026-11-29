# Nishuville

**A personal portfolio and listening archive.**

Nishuville brings together software projects and a curated album collection in one responsive website. It has a public-facing React experience and a private Content Studio for maintaining projects, album metadata, reviews and ratings without rebuilding the site after every edit.

**Website:** https://nishuville.netlify.app/

> Content and admin features are backed by Firebase. The repository contains the website and infrastructure configuration, not the live Firestore database.

## What you can explore

- **Home:** An introduction, the two selected projects with the lowest project numbers (ordered left to right), and up to six of the highest-rated albums.
- **Projects:** A searchable project archive with multi-tag filtering, project descriptions, technologies and links.
- **Listening Room:** An album collection with weighted ratings, genre and minimum-rating filters, four sort modes, responsive layout and cursor-based pagination.
- **Album details:** Cover artwork, reviews and individual track ratings.
- **About:** Background and personal information.

The private **Content Studio** at `/manage` supports Google sign-in and album/project creation, editing and deletion. Album creation can import metadata and tracklists from MusicBrainz, and both editors support image URLs and previews.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, React Router, Vite, CSS |
| Content database | Cloud Firestore |
| Admin authentication | Firebase Authentication (Google) |
| Music metadata | MusicBrainz, with a same-origin proxy; Cover Art Archive for artwork |
| Hosting | Netlify (SPA hosting and MusicBrainz serverless function) |
| Tests and checks | Node.js test runner, Vitest, React Testing Library, ESLint |

## Run locally

**Requirements:** Node.js 24.12+ and npm. Firebase web configuration for the existing Nishuville Firebase project is also required.

```bash
cd react-app
cp .env.example .env.local
# Fill in the Firebase values in .env.local.
npm ci
npm run dev
```

Open the local URL printed by Vite. It may be `http://localhost:5173/` or another port if 5173 is already in use.

Before opening a pull request or publishing:

```bash
cd react-app
npm run lint
npm run test:all
npm run build
```

If `npm ci` reports that `package.json` and `package-lock.json` differ, run `npm install` once, review the resulting lockfile diff, and run `npm ci` again. Commit the updated lockfile if it changed.

### Environment variables

Copy `react-app/.env.example` to `react-app/.env.local` and set:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_ADMIN_UID
```

Do **not** commit `.env.local` or exported database backups. Firebase web configuration is exposed in browser builds; access control is enforced by **Firestore Security Rules**, not by hiding the web API key. The admin UID environment variable controls the dashboard interface, while Firestore rules independently restrict writes.

## Project layout

```text
nishuville/
├── README.md                    # This guide
├── docs/DEPLOYMENT.md           # Deployment, backups, maintenance, rollback
├── firebase.json                # Firebase CLI configuration
├── firestore.rules              # Database access control
├── firestore.indexes.json       # Firestore query indexes
├── netlify.toml                 # Netlify build/function settings
├── .github/workflows/           # Automated checks
└── react-app/
    ├── public/                  # Bundled static images and redirects
    ├── netlify/functions/       # Production MusicBrainz proxy
    ├── src/components/          # Public cards, editors and shared UI
    ├── src/pages/               # Routes, including /manage
    ├── src/hooks/               # Data hooks and UI behaviours
    ├── src/services/            # Firebase, content and API queries
    ├── src/utils/               # Ratings, indexing and selection rules
    └── package.json
```

## Content and editing

### Albums

Firestore collection: `albums`. Documents include identity/title/artist, cover, review, genres, holistic rating, track ratings and derived fields used for sorting, searching and filtering.

The displayed album rating uses the project's established weighted-rating utility. Sorting and browsing fields are recalculated when an album is saved through Content Studio. The Listening Room uses server-side page queries rather than downloading the whole album archive.

### Projects

Firestore collection: `projects`. Documents include a number, title, description, image, technologies, tags, links and the `featured` flag.

The homepage shows **at most two featured projects**, ordered by ascending `number`; a lower project number appears to the left. The private editor prevents selecting a third featured project. The Projects page itself displays the project directory and supports searching and tag filtering.

### Genre catalog and maintenance

Firestore document: `siteMetadata/listening-room`, which stores the genres offered in the Listening Room dropdown. Genres are added during normal album editing. **Removing or changing albums can leave unused genres in the catalog.** In `/manage`, open **Database maintenance → Rebuild content indexes** to recalculate the catalog from the albums that actually remain. This manual clean-up is intentional for now.

The same maintenance action rebuilds generated search and rating fields for existing documents. Export a database backup before using it for a major migration.

## How deployments work

Code changes require a Netlify build; ordinary changes to albums, ratings and projects are written directly to Firestore and don't need a website deployment. The public site uses scoped Firestore queries, while `/manage` uses authenticated administration and paginated searches.

GitHub is used for **source control**, not as a content database. The former Sveltia/GitHub CMS has been retired.

See **[Deployment and operations](docs/DEPLOYMENT.md)** for Firebase rules and indexes, Netlify environment settings, backups, release checks and recovery steps.

## Current limitations

- Uploaded files are not stored in Firebase Storage. Album covers and project images use external HTTP(S) URLs or bundled `/assets/` files; adding bundled artwork requires a code deployment.
- Genre labels are pruned by the manual content-index rebuild rather than automatically on deletion.
- Search is based on indexed prefixes, not typo-tolerant full-text search.
- A homepage limit of two featured projects is enforced in the public query and editor; it is not a global cross-document Firestore invariant against external concurrent writes.

The source tree is intentionally independent of the older HTML prototype and Sveltia CMS. Legacy content backups, if kept, should live outside the tracked repository.
