# OnlyFriends App Assets

- **Capture Date:** 2026-12-04
- **Device & Resolution:** Not captured (see *Screens Not Captured* below). Target fallback was Android emulator/device via `adb` (e.g., Pixel 6) or Expo Web at `390 × 844`.
- **Security Note:** No `.env` files, API keys, Supabase keys, passwords, tokens, or personal user data were copied into this folder.

---

## Brand Assets (`app-assets/brand/`)

- `icon.png` — Primary app icon (`1024 × 1024` PNG): extra-bold black "OnlyFriends" wordmark on a white background.
- `android-icon-foreground.png` — Android adaptive icon foreground layer (`1024 × 1024` PNG): "OnlyFriends" wordmark centered for adaptive masks.
- `android-icon-background.png` — Android adaptive icon background layer (`1024 × 1024` PNG): solid white background.
- `android-icon-monochrome.png` — Android adaptive monochrome icon layer (`1024 × 1024` PNG): monochrome wordmark for themed Android icons.
- `splash-icon.png` — Splash screen image (`1024 × 1024` PNG): "OnlyFriends" wordmark displayed on `#FFFFFF` splash background (`app.json`).
- `favicon.png` — Web favicon (`196 × 196` PNG).
- `OnlyFriends_LogoPreview_20261104.png` — Logo preview sheet (`1200 × 420` PNG) showing circular, rounded-square, and splash screen icon previews.
- `MISSING.md` — Lists missing brand asset formats (no `.svg` vector source or dark-mode icon variant in the repo).

---

## Screenshots (`app-assets/screens/`)

No screenshots could be captured in this environment yet (`0` files).

### Why Screenshots Could Not Be Captured
1. **No Android device or emulator available:** `adb` and the Android SDK/emulator are not installed on this Windows machine.
2. **Expo Web cannot run without modifying project dependencies:** `node_modules/` is not installed in the workspace, and `package.json` does not include `react-dom`, `react-native-web`, or `@expo/metro-runtime` required by `expo start --web` (and `react-native-webview` used in `LeafletMap.js` is native-only). Adding web packages would modify `package.json` / `package-lock.json`, which is disallowed when capturing the app unmodified.
3. **No test account credentials available:** Authenticated screens require signing in to the configured Supabase project. Creating a new account or seeding data would modify production data, and no dedicated test account credentials were provided.

### Complete Screen & Route Inventory (from Codebase)

All screens, sub-views, modals, and empty states defined in `App.js` and `src/screens/` to capture once an Android emulator/device (or Expo Web + test account) is available:

| Planned Filename | Screen / Route | Source File | Description |
| :--- | :--- | :--- | :--- |
| `01-splash.png` | Splash & initial loader | `app.json`, `App.js` | Native splash screen (`splash-icon.png`) and font/session `<Loader />` |
| `02-login.png` | Auth (`step: 'login'`) | `src/screens/AuthScreen.js` | Dark radar hero + email/password login sheet |
| `03-sign-up.png` | Auth (`step: 'signup'`) | `src/screens/AuthScreen.js` | Username, email, and password registration form |
| `04-verify-email.png` | Auth (`step: 'verify'`) | `src/screens/AuthScreen.js` | 6-digit email verification code input and resend timer |
| `05-forgot-password.png` | Auth (`step: 'forgot'`) | `src/screens/AuthScreen.js` | Email input to request a password reset code |
| `06-reset-code.png` | Auth (`step: 'reset'`) | `src/screens/AuthScreen.js` | Password reset OTP verification input |
| `07-new-password.png` | New Password | `src/screens/NewPasswordScreen.js` | Post-OTP password update screen with strength checklist |
| `08-home-nearby-list.png` | Tab: `Nearby` (List view) | `src/screens/NearbyScreen.js` | Greeting, `VisibilityCard`, List/Map segmented control, radius/Top-K/interest chips, spatial hash stats card, crowd toggle, and nearby user cards |
| `09-home-nearby-empty.png` | Tab: `Nearby` (Empty state) | `src/screens/NearbyScreen.js` | Empty state when no users are visible within radius |
| `10-home-gps-states.png` | Tab: `Nearby` (GPS/permission states) | `src/screens/NearbyScreen.js` | Permission denied, GPS off, and "Finding your location" states |
| `11-live-map.png` | Tab: `Nearby` (Map view) | `src/screens/NearbyScreen.js`, `src/components/LeafletMap.js` | Interactive Leaflet/OpenStreetMap WebView with user markers, radius ring, crowd overlays, and bottom people strip |
| `12-chats-list.png` | Tab: `Chats` | `src/screens/ChatsScreen.js` | Private conversations list with last message preview and timestamps |
| `13-chats-empty.png` | Tab: `Chats` (Empty state) | `src/screens/ChatsScreen.js` | "No messages yet" empty state |
| `14-chat-screen.png` | Stack: `Chat` | `src/screens/ChatScreen.js` | 1-on-1 real-time chat with message bubbles, day dividers, empty state ("Say hello"), and blocked banners (`i_blocked` / `blocked_me`) |
| `15-user-profile.png` | Stack: `Profile` | `src/screens/ProfileScreen.js` | Another user's profile: pastel hero, distance pill, Followers/Following/Shared stats, Follow/Message actions, Bio, Interests, Mutual Connections |
| `16-user-profile-blocked.png` | Stack: `Profile` (Blocked/Unavailable) | `src/screens/ProfileScreen.js` | Blocked user card with Unblock action, plus unavailable profile empty state |
| `17-analysis-dashboard.png` | Tab: `Analysis` | `src/screens/DashboardScreen.js` | Algorithm Analysis benchmark controls, winner cards, log-scale bar charts, full results, and complexity cards |
| `18-me-profile-settings.png` | Tab: `Me` | `src/screens/MeScreen.js`, `src/components/VisibilityCard.js` | Own profile hero, avatar picker, visibility toggle & timer (`15 min`, `30 min`, `1 hour`, `Until off`), Privacy Mode selector (`Approximate`, `Region only`, `Exact (live)`), Edit Profile form, Blocked Users list (and empty state), and Log Out button |
| `19-dialogs-and-toasts.png` | Global Modals & Toasts | `src/components/Dialog.js` | Custom modal dialogs (confirmations for exact location, block/unblock, cancel reset, log out; error/offline alerts) and floating top toasts |

> **Note on Navigation Structure:** The app does not have separate standalone screens for Settings or Followers/Following lists. Visibility settings, privacy mode, profile editing, blocked users, and logout are all integrated into `MeScreen`, while follower/following counts and mutual connections are shown on `ProfileScreen`.
