import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const AUDIO_MAP: Record<string, string> = {
  "breathing-3":    "https://drive.google.com/uc?export=download&id=1nzkNZ9r2SWWn86NTDykEkCj4HosAgfGb&confirm=t",
  "breathing-5":    "https://drive.google.com/uc?export=download&id=1eucLhrVRBT7FCTzdbpns7MCLb4PILK0t&confirm=t",
  "body-scan-4":    "https://drive.google.com/uc?export=download&id=1JZ6NgU55LvekM5ZlZDc1nl8NGTxH8MtZ&confirm=t",
  "tension-release":"https://drive.google.com/uc?export=download&id=1dcsW9byG8G4Gyb1hFvtFS27LnrBdfvDA&confirm=t",
  "breathing-space":"https://drive.google.com/uc?export=download&id=19cCxG03o26RJB57g4xMUdyoDQlvaK8vS&confirm=t",
  "body-scan-15":   "https://drive.google.com/uc?export=download&id=1H0oMBIwIDAg3X3elQwI_i2CIFAbcgPBJ&confirm=t",
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const audioUrl = AUDIO_MAP[id];

  if (!audioUrl) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { ...corsHeaders, "content-type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ url: audioUrl }), {
    headers: { ...corsHeaders, "content-type": "application/json" },
  });
});
