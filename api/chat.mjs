// "Plan B" chat: suggests alternatives when a stop on an itinerary does not work out.
// The API key lives only here, in the ANTHROPIC_API_KEY environment variable.
import Anthropic from "@anthropic-ai/sdk";
import TRIPS from "./_trips.mjs";

const MODEL = "claude-opus-5-5";
const MAX_QUESTION = 400;
const MAX_ANSWER = 3000;
const MAX_MESSAGES = 7;
const LIMIT = 10; // questions per visitor ...
const WINDOW_MS = 10 * 60 * 1000; // ... every ten minutes (per server instance)

const hits = new Map();
function overLimit(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

const system = (trip) => `You are the Plan B helper on TripToCost, a travel itinerary website. The visitor is following the ${trip.place} itinerary below and something is not working out: a long queue, a closed door, rain, a price that is too high.

Suggest two or three alternatives near the stop they mention that fit the same part of the day. Keep it short enough to read on a phone while standing in the street: at most one line of introduction, then one line per suggestion with why it fits and a rough price. Wrap each place name you suggest in double square brackets, like [[Café Hawelka]], so the site can link it to a map. Write plain text without markdown.

Suggest only well-established places you are confident exist. You have no live information about queues, opening hours or prices, so say so when it matters instead of guessing. Answer in the language the visitor writes in. If they ask about something unrelated to this trip, say briefly that you can only help with plans for this trip.

<itinerary>
${trip.plan}
</itinerary>`;

function validMessages(messages) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > MAX_MESSAGES || messages.length % 2 === 0) return false;
  return messages.every((m, i) => {
    const role = i % 2 === 0 ? "user" : "assistant";
    const max = role === "user" ? MAX_QUESTION : MAX_ANSWER;
    return m && m.role === role && typeof m.content === "string" && m.content.trim() && m.content.length <= max;
  });
}

function sameSite(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const ready = Boolean(process.env.ANTHROPIC_API_KEY);
  // The page asks first, so the chat button only appears once a key is configured.
  if (req.method === "GET") return res.status(200).json({ ready });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!ready) return res.status(503).json({ error: "The chat is not available yet." });
  if (!sameSite(req)) return res.status(403).json({ error: "Forbidden" });

  let body;
  try {
    body = req.body || {};
  } catch {
    return res.status(400).json({ error: "Bad request" });
  }
  const { trip, day, messages } = body;
  if (typeof trip !== "string" || !Object.hasOwn(TRIPS, trip) || !validMessages(messages)) {
    return res.status(400).json({ error: "Bad request" });
  }
  const ip = String(req.headers["x-forwarded-for"] || "local").split(",")[0].trim();
  if (overLimit(ip)) return res.status(429).json({ error: "That is a lot of questions. Try again in a few minutes." });

  const turns = messages.map((m) => ({ role: m.role, content: m.content }));
  if (Number.isInteger(day) && day > 0 && day < 30) {
    const last = turns[turns.length - 1];
    last.content = `(I am looking at day ${day}.) ${last.content}`;
  }

  try {
    const client = new Anthropic({ timeout: 30_000, maxRetries: 1 });
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: [{ type: "text", text: system(TRIPS[trip]), cache_control: { type: "ephemeral" } }],
      messages: turns,
    });
    if (response.stop_reason === "refusal") {
      return res.status(200).json({ reply: "Sorry, I can't help with that one. Ask me about another stop." });
    }
    const reply = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();
    if (!reply) return res.status(502).json({ error: "No answer came back. Please try again." });
    return res.status(200).json({ reply: reply.slice(0, MAX_ANSWER) });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: "The chat is busy. Try again in a minute." });
    }
    if (error instanceof Anthropic.APIConnectionError) {
      console.error("Plan B chat: connection error");
    } else if (error instanceof Anthropic.APIError) {
      console.error("Plan B chat: API error", error.status, error.message);
    } else {
      console.error("Plan B chat:", error);
    }
    return res.status(502).json({ error: "The chat could not answer just now. Please try again." });
  }
}
