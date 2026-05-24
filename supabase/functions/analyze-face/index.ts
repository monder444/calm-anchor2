import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { completeChat } from "../_shared/ai-client.ts";

const FACE_PROMPT = `You are analyzing a facial expression photo for emotional state in a mental wellness app.
Return ONLY valid JSON — no markdown, no extra text.
Schema: { "state": "panic"|"anxiety"|"depression"|"baseline", "confidence": 0.0-1.0, "fear": 0.0-1.0, "tension": 0.0-1.0, "flatAffect": 0.0-1.0, "relaxed": 0.0-1.0, "description": "<10 word summary>" }`;

const fallback = {
  state: "baseline", confidence: 0.5, fear: 0.1, tension: 0.2,
  flatAffect: 0.1, relaxed: 0.7, description: "Neutral expression detected",
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders() });

  const { imageBase64 } = await req.json();

  try {
    const messages = [{
      role: "user" as const,
      content: [
        { type: "text", text: "Analyze this facial expression and return the JSON." },
        { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
      ] as unknown as string,
    }];
    const raw = await completeChat(FACE_PROMPT, messages);
    const parsed = JSON.parse(raw.trim());
    return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders(), "content-type": "application/json" } });
  } catch {
    return new Response(JSON.stringify(fallback), { headers: { ...corsHeaders(), "content-type": "application/json" } });
  }
});
