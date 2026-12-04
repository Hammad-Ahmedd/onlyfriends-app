I want to add a landing page for my Android app "OnlyFriends" to this website, at https://hammad-ahmed.com/onlyfriends

First, look through this codebase to understand the framework, how routes/pages are created, how styles are done, and how the site is deployed. Add the page following the same conventions. Do not change or break any existing pages.

## About the app (use this for the page content)

- Name: OnlyFriends (one word, capital O and F). Tagline: "Find people nearby, privately."
- It is a mobile app I built for my Design and Analysis of Algorithms (DAA) course, BS Computer Science, 4th semester. Built with React Native (Expo) and Supabase.
- Features:
  1. People Nearby: see people around you who chose to be visible, within 100 m, 250 m, 500 m, 1 km or 2 km.
  2. Privacy modes: Approximate (about 50 m), Region only (about 100 m area), or Exact live location. Your exact GPS never leaves your phone unless you choose Exact.
  3. Temporary visibility: be discoverable for 15 min, 30 min, 1 hour, or until you turn it off.
  4. Live map with distances, updated in real time.
  5. Profiles with photo, bio and interests, plus interest matching and mutual connections.
  6. Follow, mutual follow detection, and private real-time chat.
  7. Crowd detection: finds groups of people using grid cell counts, without exact positions.
  8. Block anyone: blocked users cannot find, see or message you.
  9. Email verification with a 6-digit code and password reset.
  10. Algorithm Analysis dashboard inside the app.
- Algorithms (good for a "How it works" or "Under the hood" section):
  - Spatial hashing: the map is split into grid cells, so a search only checks nearby cells instead of every user.
  - KD-tree: splits space in halves to skip whole regions.
  - Top-K with a max-heap: keeps the K closest people in O(log K) per candidate.
  - Haversine formula for real distances.
  - Benchmark result (100,000 users, 500 m radius, top 10): Brute force checked 100,000 users per search (5.2 ms), spatial hash checked about 537 (0.12 ms), KD-tree checked about 50 (0.03 ms). All results were 100% correct compared to brute force.
- Platform: Android only for now (APK download, not on Google Play yet). No iPhone version yet.

## Download link

Put these values in one config object at the top of the page file so I can change them later:

- APK_URL = "https://github.com/Hammad-Ahmedd/onlyfriends-app/releases/latest/download/OnlyFriends.apk"
- PAGE_URL = "https://hammad-ahmed.com/onlyfriends"
- VERSION = "1.0.0", SIZE = "about 85 MB", UPDATED = "November 2026"

Do NOT add the APK file to the git repository (it is too big). It is hosted on GitHub Releases.

## Download button behavior (important)

Detect the device with the user agent on the client side:

1. Android phone: the button downloads the APK directly (link to APK_URL). Under the button show a small note: "Android 7.0 or newer. If your phone warns about installing from unknown sources, tap Settings and allow it for your browser."
2. iPhone or iPad: do not download. Open a small popup: "OnlyFriends is Android only for now. An iPhone version may come later." with a Close button.
3. Desktop or laptop: open a popup (modal) with:
   - Title: "Scan to download on your Android phone"
   - A QR code that points to PAGE_URL + "?download=1"
   - Small text under it: "Open your phone camera and point it at the code."
   - A secondary link: "Or download the APK file directly" linking to APK_URL
   - A Close button. Close on Escape key and on clicking outside. Trap focus while open.
4. When the page is opened with ?download=1 on an Android phone, start the APK download automatically once (and still show the page). On other devices, ignore it.

Generate the QR code in the page (use a small, well-known QR library that fits this stack, for example "qrcode" or "qrcode.react", or an inline SVG generator). Do not use a third-party QR image API.

## Page design

Clean and modern, matching my app's style:
- White / very light gray background (#F4F5F7), white rounded cards (radius 24px), soft shadows.
- Text near-black #111114, muted gray #8B909A.
- Primary buttons: black pill buttons with white text.
- Pastel accents for feature icons and tags: mint #CDF3E0 (text #1F9D68), sky #D3EAFB (#1F7FC4), pink #FFD9E7 (#D6467C), lemon #FFF1BD (#A67C00), lilac #E6E2FF (#6A5CD6).
- Font: Inter (or the site's existing font if Inter is not available).
- Logo: for now the logo is just the text "OnlyFriends" in extra-bold black on a white rounded square. Recreate it with HTML/CSS.
- Fully responsive. Looks great on phones first.

Sections, in order:
1. Hero: logo, big title "OnlyFriends", tagline, short line "See who's around you, chat, and stay private.", the main Download button ("Download for Android"), and the version, size and update info. On the side (desktop) or below (mobile), a simple phone mockup made with CSS showing a list of 3 nearby people cards with distances like "23 m away", "About 150 m", "About 400 m".
2. Features grid (the features above, each with an icon in a pastel circle).
3. How it works, 3 steps: "Turn on visibility", "See who's nearby", "Follow and chat".
4. Privacy section: explain the three privacy modes and blocking.
5. Under the hood: the algorithms and the benchmark numbers, with a simple bar comparison made in CSS.
6. Install guide for Android: 1) Tap Download, 2) Open the downloaded file, 3) Allow installs from your browser if asked, 4) Open OnlyFriends and create an account.
7. FAQ: Is it free? (yes), Why is it not on Google Play? (student project, coming later maybe), Does it work on iPhone? (not yet), Is my location safe? (privacy modes explained), Why does my phone warn me? (normal for apps installed outside Google Play).
8. Footer: "Built by Hammad Ahmed as a DAA course project", link back to the main site.

## Other requirements

- Page title: "OnlyFriends | Find people nearby, privately". Add a meta description and Open Graph tags.
- Add a link to this page from my projects section if the site has one (ask me first if unsure).
- Keep JavaScript small; no heavy animation libraries.
- No em dashes in any text.
- After building, run the site's build or lint command to make sure nothing breaks, and tell me exactly which files you created or changed and how to deploy.
