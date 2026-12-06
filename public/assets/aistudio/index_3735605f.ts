// Ankur AI: strength tagging and parent-example checks.
// The Anthropic API key stays on the server. Deploy with:
//   supabase functions deploy ankur-ai
//   supabase secrets set ANTHROPIC_API_KEY=... ANKUR_AI_MODEL=claude-haiku-5-5 ALLOWED_ORIGIN=https://your-site
import { createClient } from "jsr:@supabase/supabase-js@2";

const ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "*";
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function askClaude(prompt: string): Promise<unknown> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": Deno.env.get("ANTHROPIC_API_KEY") ?? "",
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: Deno.env.get("ANKUR_AI_MODEL") ?? "claude-haiku-5-5",
      max_tokens: 300,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!r.ok) throw new Error(`Claude API ${r.status}`);
  const out = await r.json();
  const text = (out.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("No JSON in reply");
  return JSON.parse(text.slice(start, end + 1));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  // Only signed-in members of the school may use the AI.
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: "sign in required" }, 401);
  const body = await req.json().catch(() => ({}));
  const school = String(body.school ?? "");
  const { data: member } = await sb.from("memberships").select("role").eq("school_id", school).eq("user_id", user.id).maybeSingle();
  if (!member) return json({ error: "not a member" }, 403);

  const text = String(body.text ?? "").slice(0, 1000); // names are already removed by the app
  try {
    if (body.task === "tag") {
      const list = (body.strengths ?? []).map((s: { id: string; name: string }) => `${s.id}: ${s.name}`).join("; ");
      const r = await askClaude(
        `You tag a teacher's short observation of a Class 6 child in an Indian school with the natural strengths it shows. ` +
        `Strengths (id: name): ${list}. Tag only what the described action shows, at most 2. ` +
        `Reply with only JSON like {"ids":["per"],"reason":"one short sentence in plain English"}. Observation: "${text}"`,
      ) as { ids?: unknown; reason?: unknown };
      const allowed = new Set((body.strengths ?? []).map((s: { id: string }) => s.id));
      const ids = Array.isArray(r.ids) ? r.ids.map(String).filter((i) => allowed.has(i)).slice(0, 2) : [];
      return json({ ids, reason: String(r.reason ?? "").slice(0, 180) });
    }
    if (body.task === "check") {
      const r = await askClaude(
        `A parent in India wrote this example about their 11-year-old child to show the strength "${String(body.strength ?? "")}": "${text}". ` +
        `Decide whether it describes one specific, observable moment (what the child did, in what situation) rather than general praise, ` +
        `a label, or a comparison with other children. Reply with only JSON like {"specific":true,"issues":["up to 2 short, friendly tips"]}.`,
      ) as { specific?: unknown; issues?: unknown };
      return json({ specific: r.specific === true, issues: Array.isArray(r.issues) ? r.issues.slice(0, 2).map(String) : [] });
    }
    return json({ error: "unknown task" }, 400);
  } catch (_e) {
    return json({ error: "ai unavailable" }, 502); // the app falls back to its rule-based checks
  }
});
