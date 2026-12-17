# Marginalia

Marginalia is a cozy, library-themed study-space web app. Supabase provides email/password authentication, unique usernames, and account library sync. Guest preview remains in the current browser.

## Run it

Open `index.html` in a modern browser, or serve this directory locally:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Configure real sign-in

1. Create a Supabase project and enable the **Email** provider under **Authentication → Providers**.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). Run the updated file again if the project was configured previously: it adds the private library sync and study-cache tables and their access policies.
3. For Vercel deployment, add these environment variables in **Project Settings → Environment Variables**:

   - `MARGINALIA_SUPABASE_URL`: the Supabase **Project URL**
   - `MARGINALIA_SUPABASE_ANON_KEY`: the Supabase **publishable key** (or legacy anon key)

   Apply them to the Production and Preview deployments, then redeploy. The Vercel build creates `auth-config.js` from these values, or uses the existing configured `auth-config.js` if neither variable is set. Both variables are also needed for the optional AI endpoint.
4. In Supabase **Authentication → URL Configuration**, set the Site URL to your deployed Marginalia URL and add that URL plus `http://localhost:8000` to the allowed redirect URLs.
5. Run the Vercel redeploy, then sign up with your name, a unique username, email, and password. If email confirmation is on, confirm the message before signing in.

For local development, put the same Project URL and publishable/anon key in the root `auth-config.js`. Do not use a service-role key.

The Supabase JavaScript client is bundled with the site during the Vercel build, so sign-in does not depend on a third-party script CDN being reachable.

The Supabase publishable/anon key is intended for browser use. **Never put a service-role key or database password in `auth-config.js` or any frontend file.** Keep Row Level Security enabled; the included schema limits profile access to its owner.

Signed-in changes are saved locally and synced to Supabase; the sync status is shown at the top of the app. If different devices edit at once, sync pauses rather than silently overwriting changes. Use **Profile & settings → Review sync options** to download a local backup and choose a copy. Guest data is separate and does not transfer or sync automatically. Clearing browser data can remove unsynced or guest work.

## Optional AI study guide

The on-device fill-in-the-blank guide works without a key. To enable the optional Gemini guide, deploy `api/study.js` on Vercel and set `GEMINI_API_KEY`, `MARGINALIA_SUPABASE_URL`, and `MARGINALIA_SUPABASE_ANON_KEY` as Vercel environment variables. Run the updated SQL schema first for the per-user study cache. Students choose whether to send class notes to Google for each request; they should not send sensitive information. AI output can be inaccurate and should be checked. Google and Vercel free tiers have limits and may change or incur charges depending on account settings; no paid service is required for the local fallback.

## Publish a preview with GitHub Pages

This static front end can be previewed from GitHub Pages: open the repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save. The site URL will appear on the Pages settings screen.

## Enable Google Classroom assignment sync

The Google Classroom connector runs on Supabase Edge Functions; OAuth secrets and encrypted refresh tokens stay server-side.

1. In Google Cloud Console, enable the **Google Classroom API**, configure the OAuth consent screen, and add your account as a test user while the app is in testing.
2. Create an OAuth client ID of type **Web application**. Add this exact authorized redirect URI: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/google-classroom`.
3. Link the Supabase project and run `supabase/schema.sql` in its SQL Editor to add the private token and one-time OAuth state tables.
4. Set Edge Function secrets (replace each placeholder with its value):

   ```sh
   supabase secrets set \
     GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID \
     GOOGLE_CLIENT_SECRET=YOUR_GOOGLE_CLIENT_SECRET \
     APP_URL=https://YOUR_DEPLOYED_MARGINALIA_URL \
     TOKEN_ENCRYPTION_KEY=YOUR_BASE64_ENCODED_32_BYTE_KEY
   ```

   Generate the encryption key with `openssl rand -base64 32`. Never place the Google client secret, encryption key, or Supabase service-role key in the browser or Git.
5. Deploy the function with `supabase functions deploy google-classroom`.
6. In Marginalia, sign in, open **Study resources → Manage Google Classroom**, connect your account, then sync assignments. Google consent may be limited to test users until the OAuth app is verified.

The connector requests read-only access to course lists and your coursework. It syncs published assignments into local postcard reminders; descriptions are limited to 2,000 characters, and assignment links open on Google Classroom. Disconnecting removes the connection and locally synced Classroom reminders. Manual reminders are kept.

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
- Editable vision board with text boxes, font choices, image upload, and a Canva link
- Study session timer, optional Pomodoro, reflections, a flippable checkout card, and a searchable/exportable session history
- Ambient rain/fire sounds generated in the browser
- Personal study room setup with a local session launch and session history
- Postcard-style notification browser and manually entered assignment reminders
- Optional Google Classroom OAuth connector for published assignment syncing (requires setup above)
- ACT, SAT, and AP resource links
- Optional microphone recording and browser speech recognition where supported
- Daily quote/vocabulary reminder while the site is open

## Prototype limitations

Authentication and library sync require Supabase setup. Guest data is local only. Large images and recordings can exceed browser or database limits; recordings are limited to 2 MB. The study room is a private focus setup, not a shared room; live collaboration, chat, shared annotations, and friend connections are not available. Shared Community Shelf pages are visible to all signed-in users; share only material you have permission to share and never personal information. The suggestion box stores private suggestions in the user's library; it does not send them to a developer. Google Classroom syncing requires the setup above; Schoology and other platforms are not integrated. Live transcription depends on browser support and permission.

Before a student-facing launch, review privacy, consent, accessibility, and child-safety requirements. The Community Shelf has no moderation or reporting controls and is not suitable for a public student-facing launch without those safeguards. Do not store sensitive student information in this prototype.
