# Marginalia

Marginalia is a cozy, library-themed study-space web app. Supabase provides email/password authentication and unique usernames. Study content is currently saved locally in the signed-in user's browser.

## Run it

Open `index.html` in a modern browser, or serve this directory locally:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Configure real sign-in

1. Create a Supabase project and enable the **Email** provider under **Authentication → Providers**.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). It creates a private profile table, enforces unique usernames, and adds a profile automatically when an account is created.
3. Copy the project's **Project URL** and **publishable/anon key** into `auth-config.js`:

   ```js
   window.MARGINALIA_SUPABASE_CONFIG = {
     url: "https://YOUR_PROJECT.supabase.co",
     anonKey: "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
   };
   ```

4. In Supabase **Authentication → URL Configuration**, set the Site URL to your deployed Marginalia URL and add that URL plus `http://localhost:8000` to the allowed redirect URLs.
5. Commit and publish `auth-config.js`, then sign up with your name, a unique username, email, and password. If email confirmation is on, confirm the message before signing in.

The Supabase publishable/anon key is intended for browser use. **Never put a service-role key or database password in `auth-config.js` or any frontend file.** Keep Row Level Security enabled; the included schema limits profile access to its owner.

## Publish a preview with GitHub Pages

This static front end can be previewed from GitHub Pages: open the repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save. The site URL will appear on the Pages settings screen.

## Included

- Supabase email/password sign-up and sign-in with display name and unique username
- Optional well-being check-ins and study-method preferences
- Subject books, formatted notes, highlights, margin/sticky notes, and lined/grid/dotted pages
- Dashboard banner image upload (resized for browser storage) and editable subject covers
- Editable vision board with text boxes, font choices, image upload, and a Canva link
- Study session timer, optional Pomodoro, reflections, a flippable checkout card, and a searchable/exportable session history
- Ambient rain/fire sounds generated in the browser
- Community-room mockup with host no-chat setting, annotation examples, and demo friend/stamp interactions
- Postcard-style notification browser and manually entered assignment reminders
- ACT, SAT, and AP resource links
- Optional microphone recording and browser speech recognition where supported
- Daily quote/vocabulary reminder while the site is open

## Prototype limitations

Authentication and profile identity use Supabase once configured. Study data, notes, images, and session history still live in local browser storage scoped to the Supabase user ID; they do not sync across devices and can be lost when browser data is cleared. Uploaded images and recordings are local to the browser. Community posts and friend requests are demos, not shared between users. Google Classroom, Schoology, and other school-platform connections are not configured: real syncing needs registered OAuth apps, a secure backend, redirect URLs, and school/API permissions. Live transcription depends on browser support and permission.

Before a student-facing launch, add server-side storage with per-user access policies, real shared community services, privacy controls, moderation/reporting, accessibility testing, and approved school-platform integrations. Do not store sensitive student information in this prototype.
