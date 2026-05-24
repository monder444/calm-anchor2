const provider = Deno.env.get("AI_PROVIDER") ?? "anthropic";
const apiKey   = Deno.env.get("AI_API_KEY") ?? "";
const model    = Deno.env.get("AI_MODEL") ?? "claude-3-5-haiku-20241022";
const baseUrl  = Deno.env.get("AI_BASE_URL");

interface Message { role: "user" | "assistant"; content: string; }

export async function streamChat(
  systemPrompt: string,
  messages: Message[],
): Promise<ReadableStream<Uint8Array>> {
  let url: string;
  let headers: Record<string, string>;
  let body: unknown;

  if (provider === "anthropic") {
    url = baseUrl ?? "https://api.anthropic.com/v1/messages";
    headers = {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    };
    body = { model, system: systemPrompt, messages, max_tokens: 1024, stream: true };
  } else {
    url = baseUrl ?? "https://api.openai.com/v1/chat/completions";
    headers = { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" };
    body = { model, messages: [{ role: "system", content: systemPrompt }, ...messages], stream: true };
  }

  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  if (!res.ok || !res.body) throw new Error(`AI request failed: ${res.status}`);
  return res.body;
}

export async function completeChat(
  systemPrompt: string,
  messages: Message[],
): Promise<string> {
  let url: string;
  let headers: Record<string, string>;
  let body: unknown;

  if (provider === "anthropic") {
    url = baseUrl ?? "https://api.anthropic.com/v1/messages";
    headers = { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" };
    body = { model, system: systemPrompt, messages, max_tokens: 1024 };
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
    const json = await res.json();
    return json.content?.[0]?.text ?? "";
  } else {
    url = baseUrl ?? "https://api.openai.com/v1/chat/completions";
    headers = { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" };
    body = { model, messages: [{ role: "system", content: systemPrompt }, ...messages] };
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
    const json = await res.json();
    return json.choices?.[0]?.message?.content ?? "";
  }
}
