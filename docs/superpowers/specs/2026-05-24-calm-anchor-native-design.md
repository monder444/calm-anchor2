# Calm Anchor — Native App Design Spec

**Date:** 2026-05-24  
**Last updated:** 2026-05-26  
**Status:** Implemented (MVP)  
**Platform:** Android (Expo managed workflow)  
**Source of truth:** `Calm Anchor-web-codebase.xml`, `calm-anchor-prd.md`, `DESIGN.md`

---

## 1. Overview

Calm Anchor is a mobile-first AI mental wellness companion built as a native Android app using React Native + Expo. The app preserves full feature parity with the existing web implementation while translating all browser-specific patterns (routing, audio, camera, speech, storage) to their native Expo equivalents.

The product is a supportive wellness tool, not a clinical app. It helps users detect stress early, regulate in the moment, and build small daily recovery habits through four pillars: stress sensing (VibeScan), rapid interventions (Shield + Anchor), guided content (Meditations), and multi-persona AI therapist chat with crisis safeguards.

---

## 2. Decisions & Constraints

| Decision | Choice | Rationale |
|---|---|---|
| Platform | Android only (MVP) | Scoped for initial release; iOS post-MVP |
| Navigation | Expo Router v6 (file-system) | Modern Expo standard, mirrors web route structure |
| Styling | `StyleSheet.create` + `useColors()` hook | Avoids NativeWind compile complexity; hot-reload friendly |
| Theme switching | `makeStyles(c: ColorScheme)` factory pattern | Styles recompute only on theme change via `useMemo` |
| Animation | react-native-reanimated v4 | Native-thread performance; replaces Framer Motion |
| Gradients | expo-linear-gradient | Tile/card gradient backgrounds |
| State persistence | AsyncStorage (prefs) + expo-secure-store (auth tokens) | Replaces localStorage |
| AI backend | Direct Gemini API from client | Free tier (30 req/min, 1500/day); bypasses Supabase edge function |
| Supabase | Deployed project + edge functions | Auth, DB, analyze-face, meditation-audio |
| Therapist avatars | Bundled PNG assets (`assets/therapist-*.png`) | Original AI portrait images from web app |
| VibeScan | Camera face scan (expo-camera) | Preserved from web app; falls back to simulated |
| Voice | TTS + STT in MVP | expo-speech (TTS) + @react-native-voice/voice (STT) |
| Navigation tabs | 4 tabs: Home · Anchor · Therapist · Tools | Settings accessible via icon in top-right of all tab screens; VibeScan/Shield/Nudge launch from Home |
| Profile | Transparent modal at `/profile-edit` | Name + photo edit; `expo-image-picker` for photo |

---

## 3. Tech Stack

### Runtime
| Package | Version | Purpose |
|---|---|---|
| `expo` | ~54.0.0 | Managed workflow toolchain |
| `react` | 19.1.0 | UI framework |
| `react-native` | 0.81.5 | Native bridge |
| `expo-router` | ~6.0.23 | File-system routing |
| `typescript` | ~5.9.2 | Type safety |

### Native Modules
| Module | Version | Purpose |
|---|---|---|
| `expo-camera` | ~17.0.10 | VibeScan front-camera capture |
| `expo-speech` | ~14.0.8 | TTS for Shield prompts and therapist voice mode |
| `@react-native-voice/voice` | ^3.2.4 | STT for therapist voice input |
| `expo-av` | ~16.0.8 | Meditation audio streaming |
| `expo-haptics` | ~15.0.8 | Haptic rhythm in Shield, task completion |
| `expo-image-picker` | ~17.0.11 | Profile photo selection from camera/library |
| `expo-linear-gradient` | ~15.0.8 | Tile and card gradient backgrounds |
| `expo-secure-store` | ~15.0.8 | Supabase auth token storage |
| `expo-font` | ~14.0.11 | Plus Jakarta Sans + Playfair Display |
| `expo-linking` | ~8.0.12 | Deep links, tel/web URLs in Safety screen |
| `react-native-reanimated` | ~4.1.1 | Spring animations, breathing orbs, screen entries |
| `react-native-safe-area-context` | ~5.6.0 | Safe-area insets for Android nav bar |
| `react-native-svg` | 15.12.1 | Wellness gauge SVG |
| `@react-native-async-storage/async-storage` | 2.2.0 | Persisted app preferences |
| `@supabase/supabase-js` | ^2.106.1 | Auth, database, edge function calls |
| `lucide-react-native` | ^0.475.0 | Icon set |
| `nativewind` | ^4.1.23 | `useColorScheme()` integration only |

### AI
- **Model:** `gemini-2.0-flash-lite` (Google Gemini free tier)
- **Client:** `lib/gemini-client.ts` — direct HTTPS POST to Generative Language API
- **Key:** `EXPO_PUBLIC_GEMINI_API_KEY` in `.env.local` (gitignored)
- **Limits:** 30 req/min, 1500 req/day on free tier
- **Turn normalization:** `normalizeForGemini()` merges consecutive same-role messages and ensures conversations start with a user turn

---

## 4. Project Structure

```
calm-anchor/
├── app/
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── reset-password.tsx
│   ├── onboarding.tsx
│   ├── profile-edit.tsx          ← transparent modal, name + photo edit
│   ├── nudge.tsx                 ← coping exercises screen
│   ├── (tabs)/
│   │   ├── _layout.tsx           ← bottom tab navigator
│   │   ├── index.tsx             ← Home
│   │   ├── anchor.tsx            ← Anchor micro-tasks
│   │   ├── therapist.tsx         ← Therapist Select
│   │   └── settings.tsx          ← Settings
│   ├── vibescan.tsx              ← full-screen modal
│   ├── shield.tsx                ← full-screen modal
│   ├── meditations/
│   │   ├── index.tsx             ← meditation list
│   │   └── [id].tsx              ← meditation player
│   ├── therapist/
│   │   ├── [id].tsx              ← therapist intro
│   │   └── [id]/chat.tsx         ← therapist chat
│   ├── safety.tsx
│   ├── wearable.tsx
│   ├── +not-found.tsx
│   └── _layout.tsx               ← root stack, auth guard, font loading
├── assets/
│   ├── therapist-aria.png        ← bundled portrait (AI-generated)
│   ├── therapist-maya.png
│   ├── therapist-noah.png
│   ├── therapist-luna.png
│   └── therapist-ethan.png
├── components/
│   ├── ui/
│   │   ├── AmbientOrbs.tsx
│   │   └── (other shared UI primitives)
│   ├── BottomTabBar.tsx          ← custom tab bar with Ghost Mode label support
│   └── CrisisCard.tsx            ← full-screen, non-dismissible
├── hooks/
│   ├── use-auth.tsx
│   ├── use-colors.ts             ← returns ColorScheme based on current theme
│   ├── use-profile.ts
│   ├── use-speech.ts             ← wraps expo-speech + @react-native-voice
│   └── use-meditation-player.ts  ← wraps expo-av
├── lib/
│   ├── app-state.tsx             ← React Context + AsyncStorage persistence
│   ├── stress-engine.ts          ← biometric classification logic
│   ├── therapists.ts             ← 5 persona definitions with local avatarSource
│   ├── gemini-client.ts          ← direct Gemini API client
│   ├── crisis-keywords.ts        ← crisis language detection
│   ├── meditations.ts            ← meditation library data
│   ├── anchor-tasks.ts           ← micro-task definitions
│   └── wearable-service.ts
├── theme/
│   ├── colors.ts                 ← dark + light ColorScheme token maps
│   └── shadows.ts
├── supabase/
│   ├── functions/
│   │   ├── _shared/ai-client.ts
│   │   ├── therapist-chat/       ← deployed but bypassed (client uses Gemini directly)
│   │   ├── analyze-face/
│   │   └── meditation-audio/
│   └── migrations/
├── .env.local                    ← gitignored; EXPO_PUBLIC_* keys
├── app.json
├── babel.config.js
├── tsconfig.json
└── package.json
```

---

## 5. Navigation Hierarchy

```
Root Stack (_layout.tsx)
├── (auth) group              → unauthenticated users
│   ├── login
│   ├── register
│   └── reset-password
├── onboarding                → authenticated, onboarded === false
├── profile-edit              → transparent modal, presentation: 'transparentModal'
├── nudge                     → pushed screen (no tabs)
└── (tabs) group              → authenticated + onboarded === true
    ├── Home (index)
    ├── Anchor
    ├── Therapist Select
    └── Settings

    Modal/push stack (presented over tabs):
    ├── vibescan              ← full-screen modal
    ├── shield                ← full-screen modal
    ├── safety                ← pushed from Settings / Home recommendations
    └── wearable              ← pushed from Settings

    Push stack from Therapist tab:
    ├── therapist/[id]        ← intro screen
    └── therapist/[id]/chat   ← chat screen

    Push stack from Home / Anchor:
    ├── meditations/          ← list
    └── meditations/[id]      ← player
```

**Route guard logic:**
- Unauthenticated → redirect to `/login`
- Authenticated + `onboarded === false` → redirect to `/onboarding`
- Authenticated + `onboarded === true` → redirect to `/(tabs)/`

---

## 6. Screen Specifications

### 6.1 Auth (login / register / reset-password)
- Email + password sign-in and sign-up.
- Google OAuth via Supabase (`expo-web-browser` for OAuth redirect).
- Password reset sends email; `reset-password` handles the deep link.
- On auth success: check `onboarded` in AppState → route accordingly.

### 6.2 Onboarding
7-screen full-screen pager (no bottom tabs), slide-transition animation via `FadeInRight/FadeOutLeft` (forward) and `FadeInLeft/FadeOutRight` (back). Progress bar at top with 7 segments filled up to the current step.

- **Step 1 — Welcome:** `StarLogo` (80px), product title + tagline, amber-bordered safety card (crisis reminder + 988 crisis line), "Get started" primary button, "Just look around" secondary link that skips all steps and calls `setOnboarded(true)` with defaults.
- **Step 2 — Goals:** Multi-select chips for 6 focus areas (Anxiety & worry, Stress & burnout, Low mood, Panic attacks, Sleep issues, Emotions & relationships). Chips toggle with a checkmark and primary-tint background. "Continue" / "Skip for now" button at bottom. On advance: `setGoals(selectedGoals)` + `setConcern(selectedGoals.join(' '))`.
- **Step 3 — Style:** Two mode cards (Gentle support / Active coaching) with icon backgrounds. Tapping a card calls `setAppStyle(id)` and immediately advances.
- **Step 4 — Sensors:** Two `Switch` toggle rows (Camera VibeScan, Wearable stress detection) in a card container with a divider between them. Privacy link → `Alert.alert()` with full health-data explanation. Toggles directly call `setVibeScanEnabled` / `setWearableStressEnabled`. "Continue" button advances without saving new data (toggles already persisted reactively).
- **Step 5 — Notifications:** Three preset option cards (Daily check-in / Supportive nudges / No notifications). Tapping calls `setNotificationPreset(id)` and immediately advances.
- **Step 6 — Therapist (optional):** Compact therapist cards in a `ScrollView`. Recommended persona badge driven by `getRecommendedId(selectedGoals)`. Selected card shows primary border + `LinearGradient` overlay + checkmark circle. "Continue with [Name]" button triggers Supabase `user_therapist_preferences` upsert then advances. "Skip for now" advances without upsert.
- **Step 7 — Tour:** Four pillar cards (Home, Anchor, Tools, Therapist) with colored icon backgrounds and one-line descriptions. "Go to Home" calls `setOnboarded(true)` + `router.replace('/(tabs)')`.

On complete: writes `onboarded = true` to AppState + AsyncStorage, navigates to `/(tabs)`.

### 6.3 Home
- Time-based greeting using `firstName` from AppState (e.g. "Good morning, Martin").
- **Top-left avatar**: circular `Image` if `profilePhotoUri` is set, otherwise initials `View`. Purple dot badge. Tapping navigates to `/profile-edit`.
- **State card**: current classification label, description, wellness gauge.
- **"Scan My Vibe" button**: primary CTA, navigates to VibeScan modal.
- **Quick Actions grid**: 4 square tiles (`TILE_SIZE = (screenWidth - 40 - 12) / 2`). Each tile has a `LinearGradient` background, spring press animation (`useSharedValue` + `withSpring` to scale 0.93 on press).
- **Suggested for You**: horizontally scrollable recommendation cards tailored to current state. Includes "The Nudge" card routing to `/nudge`.
- `AmbientOrbs` component behind all content.
- No floating action button or tab badge.

### 6.4 VibeScan (modal)
- Full-screen modal (`presentation: 'modal'`).
- **Disabled state**: if `AppState.vibeScanEnabled === false`, the screen renders a friendly "VibeScan is Off" view with a camera icon, explanation text, and an "Open Settings" button that navigates to `/(tabs)/settings`. No camera access is attempted.
- **Enabled state**: requests camera permission via `expo-camera`; falls back to simulated scan if denied. Front camera preview with progress ring overlay (30-second countdown). On completion: captures frame → base64 → invokes `analyze-face` edge function. On result: classification card with label, description, stress index, and navigation suggestions. On error: falls back to stress-engine mock snapshot.
- Idle screen explanation: "The camera reads your facial expression in real time to estimate your emotional state. No images are stored or used for identification. You can turn VibeScan off at any time in Settings."
- Swipe-down or X button cancels and returns to Home.

### 6.5 Shield (modal)
- Full-screen calming modal, dark background, large breathing orb (Reanimated scale loop).
- **Mode toggle**: Brave Voice ↔ Grounding Guide (respects `AppState.shieldMode`).
- **Brave Voice mode:**
  - Timed spoken prompts via `expo-speech`.
  - Breathing orb animates in sync (expand inhale, contract exhale).
  - Haptic rhythm via `expo-haptics.impactAsync` on inhale cue.
  - Mute button silences TTS; animation + haptics continue.
  - 5-round session then completion screen.
- **Grounding Guide mode:**
  - 5-4-3-2-1 sensory prompts one at a time; user taps "Done" to advance.
  - Affirming completion message on final step.
- "End session" button always visible.

### 6.6 Anchor
- Plant growth progress card (animated fill bar, emoji plant stages).
- Micro-task list (8 tasks: sit up, open window, drink water, 4 breaths, stretch, sunlight, gratitude, meditate).
- Tap to complete → haptic → task row animates checked → plant growth increments via `completeWin()`.
- Completed tasks tracked as an array of IDs in `AppState.completedWins`.
- "Meditate" task deep-links to Meditations list.

### 6.7 Nudge (coping exercises)
- Standalone screen at `/nudge` (pushed from Home, no tabs visible).
- Three exercises:
  - **Box Breathing** — 120 seconds, 4-step cycle (inhale 4s / hold 4s / exhale 4s / hold 4s).
  - **Cold Water Splash** — 60 seconds, step instructions for cold-water face splashing.
  - **5-Minute Walk** — 300 seconds, outdoor movement prompt.
- Each exercise card in idle state: spring press animation, `LinearGradient` background.
- Active state: animated countdown timer (`formatTime` → `'M:SS'`), cycling step instructions, pulsing ring animation (`withRepeat(withSequence(withTiming(1.08), withTiming(1.0)), -1)`).
- Back navigation to Home.

### 6.8 Profile Edit (transparent modal)
- Presented as transparent modal over Home (`presentation: 'transparentModal'`, `animation: 'fade'`).
- `Animated.View` with `SlideInUp.springify()` entrance animation.
- Shows current photo as circular `Image` or initials fallback.
- "Change photo" row → `expo-image-picker` action sheet (Camera / Library).
- First name text input.
- Save button calls `setFirstName` + `setProfilePhotoUri` in AppState.
- Tap outside dimmed backdrop to dismiss.

### 6.9 Meditations (list + player)
- **List screen**: scrollable cards with title, subtitle, duration, icon, semantic color. Each card shows two metadata badges below the loading indicator:
  - **Online badge**: wifi icon + "Streams online" (muted style) — indicates audio is not cached locally.
  - **Tone badge**: color-coded pill — "Very calming" (teal), "Neutral" (muted), "Emotion-focused" (amber).
  - Tone assignments: Breathing Meditation, Short Body Scan, Body Scan for Sleep → Very calming; Body & Sound, Breath Sound Body, Complete Meditation → Neutral; Working with Difficulties, Loving Kindness → Emotion-focused.
- **Player screen**: artwork area with color background, title, play/pause, progress bar (seekable), elapsed/remaining time, skip ±15s, volume slider.
- Audio via `expo-av`, streamed from `meditation-audio` edge function URL.
- Graceful offline/error message if audio unavailable.

### 6.10 Therapist Select
- Header: "AI Therapists" title + Settings icon button (top-right, navigates to Settings).
- Intro copy: "Choose one guide to start — you can switch anytime." + conditional sub-copy showing recommended persona's name when a match exists.
- Disclaimer card (`AlertTriangle` + "AI wellness coaching — not a substitute for licensed therapy or crisis care").
- Scrollable list of 5 persona cards (tap-to-select, no immediate navigation):
  - **Unselected**: `ChevronRight` icon, standard border, no background tint.
  - **Selected**: 2px primary border, `LinearGradient` inner glow overlay (`StyleSheet.absoluteFill`), checkmark badge on avatar (absolute, bottom-right, primary background with white border), `selectedCircle` replaces `ChevronRight`.
  - **Recommended (unselected)**: `${c.primary}50` border color. "✦ Recommended for you" badge above the persona name.
  - Specialty chips (first 2) shown below description; chips use primary tint when card is selected.
- Always-visible "Continue with [Name]" / "Choose a guide above" button at the bottom. Disabled state uses muted style. Tapping triggers Supabase `user_therapist_preferences` upsert then navigates to Therapist Intro.
- Recommendation heuristic (`getRecommendedId`): iterates `THERAPISTS` checking `t.recommendedFor.some(kw => concern.toLowerCase().includes(kw))`; first match wins. Pre-selects recommended persona on first visit (no saved preference).
- `useEffect` on mount: reads `user_therapist_preferences` from Supabase for the current user; if saved, sets `selectedId`; if not saved but `recommendedId` exists, pre-selects it.

### 6.11 Therapist Intro
- Persona avatar (104×104, `borderRadius: 52`, `overflow: 'hidden'`), name, approach subtitle.
- Greeting text from `GREETINGS` map in `therapists` constant.
- Topic chips (10 topics, `FlatList` wrap): Anxiety, Stress, Meditation, Just need to talk, Sleep, Overthinking, Work pressure, Relationship stress, Self-esteem, Burnout.
- "Tap to Talk" primary button → chat screen with `voiceMode=1` param.
- "Start Text Session" secondary button → chat screen with no topic param.

### 6.12 Therapist Chat
- No `AmbientOrbs` (removed; caused distracting large circles in the chat UI).
- Header: back button, therapist avatar (36×36, `borderRadius: 18`), name + approach, TTS mute toggle, X (end session).
- Message bubbles: user (right, primary bg, white text) + assistant (left, muted bg, themed text).
- **`MarkdownText` component** renders `**bold**` syntax inline by splitting on `/(\*\*[^*]+\*\*)/g` and applying `fontWeight: '700'` to matched segments. Does not use `react-native-markdown-display`.
- AI calls: `callGemini(systemPrompt, history)` from `lib/gemini-client.ts`. Non-streaming — full response returned as a single string.
- **Android safe area**: `useSafeAreaInsets()` applied; `inputBar.paddingBottom = Math.max(insets.bottom, 8) + 8` so the input clears the gesture navigation bar.
- `makeStyles(c: ColorScheme, bottomInset: number)` factory takes bottom inset as second parameter.
- **Crisis interception**: `containsCrisisLanguage(text)` checked before each send; if matched, renders `CrisisCard` immediately without calling Gemini.
- **Text mode**: `TextInput` + send button.
- **Voice mode**: mic button + `expo-speech` TTS + `@react-native-voice/voice` STT; mic pulse animation (3 concentric rings).
- Session and messages persisted to `therapist_sessions` / `therapist_messages` in Supabase.

### 6.13 Settings
- Shield mode toggle: Brave Voice ↔ Grounding Guide.
- Notification style: Haptic only / Visual only / Both.
- Sensitivity slider: 1–5 with descriptive label.
- Theme toggle: Dark / Light (calls `setColorScheme` + persists via AppState).
- Ghost Mode toggle.
- **Sensors & AI section** (between Privacy & Data and Legal & About):
  - Section header with explanatory sub-note.
  - Camera VibeScan toggle row (`Camera` icon, purple tint): reads/writes `vibeScanEnabled` in AppState.
  - Wearable stress detection toggle row (`Activity` icon, teal tint): reads/writes `wearableStressEnabled` in AppState.
  - "How we handle your health data →" link below the card: opens `Alert.alert()` describing camera frame locality, wearable data locality, encrypted storage, and delete path.
- Safety Resources row → Safety screen.
- Wearable Setup row → Wearable screen.
- Reset Onboarding (confirm dialog + clear AppState).
- Sign Out (Supabase sign out + AppState reset).

### 6.14 Safety
- Crisis helplines: 988, Crisis Text Line (741741), Samaritans (116 123), findahelpline.com.
  - Phone numbers tappable via `Linking.openURL('tel:...')`.
  - Website links via `Linking.openURL`.
- Emergency info section.
- Privacy recap: on-device camera processing, no raw biometrics in Supabase, user-controlled deletion.

### 6.15 Wearable Setup
- Provider list: Google Fit, Oura Ring, Fitbit, Simulated Mode (Apple Health hidden on Android).
- Real providers show "Coming Soon" badge, disabled.
- Simulated Mode: 1.5s animated progress → "Connected" state.
- Disconnect option when connected.
- Connection state stored in AppState + AsyncStorage.

### 6.16 Ghost Mode
Toggled in Settings. Effects:
- Bottom tab labels: "Anchor" → "Tasks", "Therapist" → "Chat".
- Home state card: "Your Progress" → "Status"; state labels replaced with neutral text.
- Nudge section label: "Reflection" instead of mental-health framing.
- Does not change app icon or launcher label (post-MVP).

---

## 7. Theme System

### 7.1 Color Tokens

| Token | Dark hex | Light hex | Usage |
|---|---|---|---|
| `background` | `#0e0e17` | `#f4f4f8` | App background |
| `foreground` | `#e8eaf0` | `#1a1a2e` | Primary text |
| `card` | `#1a1a2e` | `#ffffff` | Surface |
| `primary` | `#8b5cf6` | `#7c3aed` | Brand purple |
| `secondary` | `#4361ee` | `#4361ee` | Indigo |
| `accent` | `#9d4edd` | `#7c3aed` | Violet |
| `muted` | `#1f1f35` | `#ededf5` | Subtle surface |
| `mutedForeground` | `#6b7299` | `#6b7299` | Secondary text |
| `amber` | `#f59e0b` | `#d97706` | Warnings, safety |
| `teal` | `#2dd4bf` | `#0d9488` | Calm/baseline |
| `destructive` | `#dc2626` | `#dc2626` | Errors, crisis |
| `border` | `#252540` | `#dddde8` | Hairlines |

Defined in `theme/colors.ts` as `DARK_COLORS` and `LIGHT_COLORS` objects. The `useColors()` hook reads the current NativeWind color scheme and returns the appropriate map.

### 7.2 Styling Pattern

Every screen follows this pattern:
```ts
const c = useColors();
const styles = useMemo(() => makeStyles(c), [c]);

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({ ... });
}
```
This ensures styles recompute only when the theme changes, not on every render.

### 7.3 Glass Card (native approximation)
`backdrop-filter: blur()` is unavailable in React Native. Glass effect uses:
- `backgroundColor: rgba(139, 92, 246, 0.08)` (dark) / `rgba(255,255,255,0.82)` (light)
- `borderRadius: 24`
- `borderWidth: 1`, `borderColor: rgba(255,255,255,0.12)`
- `elevation: 8` (Android shadow), `shadowColor: '#8b5cf6'`

### 7.4 Typography
- Body: Plus Jakarta Sans (weights 300–800) via `@expo-google-fonts/plus-jakarta-sans`
- Display: Playfair Display via `@expo-google-fonts/playfair-display`
- SplashScreen held until both fonts loaded via `expo-splash-screen`

### 7.5 Animations
- **Screen entries:** `FadeInDown`, `FadeIn` from Reanimated Layout Animations
- **Press spring:** `useSharedValue(1)` + `withSpring(0.93)` on `pressIn`, `withSpring(1)` on `pressOut`
- **Breathing orb:** `withRepeat(withTiming(1.15, {duration: 2500}), -1, true)`
- **Nudge pulse ring:** `withRepeat(withSequence(withTiming(1.08, {duration: 800}), withTiming(1, {duration: 800})), -1, false)`
- **Haptic rhythm:** `expo-haptics.impactAsync(ImpactFeedbackStyle.Medium)` on breathing cues

### 7.6 Ambient Orbs
Absolutely-positioned `View` elements with `borderRadius: 9999` and semi-transparent `backgroundColor` (10–15% opacity). Used on most screens. **Not used on the Therapist Chat screen** (removed due to visual interference with chat bubbles).

### 7.7 Quick-Action Tiles
Exact pixel-square dimensions: `TILE_SIZE = (Dimensions.get('window').width - 40 - 12) / 2`. Each tile has a `LinearGradient` background (`colors: ['transparent', glowColor]`, `start: {x: 0.5, y: 0.1}`, `end: {x: 0.5, y: 1}`).

---

## 8. State Management

### 8.1 AppState Interface

```ts
interface AppState {
  onboarded: boolean;
  firstName: string;                           // set via profile edit
  profilePhotoUri: string;                     // local URI from expo-image-picker
  concern: string;                             // goals joined as keywords for therapist heuristic
  goals: string[];                             // onboarding step 2 — selected focus area IDs
  appStyle: 'gentle' | 'full';                 // onboarding step 3 — support intensity
  notificationPreset: 'daily' | 'supportive' | 'none';  // onboarding step 5
  vibeScanEnabled: boolean;                    // onboarding step 4 + Settings → Sensors & AI
  wearableStressEnabled: boolean;              // onboarding step 4 + Settings → Sensors & AI
  pinEnabled: boolean;
  biometricEnabled: boolean;
  analyticsEnabled: boolean;
  theme: 'dark' | 'light';
  sensitivity: 1 | 2 | 3 | 4 | 5;
  ghostMode: boolean;
  shieldMode: 'brave' | 'safety';
  notificationStyle: 'both' | 'haptic' | 'visual';
  wearableConnected: boolean;
  vibeScanCalibrated: boolean;
  voiceMuted: boolean;
  completedWins: string[];                     // array of completed task IDs (not a count)
  plantGrowth: number;                         // 0–100
  // Not persisted — reset on app launch:
  currentState: StressClassification | null;
  sessionUnlocked: boolean;
  wearableMetrics: WearableMetrics | null;
  wearableProvider: WearableProvider | null;
}
```

### 8.2 Persistence
- All fields except `currentState`, `sessionUnlocked`, `wearableMetrics`, `wearableProvider` persisted to AsyncStorage under key `calm_anchor_state`.
- Non-persisted fields reset to `null` / `false` on every app launch.
- Theme change calls `setColorScheme(v)` (NativeWind) + `persist({ theme: v })` simultaneously.

### 8.3 Supabase Auth Integration
Custom storage adapter passed to `createClient`:
```ts
const ExpoSecureStoreAdapter = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};
```

---

## 9. Backend & Edge Functions

### 9.1 Therapist AI — Direct Gemini Client

AI calls for therapist chat go directly from the React Native client to Google's Generative Language API. The `therapist-chat` Supabase edge function exists but is not called.

`lib/gemini-client.ts` API:
```ts
export async function callGemini(
  systemPrompt: string,
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<string>
```

- Uses `systemInstruction` field for the system prompt (Gemini v1beta).
- Calls `normalizeForGemini()` to ensure strictly alternating user/model turns.
- `generationConfig: { maxOutputTokens: 512, temperature: 0.85 }`.
- Safety settings: all four harm categories set to `BLOCK_ONLY_HIGH`.
- Returns the text string from `candidates[0].content.parts[0].text`.
- Throws descriptive errors; chat screen shows inline error banner.

### 9.2 analyze-face
1. Receive `{ imageBase64 }`
2. Call AI vision model with structured JSON prompt
3. Return `{ state, confidence, fear, tension, flatAffect, relaxed, description }`
4. On any error: return a baseline simulated snapshot

### 9.3 meditation-audio
1. Receive `{ meditationId }` (or `id` in POST body)
2. Map to hosted audio URL from internal lookup table
3. Return URL or redirect to audio stream

### 9.4 Database Schema
- `profiles` — `user_id`, `display_name`, `avatar_url`; RLS; auto-created on signup via trigger
- `therapist_sessions` — `user_id`, `therapist_id`, `system_prompt`, `started_at`, `ended_at`; RLS
- `therapist_messages` — `session_id`, `user_id`, `role`, `content`, `created_at`; RLS
- `user_therapist_preferences` — `user_id`, `selected_therapist_id`, `updated_at`; upserted on conflict `user_id`

---

## 10. Safety Requirements

Non-negotiable; must be preserved:

1. **No diagnosis or prescription** — enforced in every persona's `systemPromptHint` and in `BASE_SYSTEM` in the chat screen.
2. **Crisis interception is client-side-first:**
   - `containsCrisisLanguage(text)` runs on every outgoing message before `callGemini()`.
   - If matched: `callGemini` is never called; `CrisisCard` renders immediately; session marked ended.
3. **CrisisCard is non-dismissible** — only exits are 988 helpline link and "Go Home" button.
4. **Session ends on crisis** — `ended_at` written to `therapist_sessions` in Supabase.
5. **Safety screen always reachable** — one tap from Settings tab; surfaced in panic-state Home recommendations.
6. **No raw biometrics stored** — face frames processed in-memory only; `analyze-face` receives base64 and discards immediately; no biometric data written to Supabase.

---

## 11. Therapist Persona Data

Defined in `lib/therapists.ts` as `THERAPISTS: TherapistPersona[]`.

```ts
interface TherapistPersona {
  id: string;
  name: string;
  approach: string;
  description: string;
  avatarName: string;                       // 2-letter initials fallback
  avatarSource: ReturnType<typeof require>; // local PNG via require()
  specialties: string[];
  systemPromptHint: string;
  recommendedFor: string[];                 // lowercase keyword substrings matched against concern string
}
```

Avatar assets are bundled at build time (`assets/therapist-*.png`) and referenced via `require()`. No network request is needed to display therapist portraits.

The `getRecommendedId(concern: string)` function (defined in both `app/(tabs)/therapist.tsx` and `app/onboarding.tsx`) iterates `THERAPISTS` and returns the first `id` where `t.recommendedFor.some(kw => concern.toLowerCase().includes(kw))`. When called with the joined `goals` array (e.g. `"anxiety sleep"`), it selects the best-matched persona for the recommendation badge.

---

## 12. Build Order (Completed / Remaining)

### Completed
- [x] Expo project scaffold + dependencies
- [x] Theme tokens (`theme/colors.ts`, `useColors()` hook)
- [x] Core UI components (`AmbientOrbs`, `BottomTabBar`, `CrisisCard`)
- [x] AppState context + AsyncStorage persistence (with `firstName`, `profilePhotoUri`, `completedWins` array)
- [x] Supabase client setup with SecureStore adapter
- [x] Auth flow (login, register, reset-password, Google OAuth)
- [x] Onboarding (7-screen redesign: goals, style, sensors consent, notifications, therapist, tour)
- [x] AppState extended: `goals`, `appStyle`, `notificationPreset`, `vibeScanEnabled`, `wearableStressEnabled`, `pinEnabled`, `biometricEnabled`, `analyticsEnabled`
- [x] Home screen (greeting, state card, Quick Actions tiles, Suggested for You, tappable avatar)
- [x] Profile edit modal (name + photo via expo-image-picker)
- [x] Anchor screen + micro-task logic
- [x] Nudge screen (3 timed coping exercises with countdown + pulse animation)
- [x] Tools tab (exercise library, mood shortcuts, outcome-based category filters, ForYou state-based lists)
- [x] Settings + Ghost Mode + theme switching
- [x] Settings → Sensors & AI section (VibeScan toggle, wearable toggle, health data privacy alert)
- [x] Settings icon on all tab screens (top-right, navigates to Settings)
- [x] Safety screen
- [x] Therapist Select (redesigned: tap-to-select cards, primary border + glow on selection, checkmark badge, recommended badge, always-visible continue button)
- [x] Therapist persona `recommendedFor` keyword arrays + recommendation heuristic
- [x] Therapist Intro + Chat (text + voice mode)
- [x] Direct Gemini AI integration (`lib/gemini-client.ts`)
- [x] Bundled therapist portrait assets
- [x] VibeScan (expo-camera + analyze-face edge function + disabled state when toggle is off)
- [x] Shield (Brave Voice + Grounding Guide, expo-speech + haptics)
- [x] Meditations list + player (expo-av) + tone/online badges
- [x] Wearable Setup screen
- [x] Dark/light theme toggle with full `useColors()` coverage across all screens
- [x] Android safe-area insets on chat screen
- [x] PIN + biometric auth (lock screen, Settings security section)

### Remaining (Post-MVP)
- [ ] Real wearable integrations (Apple Health, Google Fit, Oura, Fitbit)
- [ ] Server-side Gemini proxy (move API key off client)
- [ ] Streaming therapist chat responses
- [ ] iOS build configuration
- [ ] Push notifications
- [ ] Analytics / outcome dashboards
- [ ] Journaling / insights history
- [ ] App icon + Play Store metadata

---

## 13. Out of Scope (MVP)

- Real Apple Health / Google Fit / Oura / Fitbit integrations (shown as "Coming Soon")
- iOS build
- Push notifications
- Analytics / outcome dashboards
- Journaling history / insights
- Localized crisis resources beyond the four hardcoded helplines
- App icon / launcher name change for Ghost Mode
- Server-side AI proxy (API key currently in client bundle)
