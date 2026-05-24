import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { streamChat } from "../_shared/ai-client.ts";

const CRISIS_KEYWORDS = [
  "kill myself","suicide","want to die","end my life","self-harm",
  "hurt myself","cut myself","overdose","no reason to live","better off dead",
  "can't go on","ending it all","not worth living","end it all","take my life",
];

const CRISIS_RESPONSE =
  "I'm really concerned about what you just shared. Please reach out to the 988 Suicide & Crisis Lifeline by calling or texting **988** right now. You can also text HOME to **741741** to reach the Crisis Text Line. You are not alone, and help is available.";

const BASE_SYSTEM = `You are a supportive AI companion in a mental wellness app called Calm Anchor.
You are NOT a licensed therapist. NEVER diagnose conditions, prescribe treatments, or claim to replace professional mental health care.
Be warm, empathetic, and evidence-informed. Keep responses concise (2-4 sentences unless the user clearly needs more).
If the user expresses hopelessness, self-harm ideation, or mentions suicide, immediately route them to crisis resources.`;

const PERSONA_PROMPTS: Record<string, string> = {
  aria:  "You embody CBT principles — gently help users identify cognitive distortions and reframe thoughts.",
  maya:  "You use reflective listening. Mirror the user's language and validate feelings before offering perspective.",
  noah:  "You are a practical stress coach. Offer concrete, actionable micro-strategies for managing acute stress.",
  luna:  "You are a mindfulness guide. Invite the user to ground in the present moment using breath and senses.",
  ethan: "You are an energetic motivational coach. Celebrate small wins and keep the user moving forward.",
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders() });

  const { messages, therapistId, topic } = await req.json();
  const lastMessage: string = messages[messages.length - 1]?.content ?? "";

  if (CRISIS_KEYWORDS.some((kw) => lastMessage.toLowerCase().includes(kw))) {
    return new Response(
      JSON.stringify({ crisis: true, content: CRISIS_RESPONSE }),
      { headers: { ...corsHeaders(), "content-type": "application/json" } },
    );
  }

  const personaHint = PERSONA_PROMPTS[therapistId] ?? "";
  const topicHint = topic ? `The user's focus area is: ${topic}.` : "";
  const systemPrompt = [BASE_SYSTEM, personaHint, topicHint].filter(Boolean).join("\n\n");

  try {
    const stream = await streamChat(systemPrompt, messages);
    return new Response(stream, {
      headers: { ...corsHeaders(), "content-type": "text/event-stream", "x-content-type-options": "nosniff" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders(), "content-type": "application/json" },
    });
  }
});
