import { classifyState } from './stress-engine';
import type { BiometricSnapshot, StressClassification } from './stress-engine';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const MODEL = 'gemini-2.0-flash'; // stable free tier: 15 req/min, 1500 req/day
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// Gemini requires strictly alternating user/model turns.
// This ensures no consecutive same-role messages and that the list starts with user.
function normalizeForGemini(messages: ChatMessage[]) {
  const filtered = messages.filter(m => m.content.trim());
  const result: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];

  for (const msg of filtered) {
    const geminiRole = msg.role === 'assistant' ? 'model' : 'user';
    if (result.length > 0 && result[result.length - 1].role === geminiRole) {
      // Merge consecutive same-role messages
      result[result.length - 1].parts[0].text += '\n' + msg.content;
    } else {
      result.push({ role: geminiRole, parts: [{ text: msg.content }] });
    }
  }

  // Must start with user turn
  if (result.length > 0 && result[0].role === 'model') {
    result.shift();
  }

  return result;
}

// Analyze a face image and return an emotional wellness classification.
// Uses Gemini Vision — image stays on device, only the AI result is used.
export async function analyzeEmotion(imageBase64: string): Promise<StressClassification> {
  if (!API_KEY) throw new Error('Missing EXPO_PUBLIC_GEMINI_API_KEY');

  const prompt = `Look at this image.

STEP 1 — Face presence check (do this first, before anything else):
If you do NOT see a clear human face (e.g. ceiling, wall, floor, object, back of head, blurry image, no person present, face too small or mostly obscured), return ONLY this exact JSON and nothing else:
{"faceDetected": false}

STEP 2 — Only if a human face IS clearly visible, return this full JSON:
{
  "faceDetected": true,
  "isLive": <true if this appears to be a live person, false if you detect signs of a photo-of-a-photo: screen pixels/glare, printed paper texture, moiré patterns, flat 2D lighting, or a phone/tablet screen showing a face>,
  "fear": <0.0–1.0, signs of fear/panic: wide eyes, raised brows, open mouth>,
  "tension": <0.0–1.0, stress/worry: furrowed brow, clenched jaw, tight lips>,
  "flatAffect": <0.0–1.0, emotional flatness: blank stare, downturned mouth, low energy>,
  "relaxed": <0.0–1.0, calm/ease: soft eyes, relaxed jaw, natural or happy expression>,
  "confidence": <0.0–1.0, how confident you are in your analysis given lighting and face visibility>,
  "wellnessScore": <integer 0–100, overall emotional wellness>,
  "insight": <one warm sentence about what you notice in this expression>
}

Emotion calibration (STEP 2 only):
- Genuine smile → relaxed 0.8–1.0, fear/tension near 0
- Calm neutral → relaxed 0.5–0.7, tension 0.1–0.2
- Tired or flat → flatAffect 0.4–0.6, relaxed 0.2–0.4
- Worried/tense → tension 0.35–0.6, fear 0.1–0.3
- Fearful/panicked → fear 0.6–1.0, tension 0.5–0.8

wellnessScore (use the full 0–100 range):
- 85–100: relaxed, soft expression
- 68–84: calm neutral
- 52–67: mildly tired or slightly tense
- 35–51: clearly anxious or stressed
- 0–34: acute distress or panic`;

  const body = {
    contents: [{
      parts: [
        { inline_data: { mime_type: 'image/jpeg', data: imageBase64 } },
        { text: prompt },
      ],
    }],
    generationConfig: { maxOutputTokens: 300, temperature: 0.2 },
  };

  const url = `${BASE_URL}/${MODEL}:generateContent?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    const status = res.status;
    // 4xx from vision endpoint usually means the image couldn't be processed
    // (bad format, safety block at request level, etc.) — treat as no face.
    // 429 / 5xx are infrastructure issues — surface a distinct message.
    if (status === 429) throw new Error('RATE_LIMITED');
    if (status >= 500) throw new Error('SERVICE_ERROR');
    throw new Error('FACE_NOT_DETECTED');
  }
  const json = await res.json();
  const text: string = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  // Empty candidates = safety-blocked or no output — treat as no face
  if (!text) throw new Error('FACE_NOT_DETECTED');

  const clean = text.replace(/```(?:json)?\n?/g, '').trim();

  // If Gemini can't see a face it often returns plain text instead of JSON.
  // A SyntaxError here means no valid face response — treat as no face detected.
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(clean);
  } catch {
    throw new Error('FACE_NOT_DETECTED');
  }

  const clamp = (v: unknown) => Math.max(0, Math.min(1, typeof v === 'number' ? v : 0));

  // Guard 1: explicit field — !truthy catches false/null/undefined/missing
  // Guard 2: confidence threshold — Gemini reports low confidence when it can't see a face
  if (!parsed.faceDetected || clamp(parsed.confidence) < 0.2) {
    throw new Error('FACE_NOT_DETECTED');
  }

  // Guard 3: emotion-sum heuristic — a real face always produces at least some signal
  const emotionSum = clamp(parsed.fear) + clamp(parsed.tension)
    + clamp(parsed.flatAffect) + clamp(parsed.relaxed);
  if (emotionSum < 0.15) {
    throw new Error('FACE_NOT_DETECTED');
  }

  // Guard 4: passive liveness — reject if signs of photo/screen detected
  if (parsed.isLive === false) {
    throw new Error('LIVENESS_FAILED');
  }

  const snapshot: BiometricSnapshot = {
    fear: clamp(parsed.fear),
    tension: clamp(parsed.tension),
    flatAffect: clamp(parsed.flatAffect),
    relaxed: clamp(parsed.relaxed),
    confidence: clamp(parsed.confidence),
  };

  const geminiWellness = typeof parsed.wellnessScore === 'number'
    ? Math.max(0, Math.min(100, Math.round(parsed.wellnessScore)))
    : undefined;

  const base = classifyState(snapshot, 3, geminiWellness);
  return {
    ...base,
    description: typeof parsed.insight === 'string' && parsed.insight.length > 5
      ? parsed.insight
      : base.description,
  };
}

export async function callGemini(systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  if (!API_KEY) {
    throw new Error('Add EXPO_PUBLIC_GEMINI_API_KEY to your .env file. Get a free key at https://aistudio.google.com/');
  }

  const contents = normalizeForGemini(messages);
  if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
    throw new Error('Last message must be from the user');
  }

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: {
      maxOutputTokens: 512,
      temperature: 0.85,
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HATE_SPEECH',        threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',  threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT',  threshold: 'BLOCK_ONLY_HIGH' },
    ],
  };

  const chatUrl = `${BASE_URL}/${MODEL}:generateContent?key=${API_KEY}`;
  const res = await fetch(chatUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini ${res.status}: ${errText}`);
  }

  const json = await res.json();
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!text) throw new Error('Gemini returned an empty response');
  return text;
}
