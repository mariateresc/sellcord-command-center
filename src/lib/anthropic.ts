import Anthropic from "@anthropic-ai/sdk";

let _client: Anthropic | null = null;

function getClient() {
  if (!_client) {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("ANTHROPIC_API_KEY not configured");
    _client = new Anthropic({ apiKey: key });
  }
  return _client;
}

export async function generate(prompt: string): Promise<string> {
  const msg = await getClient().messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });
  return msg.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { type: "text"; text: string }).text)
    .join("\n");
}
