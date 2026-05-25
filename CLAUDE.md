# Calm Anchor Project Instructions

## Goal
Build Calm Anchor as a React Native + Expo mobile app, preserving the current product logic, therapist personas, safety flow, and visual identity.

## Source files
- repomix file: source of truth for current behavior and content.
- PRD: source of truth for product requirements.
- design system: source of truth for visuals and interaction language.

## Stack
- React Native
- Expo
- TypeScript
- Supabase

## Rules
- Preserve feature parity with the current app.
- Translate web patterns into native patterns.
- Do not redesign core flows.
- Do not remove crisis routing or safety behavior.
- Keep therapist personas, meditations, and anchor tasks data-driven.

## Native translation
- Replace browser routing with native navigation.
- Replace web modals with sheets or modal screens.
- Replace browser audio and speech with native Expo-friendly solutions.
- Use secure mobile storage where needed.

## Build order
1. App shell and navigation.
2. Shared theme and tokens.
3. Auth and onboarding.
4. Home, Scan, Anchor, Therapist, Settings, Safety.
5. Meditations and audio.
6. Supabase integration.
7. Polish and testing.

## Safety
- Never diagnose or prescribe.
- If self-harm or suicide is detected, route to crisis resources immediately.

## Commands
- Install: ...
- Start: ...
- Test: ...
- Lint: ...
