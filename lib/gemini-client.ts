import { classifyState } from './stress-engine';
import type { BiometricSnapshot, StressClassification } from './stress-engine';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const MODEL = 'gemini-1.5-flash'; // stable free tier: 15 req/min, 1500 req/day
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

  const prompt = `You are analyzing a selfie for emotional wellbeing. Study the face carefully — eyes, brow, jaw, mouth tension, overall expression.

Return ONLY valid JSON (no markdown, no explanation):
{
  "fear": <0.0–1.0, signs of fear/panic: wide eyes, raised brows, open mouth>,
  "tension": <0.0–1.0, stress/worry: furrowed brow, clenched jaw, tight lips>,
  "flatAffect": <0.0–1.0, emotional flatness: blank stare, downturned mouth, low energy>,
  "relaxed": <0.0–1.0, calm/ease: soft eyes, relaxed jaw, natural or happy expression>,
  "confidence": <0.0–1.0, how confident you are given face visibility and lighting>,
  "wellnessScore": <integer 0–100, overall emotional wellness>,
  "insight": <one warm, human sentence about what you notice in this expression>
}

Calibrate carefully: a genuine smile → relaxed 0.8–1.0, fear/tension near 0. A worried look → tension 0.4–0.7. A sad face → flatAffect 0.5–0.8, relaxed near 0. A neutral face is in the middle range.`;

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
    throw new Error(`Gemini vision ${res.status}: ${errText}`);
  }
  const json = await res.json();
  const text: string = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const clean = text.replace(/```(?:json)?\n?/g, '').trim();
  const parsed = JSON.parse(clean);

  const clamp = (v: unknown) => Math.max(0, Math.min(1, typeof v === 'number' ? v : 0));

  const snapshot: BiometricSnapshot = {
    fear: clamp(parsed.fear),
    tension: clamp(parsed.tension),
    flatAffect: clamp(parsed.flatAffect),
    relaxed: clamp(parsed.relaxed),
    confidence: clamp(parsed.confidence),
  };

  const base = classifyState(snapshot, 3);
  return {
    ...base,
    wellnessPercentage: typeof parsed.wellnessScore === 'number'
      ? Math.max(0, Math.min(100, Math.round(parsed.wellnessScore)))
      : base.wellnessPercentage,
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
