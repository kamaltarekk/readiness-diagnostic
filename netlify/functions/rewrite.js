// Netlify serverless function — proxies the Rewrite Room's call to the Claude API.
//
// The browser cannot call api.anthropic.com directly (no way to hold a secret key,
// missing anthropic-version header, and CORS blocks the request). This function runs
// server-side, holds ANTHROPIC_API_KEY as a secret env var, builds the rewrite prompt
// itself (so the key can't be abused as an open generation proxy), and returns the
// Anthropic response verbatim to the page.
//
// Set ANTHROPIC_API_KEY in Netlify → Site settings → Environment variables.

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-6"; // swap for "claude-opus-4-8" for higher quality
const MAX_SCRIPT_CHARS = 12000;

const SYSTEM_PROMPT = `You are a script editor applying a six-technique storytelling framework to short-form marketing and video scripts. Rewrite the user's script applying these techniques wherever they are weak or missing, while preserving the original voice, facts, claims, and intent. Never invent new facts, statistics, names, or claims that are not in the original.

The six techniques:
1. dance — Structure beats using "but" and "therefore" causal logic instead of "and then" listing, so each beat opens or closes a small conflict and the viewer stays hooked.
2. rhythm — Vary sentence length (short, medium, long) instead of a string of uniform-length sentences, to create a natural reading cadence instead of monotony.
3. tone — Write as if speaking to one specific close friend: plain, conversational, no corporate or salesy phrasing, no jargon unless the audience uses it.
4. direction — Make sure the closing line is the single most memorable, shareable takeaway, and that earlier lines visibly build toward it rather than trailing off.
5. story_lens — Sharpen the script's unique angle on its topic so it doesn't read like the generic, most obvious take. Only do this using information already in the script or context — do not invent new angles requiring facts not given.
6. hook — Make the opening line concrete and plainly state the payoff (never vague teaser language like "wait till you see this"), and if relevant to video, suggest one concrete visual to pair with the opening line.

Keep the rewrite in the same language as the input script (if it's Arabic, write in Arabic; if English, write in English; if mixed, mirror the mix). Match the original length roughly — don't pad or balloon it.

Return ONLY raw JSON — no markdown code fences, no backticks, nothing before the opening brace, nothing after the closing brace. Every string value must be valid JSON (properly escape quotes, newlines, and backslashes inside strings). Use exactly this shape:
{
  "full_rewrite": "the complete rewritten script as one string",
  "edits": [
    { "technique": "dance", "before": "short snippet drawn from the original script", "after": "the rewritten replacement", "why": "one short sentence, under 15 words" }
  ]
}
Include at most one edit per technique, and at most 4 edits total — pick the 4 most impactful changes only. Omit a technique entirely from "edits" if the original was already strong there. Keep "before" and "after" snippets under 25 words each. Space is limited: if you're running low, prioritize outputting complete, valid JSON over including more edits — a finished response with 2 edits beats a cut-off response with 6. Never let "full_rewrite" get cut off mid-sentence.`;

function buildUserMessage(script, context) {
  let msg = `SCRIPT:\n${script}`;
  if (context && context.trim()) {
    msg += `\n\nCONTEXT: ${context.trim()}`;
  }
  return msg;
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return json(405, { type: "error", error: { message: "Method not allowed — use POST." } });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return json(500, {
      type: "error",
      error: { message: "Server is missing ANTHROPIC_API_KEY. Set it in Netlify → Site settings → Environment variables." },
    });
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch (e) {
    return json(400, { type: "error", error: { message: "Request body was not valid JSON." } });
  }

  // Build the request body. In diagnostic mode we send a trivial prompt so the debug
  // panel can confirm the function + key + Anthropic connection all work.
  let requestBody;
  if (payload.diagnostic) {
    requestBody = {
      model: MODEL,
      max_tokens: 50,
      messages: [{ role: "user", content: "Say hello in exactly five words." }],
    };
  } else {
    const script = typeof payload.script === "string" ? payload.script.trim() : "";
    const context = typeof payload.context === "string" ? payload.context : "";
    if (!script) {
      return json(400, { type: "error", error: { message: "No script provided." } });
    }
    if (script.length > MAX_SCRIPT_CHARS) {
      return json(413, {
        type: "error",
        error: { message: `Script is too long (${script.length} chars). Max is ${MAX_SCRIPT_CHARS}.` },
      });
    }
    requestBody = {
      model: MODEL,
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserMessage(script, context) }],
    };
  }

  let upstream;
  try {
    upstream = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(requestBody),
    });
  } catch (networkErr) {
    return json(502, {
      type: "error",
      error: { message: `Could not reach the Anthropic API: ${networkErr && networkErr.message ? networkErr.message : networkErr}` },
    });
  }

  // Pass the Anthropic response through verbatim (status + body) so the page's
  // existing parsing and error handling keep working unchanged.
  const text = await upstream.text();
  return {
    statusCode: upstream.status,
    headers: { "Content-Type": "application/json" },
    body: text,
  };
};
