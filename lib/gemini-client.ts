import { classifyState } from './stress-engine';
import type { BiometricSnapshot, StressClassification } from './stress-engine';
// Groq used as fallback when Gemini is rate-limited or unavailable
import { analyzeEmotion as analyzeEmotionGroq } from './groq-client';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const MODEL = 'gemini-2.5-flash'; // same model as Lovable implementation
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

// Face emotion analysis — mirrors the Lovable implementation:
// Gemini 2.5 Flash evaluates the same facial markers (eye openness, brow/jaw
// tension, mouth position) that the Lovable edge function used.
// Groq Llama-4-Scout is used automatically as fallback when Gemini is
// rate-limited or unavailable.
export async function analyzeEmotion(imageBase64: string): Promise<StressClassification> {
  // No Gemini key — go straight to Groq
  if (!API_KEY) return analyzeEmotionGroq(imageBase64);

  const prompt = `You are analyzing a facial image for emotional wellness indicators.

Evaluate these specific facial markers — the same ones used in clinical emotion assessment:
- Eye openness and wideness (wider eyes suggest fear or high arousal)
- Brow furrowing and tension (furrowed brows suggest stress or worry)
- Jaw muscle tension and clenching
- Mouth position (drooping corners suggest low mood; tight/pressed lips suggest tension; relaxed or slight smile suggests calm)
- Overall facial muscle tension vs relaxation
- Skin tone cues (pallor or flushing from distress)

If no human face is visible in the image (ceiling, wall, floor, object, back of head, empty room), return only:
{"faceDetected":false}

If a face is visible, return this JSON (no markdown, no extra text):
{
  "faceDetected": true,
  "fear": <0.0–1.0, based on eye wideness, raised brows, open mouth>,
  "tension": <0.0–1.0, based on brow furrow, jaw clench, tight lips>,
  "flatAffect": <0.0–1.0, based on blank stare, drooping mouth corners, low energy>,
  "relaxed": <0.0–1.0, based on soft eyes, relaxed jaw, natural or positive expression>,
  "wellnessScore": <integer 0–100: 85-100 relaxed, 68-84 calm, 52-67 tired/tense, 35-51 anxious, 0-34 distressed>,
  "insight": <one warm empathetic sentence about the expression you observe>
}`;

  const body = {
    contents: [{
      parts: [
        { inline_data: { mime_type: 'image/jpeg', data: imageBase64 } },
        { text: prompt },
      ],
    }],
    generationConfig: { maxOutputTokens: 400, temperature: 0.1 },
  };

  const url = `${BASE_URL}/${MODEL}:generateContent?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    // Infrastructure failures → try Groq fallback
    return analyzeEmotionGroq(imageBase64);
  }

  const json = await res.json();
  const text: string = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  // Empty response (safety block, no output) → try Groq
  if (!text) return analyzeEmotionGroq(imageBase64);

  const clean = text.replace(/```(?:json)?\n?/g, '').trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(clean);
  } catch {
    // Non-JSON response (plain text like "I don't see a face") → try Groq
    return analyzeEmotionGroq(imageBase64);
  }

  // Only reject when the model explicitly says no face
  if (parsed.faceDetected === false) throw new Error('FACE_NOT_DETECTED');

  const clamp = (v: unknown) => Math.max(0, Math.min(1, typeof v === 'number' ? v : 0));

  const snapshot: BiometricSnapshot = {
    fear:       clamp(parsed.fear),
    tension:    clamp(parsed.tension),
    flatAffect: clamp(parsed.flatAffect),
    relaxed:    clamp(parsed.relaxed),
    confidence: 1, // we trust the model's faceDetected field rather than a separate confidence score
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
