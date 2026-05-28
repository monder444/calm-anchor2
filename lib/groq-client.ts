// AI chat: Groq (if EXPO_PUBLIC_GROQ_API_KEY is set) → Pollinations.ai fallback (no key needed)
// STT:     Groq Whisper (if key set) → silent skip fallback
// Vision:  Groq Llama-4-Scout (face / emotion analysis for VibeScan)
//
// Groq free tier: 30 req/min, 14 400 req/day — console.groq.com (no credit card)
// Pollinations.ai: completely free, no account, no key — works out of the box

import { classifyState } from './stress-engine';
import type { BiometricSnapshot, StressClassification } from './stress-engine';

const GROQ_API_KEY    = process.env.EXPO_PUBLIC_GROQ_API_KEY ?? '';
const GROQ_CHAT_URL   = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_STT_URL    = 'https://api.groq.com/openai/v1/audio/transcriptions';
const GROQ_MODEL      = 'llama-3.3-70b-versatile';
const GROQ_VISION_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';
const WHISPER_MODEL = 'whisper-large-v3-turbo';

// Pollinations text API — no authentication, no rate limits for normal usage
const POLLINATIONS_URL = 'https://text.pollinations.ai/';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

async function callPollinations(systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  const res = await fetch(POLLINATIONS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role, content: m.content })),
      ],
      private: true,
      seed: Math.floor(Math.random() * 10000),
    }),
  });

  if (!res.ok) throw new Error(`Pollinations ${res.status}`);
  const text = await res.text();
  if (!text.trim()) throw new Error('Empty response from AI');
  return text.trim();
}

async function callGroqChat(systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  const res = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role, content: m.content })),
      ],
      max_tokens: 512,
      temperature: 0.85,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq ${res.status}: ${errText}`);
  }

  const json = await res.json();
  const text: string = json.choices?.[0]?.message?.content ?? '';
  if (!text) throw new Error('Groq returned an empty response');
  return text;
}

// Use Groq when key is available; otherwise fall back to Pollinations (no key required)
export async function callGroq(systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  if (GROQ_API_KEY) {
    return callGroqChat(systemPrompt, messages);
  }
  return callPollinations(systemPrompt, messages);
}

// ─── Face / emotion analysis (VibeScan) ────────────────────────────────────
// Uses Groq Llama-4-Scout vision model with response_format:json_object,
// which guarantees valid JSON every call — no parse-failure edge cases.
// Free tier: 30 req/min, far above Gemini's 15 req/min.

export async function analyzeEmotion(imageBase64: string): Promise<StressClassification> {
  if (!GROQ_API_KEY) throw new Error('Missing EXPO_PUBLIC_GROQ_API_KEY');

  const prompt = `You are analyzing a selfie photo for emotional wellness.

STEP 1 — Is a human face clearly visible in this image?
If NO face (ceiling, wall, floor, object, back of head, empty room), return:
{"faceDetected": false}

STEP 2 — If a face IS clearly visible, return all of these fields:
{
  "faceDetected": true,
  "isLive": <true if real live person; false if photo-of-screen, printed picture, or 2D display>,
  "fear": <0.0-1.0: wide eyes, raised brows, open mouth>,
  "tension": <0.0-1.0: furrowed brow, clenched jaw, tight lips>,
  "flatAffect": <0.0-1.0: blank stare, downturned mouth, low energy>,
  "relaxed": <0.0-1.0: soft eyes, relaxed jaw, natural expression>,
  "confidence": <0.0-1.0: how clearly you can see the face given lighting>,
  "wellnessScore": <integer 0-100; use full range: 85-100 relaxed, 68-84 calm, 52-67 tired/tense, 35-51 anxious, 0-34 distressed>,
  "insight": <one warm sentence about what you observe in this expression>
}`;

  const res = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_VISION_MODEL,
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
          { type: 'text', text: prompt },
        ],
      }],
      response_format: { type: 'json_object' },
      max_tokens: 400,
      temperature: 0.1,
    }),
  });

  if (!res.ok) {
    const status = res.status;
    if (status === 429) throw new Error('RATE_LIMITED');
    if (status >= 500) throw new Error('SERVICE_ERROR');
    throw new Error('FACE_NOT_DETECTED');
  }

  const json = await res.json();
  const text: string = json.choices?.[0]?.message?.content ?? '';
  if (!text) throw new Error('FACE_NOT_DETECTED');

  // response_format:json_object guarantees valid JSON — parse is safe
  const parsed = JSON.parse(text) as Record<string, unknown>;

  const clamp = (v: unknown) => Math.max(0, Math.min(1, typeof v === 'number' ? v : 0));

  if (!parsed.faceDetected || clamp(parsed.confidence) < 0.2) {
    throw new Error('FACE_NOT_DETECTED');
  }

  const emotionSum = clamp(parsed.fear) + clamp(parsed.tension)
    + clamp(parsed.flatAffect) + clamp(parsed.relaxed);
  if (emotionSum < 0.15) throw new Error('FACE_NOT_DETECTED');

  if (parsed.isLive === false) throw new Error('LIVENESS_FAILED');

  const snapshot: BiometricSnapshot = {
    fear:       clamp(parsed.fear),
    tension:    clamp(parsed.tension),
    flatAffect: clamp(parsed.flatAffect),
    relaxed:    clamp(parsed.relaxed),
    confidence: clamp(parsed.confidence),
  };

  const wellness = typeof parsed.wellnessScore === 'number'
    ? Math.max(0, Math.min(100, Math.round(parsed.wellnessScore)))
    : undefined;

  const base = classifyState(snapshot, 3, wellness);
  return {
    ...base,
    description: typeof parsed.insight === 'string' && parsed.insight.length > 5
      ? parsed.insight
      : base.description,
  };
}

// STT: Groq Whisper when key is available; returns '' (silent) otherwise so voice tap is a no-op
export async function transcribeAudio(audioUri: string): Promise<string> {
  if (!GROQ_API_KEY) return '';

  const formData = new FormData();
  formData.append('file', { uri: audioUri, type: 'audio/m4a', name: 'speech.m4a' } as any);
  formData.append('model', WHISPER_MODEL);
  formData.append('response_format', 'json');
  formData.append('language', 'en');

  const res = await fetch(GROQ_STT_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${GROQ_API_KEY}` },
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq Whisper ${res.status}: ${errText}`);
  }

  const json = await res.json();
  return (json.text as string) ?? '';
}
