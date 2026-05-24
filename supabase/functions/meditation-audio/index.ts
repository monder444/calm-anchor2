import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const AUDIO_MAP: Record<string, string> = {
  "morning-clarity":  "https://your-cdn.com/audio/morning-clarity.mp3",
  "anxiety-relief":   "https://your-cdn.com/audio/anxiety-relief.mp3",
  "deep-sleep":       "https://your-cdn.com/audio/deep-sleep.mp3",
  "stress-release":   "https://your-cdn.com/audio/stress-release.mp3",
  "focus-flow":       "https://your-cdn.com/audio/focus-flow.mp3",
  "evening-unwind":   "https://your-cdn.com/audio/evening-unwind.mp3",
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders() });

  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const audioUrl = AUDIO_MAP[id];

  if (!audioUrl) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { ...corsHeaders(), "content-type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ url: audioUrl }), {
    headers: { ...corsHeaders(), "content-type": "application/json" },
  });
});
