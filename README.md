# the promise-links

A lightweight, single-owner link-in-bio app. This standalone Next.js project is separate from the sbwears storefront.

## Architecture

- **Next.js App Router** serves public profile pages and the private dashboard in one deployable application.
- **PostgreSQL + Prisma** store the owner account, profile, dated content cards, sessions, and basic analytics events in a persistent database.
- **Route Handlers** validate requests and enforce owner sessions for profile and link changes.
- Visitors can view profiles without signing in. The profile URL is `/{slug}`; slugs are lowercase and unique in the database.
- Link clicks pass through `/go/{linkId}` to record a click before redirecting. Profile views and clicks are timestamped without storing visitor IP addresses.
- The owner signs in with an email and password. Passwords are bcrypt-hashed; random session tokens are stored as hashes and sent only in HTTP-only, same-site cookies.

### Data tables

| Model | Purpose |
| --- | --- |
| `Admin` | One owner account and password hash |
| `AdminSession` | Hashed, expiring owner sessions |
| `Profile` | Unique URL slug, profile details, and appearance settings |
| `Link` | Destination, title, optional description/thumbnail/button label, visibility, and creation time |
| `AnalyticsEvent` | Profile-view and link-click counts |

Appearance settings are fields on `Profile`; a separate theme table is unnecessary for a personal site.

### Project structure

```text
src/app/
  [slug]/page.tsx             Public profile
  admin/login/page.tsx        Owner sign-in
  admin/page.tsx              Protected dashboard
  api/admin/...               Owner-only profile, link, and analytics endpoints
  api/admin/uploads/route.ts  Owner-only thumbnail uploads
  api/admin/video-uploads/   Owner-only MP4 preview uploads
  api/uploads/[filename]/    Public thumbnail images
  api/video-previews/        Public, range-enabled MP4 previews
  go/[id]/route.ts             Click tracking and redirect
src/components/
  link-card-media.tsx         Video preview, thumbnail, or fallback artwork
src/lib/
  auth.ts                     Session and same-origin checks
  instagram.ts                Recognizes Instagram Reel URLs
  prisma.ts                   Shared database client
  validation.ts               Request schemas
prisma/
  schema.prisma               PostgreSQL data model
  seed.mjs                    Create the initial owner and profile
```

## Run locally

1. Create a PostgreSQL database and copy `.env.example` to `.env` in the project root.
2. Set `DATABASE_URL` to the pooled connection string and `DIRECT_URL` to the direct connection string. Also set `ADMIN_EMAIL`, a unique `ADMIN_PASSWORD` (at least 12 characters), and `PROFILE_SLUG`.
3. Generate Prisma Client, create the PostgreSQL tables, and create the owner/profile:

   ```powershell
   npm run db:generate
   npm run db:migrate:deploy
   npm run db:seed
   ```

4. Start the development server:

   ```powershell
   npm run dev
   ```

Visit `http://localhost:3000/admin/login` to sign in and `http://localhost:3000/{PROFILE_SLUG}` to view the public page.

The migration command applies the checked-in PostgreSQL migrations to a fresh database. Use `npm run db:migrate -- --name <migration-name>` when developing a schema change. The seed command creates or updates the single owner account from `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `PROFILE_SLUG`; use a unique password of at least 12 characters. Keep `.env` private; never commit database URLs or credentials. Links display newest first.

Each public link appears in a responsive card grid with a required title, optional description, preview media, and a button. Set custom button text per link, or leave it blank to use **Access the link**. Cards show four columns on wide screens and three on mobile. To show a video-only preview, upload an MP4 (up to 30 MB) or provide a direct HTTPS video URL; it plays muted, loops, and uses an optional thumbnail as its poster. Instagram URLs remain the click-through destination, but Instagram does not provide a supported video-only preview source, so the owner must provide the preview video. Clicking the video or button opens the saved destination through the click-tracking redirect. You can also paste an HTTPS thumbnail URL or upload a JPEG, PNG, or WebP image up to 5 MB. Uploaded media is stored in the ignored `data/uploads/` folder.

## Deployment

For Vercel, create a managed PostgreSQL database (for example, Neon) and set `DATABASE_URL` to its pooled connection string and `DIRECT_URL` to its direct connection string in Vercel. Set `ADMIN_EMAIL`, a new unique `ADMIN_PASSWORD` (at least 12 characters), and `PROFILE_SLUG` there too, for the Production environment. Add the same variables to your local `.env` (keep that file private), then run `npm run db:migrate:deploy` and `npm run db:seed` so the schema and owner are created in the hosted database. Redeploy after setting the Vercel variables. Environment variables alone do not create the owner or database tables. The previous SQLite file at `prisma/dev.db` is left untouched but is no longer used; its data is not automatically copied to PostgreSQL. Uploaded media also needs persistent disk or object storage when deploying, since Vercel's function filesystem is ephemeral. Use HTTPS in production; the session cookie is marked `Secure` automatically in production.

Before exposing the sign-in endpoint publicly, add a deployment-compatible rate limit for login attempts. The current version has strong password hashing, opaque expiring sessions, same-site cookies, and same-origin checks for state-changing endpoints, but no distributed rate limiter.

## Current feature scope

- Profile name, bio, public slug, and remote profile-image URL
- Add/edit/delete and enable/disable website and social link cards
- Newest-first card ordering, optional descriptions, customizable button labels, and video/thumbnail previews
- Custom video uploads (MP4; 30 MB maximum), video URLs, thumbnail uploads (JPEG, PNG, or WebP; 5 MB maximum), and HTTPS image URLs
- New-tab preference, three themes, background color, button style, and type style
- Live preview and public responsive profile
- Basic all-time profile-view and per-link-click counts

Custom domains, detailed visitor breakdowns, and advanced analytics are intentionally out of scope for this personal-use version.
