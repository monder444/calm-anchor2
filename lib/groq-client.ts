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

  const prompt = `Analyze this image for emotional wellness.

Does the image contain a human face?
- If there is NO human face at all (ceiling, wall, floor, object, empty room, back of head), set faceDetected to false.
- If there IS any human face visible, set faceDetected to true and fill every field below.

Return a JSON object with exactly these fields:
faceDetected: boolean
isLive: true if this is a real live person, false only if you are certain it is a printed photo, phone screen, or 2D reproduction
fear: number 0.0-1.0 (wide eyes, raised brows indicate fear)
tension: number 0.0-1.0 (furrowed brow, clenched jaw indicate stress)
flatAffect: number 0.0-1.0 (blank expression, low energy)
relaxed: number 0.0-1.0 (soft eyes, relaxed jaw indicate calm)
confidence: number 0.0-1.0 (your confidence in the analysis)
wellnessScore: integer 0-100 (overall wellness: 85+ very relaxed, 68-84 calm, 52-67 slightly tense, 35-51 anxious, below 35 distressed)
insight: one warm sentence describing what you observe`;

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

  // Only reject when the model explicitly says no face — all secondary thresholds
  // (confidence, emotionSum) caused false negatives for calm/neutral expressions
  if (parsed.faceDetected === false) throw new Error('FACE_NOT_DETECTED');

  // Only flag liveness failure when the model is certain it's a 2D reproduction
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
