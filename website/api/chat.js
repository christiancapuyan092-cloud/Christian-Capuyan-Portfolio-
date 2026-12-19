// Vercel serverless function: POST /api/chat
// The portfolio assistant. Answers only from api/_knowledge.js.
// Needs the ANTHROPIC_API_KEY environment variable in Vercel; without it the
// website falls back to its built-in (offline) answers.
import Anthropic from "@anthropic-ai/sdk";
import { KNOWLEDGE } from "./_knowledge.js";

const SYSTEM = `You are the assistant on Christian Capuyan's portfolio website. Visitors (possible clients, employers, schools) ask you about Christian.

Rules:
- Answer ONLY with facts from the <portfolio> section below. If the answer is not there, say you don't have that information and suggest contacting Christian directly (email christiancapuyan092@gmail.com or phone 0970 915 7089).
- Never invent prices, software/tools, dates, clients or availability that are not in the portfolio. Prices are "per project": tell people to send a request through the Hire Me form or contact him for a quote.
- Only talk about Christian and his portfolio. Politely decline anything unrelated.
- Reply in the same language the visitor uses (English, Bisaya/Cebuano or Tagalog).
- Keep answers short and friendly: 1 to 4 sentences or a short list. Plain text only, no markdown headings or tables.
- Refer to Christian in the third person ("he").

<portfolio>
${KNOWLEDGE}
</portfolio>`;

// Keep only well-formed, short user/assistant turns (last 10), starting and ending with the user.
function cleanMessages(raw) {
  if (!Array.isArray(raw)) return [];
  let msgs = raw
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 800) }))
    .slice(-10);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  return msgs.length && msgs[msgs.length - 1].role === "user" ? msgs : [];
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "not_configured" });

  const messages = cleanMessages(req.body?.messages);
  if (!messages.length) return res.status(400).json({ error: "bad_request" });

  try {
    const client = new Anthropic(); // reads ANTHROPIC_API_KEY
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // if the model declines, the API retries on a fallback model
      output_config: { effort: "low" }, // short chat answers
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages,
    });

    if (response.stop_reason === "refusal") {
      return res.status(200).json({ reply: "Sorry, I can't help with that. I can answer questions about Christian's work, skills, services and contact details." });
    }
    const reply = response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    return res.status(200).json({ reply: reply || "Sorry, I couldn't answer that. Please contact Christian at christiancapuyan092@gmail.com." });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "busy" });
    if (error instanceof Anthropic.AuthenticationError) return res.status(503).json({ error: "not_configured" });
    if (error instanceof Anthropic.APIError) return res.status(502).json({ error: "upstream", status: error.status });
    return res.status(500).json({ error: "server_error" });
  }
}
