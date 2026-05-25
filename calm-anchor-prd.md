# Calm Anchor PRD

## Product overview
Calm Anchor is a mobile-first AI mental wellness companion built as a native Android app using React Native + Expo. It combines lightweight emotional check-ins, simulated or wearable-derived stress sensing, guided regulation tools, AI therapist conversations, and privacy-aware crisis support into a single app distributed via Expo Go and targeted for production release on the Google Play Store.

The product is positioned as a supportive wellness tool rather than a clinical diagnostic app. AI guides are explicitly instructed not to diagnose, prescribe, or impersonate licensed professionals, and to route crisis language directly to crisis resources.

## Product goal
Help users notice stress early, regulate faster, and build small daily recovery habits without requiring a heavy journaling or therapy workflow.

## Problem statement
Users experiencing anxiety, overwhelm, panic, or low-energy states often need immediate, low-friction support rather than a long-form therapeutic workflow. Calm Anchor addresses this by combining state detection, one-tap interventions, guided voice support, meditations, and short AI conversations tailored to different support styles.

## Target users
- People experiencing mild-to-moderate daily stress, anxiety, overwhelm, or low-energy periods who want quick self-regulation tools.
- Users who want a private, mobile-friendly alternative to longer mental wellness apps, including users who may need discreet mode features such as Ghost Mode.
- Users interested in guided AI support through distinct therapist personas: CBT-style, reflective, mindfulness, stress coaching, and motivational.
- Users who may connect wearable sources in the future; the current product supports simulated and mock biometric flows with provider-oriented setup UI.

## Non-goals
- Clinical diagnosis of mental health conditions.
- Medication recommendations or medical treatment plans.
- Replacement for emergency services, licensed therapy, or suicide intervention services.
- Production-grade biometric analysis from real health platforms; the wearable layer is currently simulated despite provider-specific UI for Apple Health, Google Fit, Oura, and Fitbit.

## Value proposition
Calm Anchor brings together three usually separate behaviors into one loop: detect, regulate, and reflect. The app detects a likely emotional state from biometric-style inputs, recommends the next best calming action, and lets the user continue into guided crisis support, meditation, or an AI therapist conversation without leaving the flow.

## Product principles
- Mobile-first and emotionally low-friction, with short interactions, large tap targets, and quick-return actions across primary screens.
- Calm, supportive, and non-clinical language, reinforced by therapist persona prompts and crisis safeguards.
- Privacy-aware by design, including Ghost Mode and explicit privacy messaging in the Safety screen.
- Action over analysis, with micro-tasks, nudges, guided breathing, grounding, and meditations emphasized as immediate next steps.

## Core user journeys

### 1. New user onboarding
A user opens the app and sees a 4-step onboarding flow: name collection, welcome + product value proposition, support style preference (anxiety / stress / mood / general), and theme preference (dark / light). The user's first name is saved and displayed on the Home screen. Settings supports resetting onboarding for QA or user reset flows.

### 2. Daily home check-in
From Home, the user sees a personalized greeting using their first name, the current inferred emotional state, and recommended actions tailored to that state. A tappable avatar in the top-left opens a profile edit modal for updating name and photo. The app initializes a baseline classification if no current state exists, then surfaces suggested interventions based on panic, anxiety, depression, or baseline states.

### 3. Stress scan / VibeScan
The user runs a stress scan that classifies a biometric snapshot into panic, anxiety, depression, or baseline using thresholds across heart rate, HRV, respiration, movement, and emotional markers. Face analysis via the `analyze-face` Supabase edge function is available when camera permission is granted; the scan falls back to a simulated snapshot if denied.

### 4. Immediate crisis regulation
If the user is in a high-alert or panic-like state, they can enter Shield mode. Shield supports two intervention modes: Brave Voice, a timed spoken reassurance and breathing flow, and Grounding Guide, a prompt-by-prompt sensory anchoring flow.

### 5. Daily recovery habit
The Anchor screen offers micro-tasks such as sitting up, opening a window, drinking water, taking breaths, stretching, getting sunlight, gratitude, and launching meditation. Completing tasks increments plant growth and completed wins in app state.

### 6. Coping exercises (The Nudge)
A dedicated Nudge screen offers three timed coping exercises: Box Breathing (2 minutes), Cold Water Splash (1 minute), and a 5-Minute Walk (5 minutes). Each exercise has an animated countdown timer, step cycling, and a pulsing ring animation. Nudge is surfaced as a suggestion on the Home screen's "Suggested for You" section.

### 7. AI therapist session
The user chooses a therapist persona, optionally selects a topic chip, starts a text or voice session, and exchanges messages with AI responses powered by the Gemini API (gemini-2.0-flash-lite, free tier). Sessions and messages are stored in Supabase. In voice mode, the app reads assistant responses aloud via TTS and captures user speech via the device microphone.

### 8. Meditation playback
The user opens Meditations and plays one of several guided audio practices. Audio is streamed through a Supabase edge function. The screen supports play/pause, scrubbing, skip controls, and volume.

### 9. Safety and privacy lookup
The user can access crisis helplines, emergency information, and a privacy recap. The Safety screen communicates privacy promises: on-device camera processing, no raw biometric data leaving the phone, and user-controlled data deletion via Settings.

## Functional requirements

### A. Authentication and account management
- Support email/password sign-up, sign-in, and password reset.
- Support Google OAuth sign-in.
- Auto-create a profile row on signup using a Supabase database trigger.
- Provide sign-out from Settings.

### B. App state and personalization
- Maintain app-wide state for: onboarding status, first name, profile photo URI, current emotional classification, sensitivity, theme, Shield mode, notification style, Ghost Mode, voice mute state, plant growth, completed wins (array of task IDs), wearable connection status, and VibeScan calibration.
- Persist all state fields except `currentState` to AsyncStorage; `currentState` resets on app launch.
- Use sensitivity (1–5) as an adjustable multiplier on state classification thresholds.

### C. Emotional state detection
- Generate and classify biometric snapshots using stress-engine logic.
- Support four inferred states: panic, anxiety, depression, baseline.
- Return structured state metadata including confidence, stress index, label, description, and semantic color.
- Enable face-analysis via `analyze-face` Supabase edge function; fall back to simulated snapshot on error or denied camera permission.

### D. Home recommendations
- Show current state summary and tailored suggested actions.
- Panic: prioritize Shield and VibeScan.
- Anxiety: prioritize breathing, scan, and gentle movement.
- Depression: prioritize micro-wins and sunlight-oriented nudges.
- Baseline: promote scan, daily wins, breathing, meditations, and The Nudge.

### E. Shield intervention
- Support Brave Voice mode with timed spoken prompts and animated breathing orb.
- Support Grounding Guide mode with 5-step sensory prompts and affirming completion flow.
- Allow mute/unmute of voice guidance; orb animation and haptics continue when muted.
- 5-round session then completion screen.

### F. Micro-task habit loop
- Present a list of quick recovery actions on the Anchor screen.
- Mark tasks completed in-session; increment plant-growth and completed-wins count in app state.
- Prevent re-completion of already-completed tasks in the current session.
- "Meditate" task deep-links to the Meditations list.

### G. Coping exercises (The Nudge)
- Offer three exercises: Box Breathing (120s), Cold Water Splash (60s), 5-Minute Walk (300s).
- Each exercise displays a countdown timer, cycling step instructions, and a pulsing animated ring.
- Cards animate with spring press and color gradient backgrounds.
- Nudge is reachable from the Home "Suggested for You" section.

### H. AI therapist experience
- Offer five therapist personas with distinct approaches, bundled portrait avatars, greeting text, topic chips, and AI system prompt hints.
- Persist therapist sessions and messages per authenticated user in Supabase.
- Support text mode and voice mode.
- Use direct Gemini API calls (`gemini-2.0-flash-lite`) from the client via `lib/gemini-client.ts`.
- Require `EXPO_PUBLIC_GEMINI_API_KEY` environment variable.
- Normalize conversation history before each call to satisfy Gemini's strictly alternating user/model turn requirement.
- Render `**bold**` markdown in assistant responses via inline `MarkdownText` component.
- Support crisis-language interception: if a user message matches crisis keywords, skip the API call entirely and render `CrisisCard` immediately.

### I. Meditation player
- Show a library of guided meditations with title, subtitle, duration, icon, and semantic color.
- Stream audio from the `meditation-audio` Supabase edge function.
- Support play/pause, time tracking, progress bar (seekable), skip ±15s, and volume controls.
- Graceful offline/error message if audio is unavailable.

### J. Wearable support
- Show provider options: Apple Health (iOS only), Google Fit, Oura Ring, Fitbit, Simulated Mode.
- Real providers display a "Coming Soon" badge and are non-interactive.
- Simulated Mode connects with a short animated delay.
- Connection state persisted in AppState + AsyncStorage.

### K. Settings and privacy controls
- Shield mode toggle: Brave Voice ↔ Grounding Guide.
- Notification style: Haptic only / Visual only / Both.
- Sensitivity slider: 1–5 with descriptive labels.
- Light/dark theme toggle (persisted and applied globally via `useColors()` hook).
- Ghost Mode toggle (hides mental-health labels; changes tab labels and state card copy).
- Safety resources row → Safety screen.
- Wearable setup row → Wearable screen.
- Reset onboarding (confirms + clears AppState + AsyncStorage).
- Sign out (Supabase sign out + clear AppState).

### L. Profile
- Tappable avatar on Home top-left opens `/profile-edit` transparent modal.
- Profile edit modal: update first name via text input; change profile photo via `expo-image-picker` (camera or library).
- Name and photo URI persisted in AppState + AsyncStorage.
- Photo displayed as circular `Image`; initials shown as fallback when no photo is set.

## Therapist personas

| Persona | Role | Bundled avatar | Primary use case |
|---|---|---|---|
| Aria | Cognitive Behavioral Therapist | `assets/therapist-aria.png` | Reframing thoughts, patterns, clarity. |
| Maya | Reflective Therapist | `assets/therapist-maya.png` | Emotional validation, reflective conversation. |
| Noah | Stress Coach | `assets/therapist-noah.png` | Practical stress reduction and action planning. |
| Luna | Mindfulness Guide | `assets/therapist-luna.png` | Breathing, body awareness, calming presence. |
| Ethan | Motivational Coach | `assets/therapist-ethan.png` | Momentum, confidence, goal activation. |

## Screen inventory

| Screen | Route | Entry point |
|---|---|---|
| Login | `(auth)/login` | Unauthenticated redirect |
| Register | `(auth)/register` | Login screen link |
| Reset Password | `(auth)/reset-password` | Login screen link |
| Onboarding | `onboarding` | Post-auth, pre-tabs |
| Home | `(tabs)/index` | Bottom tab 1 |
| Anchor | `(tabs)/anchor` | Bottom tab 2 |
| Therapist Select | `(tabs)/therapist` | Bottom tab 3 |
| Settings | `(tabs)/settings` | Bottom tab 4 |
| VibeScan | `vibescan` | Home CTA / recommendations |
| Shield | `shield` | Home / recommendations |
| Nudge | `nudge` | Home "Suggested for You" |
| Profile Edit | `profile-edit` | Home avatar tap |
| Meditations List | `meditations/index` | Home / Anchor task |
| Meditation Player | `meditations/[id]` | Meditations list |
| Therapist Intro | `therapist/[id]` | Therapist Select |
| Therapist Chat | `therapist/[id]/chat` | Therapist Intro |
| Safety | `safety` | Settings / Home panic |
| Wearable Setup | `wearable` | Settings |

## Data model and backend

### Backend stack
Supabase is used for authentication, profile data, therapist session and message storage, and serverless edge functions. Auth tokens are stored via `expo-secure-store` through a custom Supabase storage adapter.

### Database tables
- `profiles` — `user_id`, `display_name`, `avatar_url`; RLS; auto-created on signup via trigger.
- `therapist_sessions` — `user_id`, `therapist_id`, `system_prompt`, `started_at`, `ended_at`; RLS.
- `therapist_messages` — `session_id`, `user_id`, `role`, `content`, `created_at`; RLS.
- `user_therapist_preferences` — `user_id`, `selected_therapist_id`; RLS; upserted on therapist selection.

### Edge functions
- `analyze-face` — receives `imageBase64`, calls AI vision model, returns emotional state classification; falls back to simulated snapshot on error.
- `meditation-audio` — maps meditation IDs to hosted audio URLs; returns playable stream.
- `therapist-chat` — exists in Supabase but is currently bypassed; AI calls go directly from the client to the Gemini API via `lib/gemini-client.ts`.

## Platform and technical scope

- **Framework:** React Native 0.81.5, React 19.1.0
- **Toolchain:** Expo SDK 54, managed workflow
- **Navigation:** Expo Router v6 (file-system routing)
- **Styling:** `StyleSheet.create` with `useColors()` hook returning a `ColorScheme` token map; `makeStyles(c: ColorScheme)` factory pattern called inside `useMemo` in every screen. NativeWind v4 is installed for `useColorScheme()` integration but not used for layout/style classes.
- **Animation:** react-native-reanimated v4 — `useSharedValue`, `withSpring`, `withRepeat`, `withTiming`, layout animations (`FadeInDown`, `FadeIn`).
- **AI:** Direct Gemini API (`gemini-2.0-flash-lite`) called from `lib/gemini-client.ts`. Free tier: 30 req/min, 1500 req/day. Key stored in `EXPO_PUBLIC_GEMINI_API_KEY`.
- **Gradients:** `expo-linear-gradient` for tile and card background effects.
- **Voice/media:** `expo-speech` (TTS), `@react-native-voice/voice` (STT), `expo-av` (meditation audio).
- **Camera/photos:** `expo-camera` (VibeScan), `expo-image-picker` (profile photo).
- **Icons:** `lucide-react-native`.
- **Fonts:** Plus Jakarta Sans + Playfair Display via `@expo-google-fonts`.
- **Storage:** `AsyncStorage` for app preferences; `expo-secure-store` for Supabase auth tokens.
- **Backend:** `@supabase/supabase-js` v2.

## Safety requirements
- The product must present itself as an AI wellness guide, not a licensed clinician.
- The product must never diagnose or prescribe.
- Crisis interception is dual-layer:
  - Client: `containsCrisisLanguage()` checks outgoing messages before any API call; matching triggers immediate `CrisisCard` render.
  - Server: `therapist-chat` edge function independently checks for crisis keywords (when that function is active).
- `CrisisCard` is full-screen and non-dismissible; only exits are helpline links and "Go Home".
- Session is marked `ended_at` in Supabase when crisis card appears.
- Safety screen is always reachable from Settings and from panic-state Home recommendations.

## UX requirements
- Mobile-first, portrait-friendly interaction design.
- Large, emotionally calm UI with prominent primary actions, minimal text density, and visually distinct semantic states.
- Square Quick-Action tiles sized to exact pixel dimensions: `(screenWidth - 40 - 12) / 2`.
- Spring press animations on interactive tiles using `useSharedValue` + `withSpring`.
- Safe-area insets applied on all screens via `useSafeAreaInsets()`; chat input bar clears the Android gesture navigation bar.
- Quick escape and return-home patterns in high-stress screens (Shield, CrisisCard).
- Voice and text modality switching during therapist conversations.
- Discreet usage support via Ghost Mode.

## Success metrics

### Primary metrics
- Daily active users opening Home and completing at least one regulation action.
- Rate of completed Anchor micro-tasks per active user.
- Meditation starts and completion rate.
- Therapist conversation starts, average message exchanges, and session completion rate.
- Percentage of high-alert detections that convert into Shield usage.

### Secondary metrics
- Onboarding completion rate, including name entry.
- Nudge exercise completion rate.
- Repeat usage streaks indicated by completed wins and plant growth progression.
- Crisis escalation coverage: successful rendering of crisis-response flow when flagged language appears.
- Wearable connection rate once real integrations are enabled.

## Open gaps and known limitations
- Real wearable integrations (Apple Health, Google Fit, Oura, Fitbit) are not yet implemented; providers are shown as "Coming Soon".
- The `therapist-chat` Supabase edge function is deployed but bypassed; AI calls go directly from the client using the user's `EXPO_PUBLIC_GEMINI_API_KEY`. This means the API key is visible in the bundle — acceptable for a personal/MVP deployment but must be addressed before public release (server-side proxy or Supabase function re-enabled).
- Therapist chat responses are non-streaming (full JSON response from Gemini); word-by-word streaming is not implemented.
- The `analyze-face` edge function requires the AI provider to be configured in Supabase environment variables separately from the client-side Gemini key.
- iOS build is not yet configured; the current target is Android via Expo Go.
- Push notifications are not yet implemented.

## Recommended release framing

### MVP (current state)
- Authentication (email + Google OAuth).
- Onboarding with name collection.
- Home with personalized greeting, state card, Quick Actions, and Suggested for You.
- Profile edit (name + photo).
- Stress classification using VibeScan (camera or simulated).
- Shield mode (Brave Voice + Grounding Guide).
- Anchor micro-tasks with plant growth.
- Nudge coping exercises.
- Meditation playback via Supabase audio edge function.
- AI therapist chat (5 personas, text + voice mode, crisis interception) via Gemini API.
- Settings: theme, sensitivity, Ghost Mode, Shield mode, notification style, wearable setup.
- Safety screen with crisis helplines.

### Post-MVP
- Real Apple Health / Google Fit / Oura / Fitbit integrations.
- Server-side AI proxy (move Gemini key off client).
- Streaming therapist chat responses.
- iOS build and App Store submission.
- Analytics instrumentation and outcome dashboards.
- Push notifications for habit reminders.
- Journaling / insights history.
- Localized crisis resources and market-specific compliance.
