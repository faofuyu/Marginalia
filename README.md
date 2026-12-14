# Marginalia

Marginalia is a cozy, library-themed study-space web app. This repository contains a working browser-side starter with local profiles and study data.

## Run it

Open `index.html` in a modern browser, or serve this directory locally:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish a preview with GitHub Pages

This static front end can be previewed from GitHub Pages: open the repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save. The site URL will appear on the Pages settings screen.

## Included

- Name-based local entry, optional well-being check-ins, and study-method preferences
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

This is a front-end starter, not a production multi-user service. Data is saved in browser storage on the current device. Name entry is not secure authentication; uploaded images and recordings are local to the browser. Community posts and friend requests are demos, not shared between users. Google Classroom, Schoology, and other school-platform connections are not configured: real syncing needs registered OAuth apps, a secure backend, redirect URLs, and school/API permissions. The app links to provider setup guides; it does not pretend an account was connected. Live transcription depends on browser support and permission.

Do not use this prototype to store sensitive student information. Before launch, add real authentication, server-side storage, privacy controls, moderation/reporting, accessibility testing, and approved integrations.
