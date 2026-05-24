export const CRISIS_KEYWORDS = [
  'kill myself',
  'suicide',
  'want to die',
  'end my life',
  'self-harm',
  'hurt myself',
  'cut myself',
  'overdose',
  'no reason to live',
  'better off dead',
  "can't go on",
  'ending it all',
  'not worth living',
  'end it all',
  'take my life',
];

export function containsCrisisLanguage(text: string): boolean {
  const lower = text.toLowerCase();
  return CRISIS_KEYWORDS.some((kw) => lower.includes(kw));
}
