const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const MODEL = 'gemini-2.0-flash-lite'; // free tier: 30 req/min, 1500 req/day
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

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

  const res = await fetch(URL, {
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
