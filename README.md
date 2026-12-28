# Marginalia

Marginalia is a cozy, library-themed study-space web app. Supabase provides email/password authentication, unique usernames, account personalization survey responses, and account library sync. Guest preview remains in the current browser.

## Run it

Open `index.html` in a modern browser, or serve this directory locally:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Configure real sign-in

1. Create a Supabase project and enable the **Email** provider under **Authentication → Providers**.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). Run the updated file again if the project was configured previously: it adds the personalization survey field to profiles plus the private library sync and study-cache tables and their access policies.
3. For Vercel deployment, add these environment variables in **Project Settings → Environment Variables**:

   - `MARGINALIA_SUPABASE_URL`: the Supabase **Project URL**
   - `MARGINALIA_SUPABASE_ANON_KEY`: the Supabase **publishable key** (or legacy anon key)

   Apply them to the Production and Preview deployments, then redeploy. The Vercel build creates `auth-config.js` from these values, or uses the existing configured `auth-config.js` if neither variable is set. Both variables are also needed for the optional AI endpoint.
4. In Supabase **Authentication → URL Configuration**, set the Site URL to your deployed Marginalia URL and add that URL plus `http://localhost:8000` to the allowed redirect URLs.
5. Run the Vercel redeploy, then sign up with your name, a unique username, email, and password. If email confirmation is on, confirm the message before signing in.

For local development, put the same Project URL and publishable/anon key in the root `auth-config.js`. Do not use a service-role key.

The Supabase JavaScript client is bundled with the site during the Vercel build, so sign-in does not depend on a third-party script CDN being reachable.

The Supabase publishable/anon key is intended for browser use. **Never put a service-role key or database password in `auth-config.js` or any frontend file.** Keep Row Level Security enabled; the included schema limits profile access to its owner.

Signed-in notebooks, sessions, shelves, decorations, pennants, and other library changes are saved locally and synced to Supabase; the sync status is shown at the top of the app. A previously signed-in account can use its cached library offline; a first sign-in needs a connection. Changes retry when the browser comes back online. If different devices edit at once, sync pauses rather than silently overwriting changes. Use **Profile & settings → Review sync options** to download a local backup and choose a copy. Guest data is separate and does not transfer or sync automatically. Clearing browser data can remove unsynced or guest work.

Offline profile edits are stored as drafts and retried on reconnection. A username is not reserved until Supabase accepts it. If the account profile changed elsewhere or the username is taken, review the saved draft in **Profile & settings**. Email and password changes require a connection.

Create an account with a display name and unique username; sign in using email and password. Your name and username appear in the app and can be changed in **Profile & settings**. Profiles remain private to their owner; friend discovery and connections are not yet available.

Choose **Add a shelf** to create and name your own shelves before adding books. Use **Organize shelves** below the bookshelf to move existing books, or **Move book to shelf** inside a notebook. Moving an archived book to a shelf restores it; its notes and pages stay with the book. Existing shelves containing books remain available, including older default shelves.

Delete a book from **Organize shelves** or inside its notebook. After confirmation, its notes, pages, quizzes and recordings are permanently removed; study history and published community copies remain.

Start a study session to browse methods, choose a pace, and optionally adjust its study and break lengths. Editing the open-ended stopwatch turns it into a timed cycle. Interleaving requires at least two selected subjects and rotates them each focus period (or every ten minutes in an open-ended session). The timer can be minimized while you use the library; wrap up to save the session.

## Optional AI study guide

The notebook's **Simplify Notes** and **Make Practice Quiz** buttons work without a key. The local simplifier extracts key excerpts rather than rewriting them, and the local quiz creates multiple-choice and fill-in prompts; review both against the original. Results are cached per page and regenerated only when notes change.

To enable optional plain-English AI explanations, analogies, and quizzes, deploy `api/study.js` on Vercel and set `GEMINI_API_KEY`, `MARGINALIA_SUPABASE_URL`, and `MARGINALIA_SUPABASE_ANON_KEY` as Vercel environment variables. Run the updated SQL schema first for the per-user study cache. Signed-in students choose whether to send class notes to Google for each uncached request; guests and offline users use the local tools. Do not send sensitive information. AI output can be inaccurate and should be checked. Google and Vercel free tiers have limits and may change or incur charges depending on account settings.

## Publish a preview with GitHub Pages

This static front end can be previewed from GitHub Pages: open the repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save. The site URL will appear on the Pages settings screen.

## Import a calendar

Export an `.ics` file from your calendar, then choose **Study resources → Import .ics calendar**, or use the same option in the desk bell. The file is read in your browser and its events and dated tasks become reminders. Re-importing updates matching UIDs without removing other reminders; it does not subscribe or sync changes automatically. Dates are shown in the file's original timezone. Recurring, cancelled, incomplete and unsupported entries are skipped and counted in the import result.

This update removes the unused external-classroom connector from the codebase. If an earlier version was deployed, remove its server-side function and revoke its provider credentials separately; applying this schema does not delete existing tables or connections.

## Included

- Supabase email/password sign-up and sign-in with display name and unique username
- Guest preview, account library sync, and two comfort palettes
- Reader survey, study prescription, skippable guide, and an about/science page
- Categorized and custom shelves, pennants, archives, cumulative rewards, and opt-in read-only Community Shelf pages
- Class Notes and What I Know tabs, local practice prompts, flashcards, review dates, and mind maps
- Profile settings to update display name, username, email address, and password
- Optional well-being check-ins and study-method preferences
- Subject books, formatted notes, highlights, margin/sticky notes, and lined/grid/dotted pages
- Dashboard banner image upload (resized for browser storage) and editable subject covers
- Dashboard widget wall with a required Quiet Hours Slip and optional, reorderable calendar, photo frame, reminders, session stamps, vocabulary, inspiration, and sounds. Calendar reminders also appear in the desk bell; widget preferences and photos use the existing library storage and sync.
- Editable vision board with text boxes, font choices, image upload, and a Canva link
- Study session timer, optional Pomodoro, reflections, a flippable checkout card, and a searchable/exportable session history
- The dashboard's Quiet Hours Slip resets at local midnight; past days and their reflections remain available as flippable Checkout Cards. Existing history is retained, including records with an unrecognized older date format.
- Ambient rain/fire sounds generated in the browser
- Personal study room setup with a local session launch and session history
- Postcard-style notification browser, manual reminders, and `.ics` calendar import
- ACT, SAT, and AP resource links
- Optional microphone recording and browser speech recognition where supported
- Daily quote/vocabulary reminder while the site is open

## Prototype limitations

Authentication and library sync require Supabase setup. Guest data is local only. Large images and recordings can exceed browser or database limits; recordings are limited to 2 MB. The study room is a private focus setup: reading-room presence, friend connections and invitations, live collaboration, chat, and shared annotations are not available. Its empty states do not indicate whether other people are online. Shared Community Shelf pages are visible to all signed-in users; share only material you have permission to share and never personal information. The suggestion box stores private suggestions in the user's library; it does not send them to a developer. Calendar imports are snapshots, not live subscriptions. Live transcription depends on browser support and permission.

Before a student-facing launch, review privacy, consent, accessibility, and child-safety requirements. The Community Shelf has no moderation or reporting controls and is not suitable for a public student-facing launch without those safeguards. Do not store sensitive student information in this prototype.
