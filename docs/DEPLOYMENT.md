# Deployment and operations

This guide covers routine releases and maintenance for Nishuville's React frontend, Firestore content store and Netlify-hosted MusicBrainz proxy. It is intended to remain useful after the Firebase migration, not just for one release.

## 1. Before a release

Use Node.js 24.12+ (see `react-app/.nvmrc`). From the repository root:

```bash
cd react-app
npm ci
npm run lint
npm run test:all
npm run build
cd ..
git diff --check
git status --short
```

If `npm ci` reports an out-of-sync lockfile, run `npm install` inside `react-app`, review `package-lock.json`, then rerun `npm ci` and the checks. Only commit dependency changes you intended.

Make sure secrets, `.env.local`, exported Firestore JSON and local backups are not staged. `git ls-files react-app/.env.local` must produce no output. `git diff --check` must produce no warnings.

### Browser checks

On the Vite local URL, verify:

- Home: no more than two featured projects, ordered from lower to higher project number, plus the correctly ranked albums.
- Projects: search and tag filters, image and outbound link behaviour.
- Listening Room: counts, four sorts, genre/minimum-rating filters, pagination and empty collection.
- Album details: real Firestore document, track ratings, review and route navigation.
- Content Studio `/manage`: allowed admin sign-in, album/project create/edit/delete, import, preview and search.
- Small-screen navigation and layout.

Tests are valuable, but they do not replace a real browser check against the live Firebase project.

## 2. Firebase: rules, indexes and content metadata

The repository root contains `firebase.json`, `firestore.rules` and `firestore.indexes.json`.

`firestore.rules` must contain the **correct administrator Authentication UID**, replacing `REPLACE_WITH_YOUR_ADMIN_UID`. The UID comes from the account's `VITE_FIREBASE_ADMIN_UID`, not an email address. **Do not publish rules with the placeholder.** Review the rules before every rules deployment.

Firebase CLI does not need a global install. From the repository root:

```bash
npx --yes firebase-tools@latest login
npx --yes firebase-tools@latest deploy --only firestore:rules,firestore:indexes --project nishuville-6433a
```

Deploying Firebase rules or indexes does **not** deploy the website. New composite indexes may remain **Building** for a period; queries that depend on them need the status **Enabled**.

After introducing new derived Firestore fields or migrating existing records, sign in to `/manage`, open **Database maintenance**, and use **Rebuild content indexes**. Verify the homepage and Listening Room afterward. Normal album creates/edits maintain their query indexes automatically.

### Genre dropdown after deleting albums

The genre catalog is stored at `siteMetadata/listening-room`. Regular editing can append genres, but deletion does not automatically remove genres no longer used by any album. Run **Rebuild content indexes** whenever you want the dropdown to reflect only current albums. This is the chosen maintenance workflow, not an indication that albums remain in Firestore.

## 3. Back up current Firestore content

Before major changes, open `/manage` → **Database maintenance** → **Export Firestore backup**. Store the downloaded JSON safely **outside the repository**.

The export covers album and project documents at that moment. The genre catalog is a derived record and can be regenerated with the rebuild action. Historical JSON snapshots are not necessarily the same as today's Firestore database.

A JSON export is a recovery copy, **not a one-click database restore tool**. If restoring becomes necessary, validate the exported schema and use an authenticated migration script or Firebase Console to put documents back; confirm IDs and query fields before turning traffic back on.

## 4. Netlify configuration

The source site is served at https://nishuville.netlify.app/. The root `netlify.toml` configures:

| Setting | Value |
| --- | --- |
| Base directory | `react-app` |
| Build command | `npm run build` |
| Publish directory | `dist` (relative to base) |
| Functions directory | `netlify/functions` (relative to base) |

In the existing Netlify site's environment settings, make sure these variables are available to the **build** and have the same values as the working local `.env.local`:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_ADMIN_UID
```

Do not commit actual values to documentation or `.env` files. Also check Firebase Console → Authentication → Settings → **Authorized domains** for `nishuville.netlify.app` and any custom domain. Local development requires localhost authorization.

The same-origin `/api/musicbrainz` endpoint is proxied by Vite locally and routed to a Netlify Function in production. Test search/edition import **on the deployed domain**, not just locally.

## 5. Release the site

Check which Git branch Netlify is configured to deploy. From repository root:

```bash
git status --short
git diff --check
git add -A
git diff --cached --check
git diff --cached --stat
# Review the staged diff before continuing:
git diff --cached --name-status
```

After confirming the staging area contains only intended source/config/docs changes:

```bash
git commit -m "Prepare Nishuville for production"
git push
```

Pushing to the Netlify production branch starts a site build. Publishing code does not overwrite Firestore album/project documents, but altered database rules can affect what clients can read or write. Avoid repeated speculative deployments; fix and test locally first.

### Post-deployment smoke test

On the **live** site, check `/`, `/projects`, `/listening-room`, an existing album detail route and `/manage`. Verify two-featured limit and ordering, real album counts/ratings, Google admin sign-in, MusicBrainz lookup, and that an admin content update appears on the public site without another Netlify build. If no albums exist, verify the empty state is clear and error-free.

## 6. Routine content operations

- **Add/edit an album:** `/manage` → Albums. MusicBrainz metadata import is optional; review title, edition, cover, tracklist, ratings, genres and review before saving.
- **Add/edit a project:** `/manage` → Projects. Add images using a URL or a file already in `react-app/public/assets/`; set its number and featured status. No more than two may be featured through Content Studio.
- **Delete content:** Use typed-title confirmation. Export a backup first if the deletion matters; deletion is permanent unless recovered.
- **Refresh genres or derived fields:** Run Database maintenance → Rebuild content indexes. This also removes stale genre labels after deletion or retagging.
- **Add local image assets:** Add the file to `react-app/public/assets/`, reference it using `/assets/...`, and deploy a new site build. Existing external image URLs don't require that.

## 7. Recovery and troubleshooting

| Symptom | Check |
| --- | --- |
| Firestore reports `query requires an index` | Firebase Console → Firestore → Indexes; deploy `firestore.indexes.json` and wait for **Enabled**. |
| Listening Room shows 0 when Firestore contains albums | Check for errors first; verify derived `browseKeys` exist. Run Rebuild content indexes if albums came from older imports. |
| Old genres remain after album deletion | Run Rebuild content indexes. |
| Firebase admin cannot sign in or save | Authorized domain, `.env.local`/Netlify variables, authenticated UID and deployed rules. |
| MusicBrainz works locally but not live | Test `/api/musicbrainz` Netlify Function routing, deployment logs and provider response. |
| `npm ci` fails | Compare `package.json` and lockfile; run `npm install`, then `npm ci`. |
| Netlify build fails | Inspect build logs, environment variables, configured base directory and Node version. |

### Rollback

Revert the website commit or publish a known-good Netlify deploy. Source rollback does **not** undo Firestore writes. For data loss, recover from a verified export with a controlled restoration process. Firebase rules/index changes are managed separately from website releases; if they caused the failure, restore the last known-good rules/index configuration and deploy it explicitly.

## 8. Known boundaries

- Admin UI restrictions are not a substitute for Firestore Security Rules. The two-featured limit is enforced in the application and homepage selection, not by a cross-document Firestore constraint.
- MusicBrainz and Cover Art Archive are external services. Imports may fail or return incomplete editions; manual correction remains supported.
- Artwork uses remote URLs or bundled assets. Direct user uploads to Firebase Storage are not configured.
- Listening Room uses indexed cursor pagination; random access to an arbitrary unvisited page is not available.
- Project directory uses a scoped subscription while the page is open and filters the available projects client-side. Reassess this if the project archive grows substantially.
- Prefix search is not full-text or typo-tolerant search. Monitor Firestore reads, index storage and usage as the album library grows.
