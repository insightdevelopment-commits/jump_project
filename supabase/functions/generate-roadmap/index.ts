// =====================================================================
// Jump Platform — generate-roadmap Edge Function
// Supabase Edge Function (Deno runtime)
// =====================================================================
// Called via: supabase.functions.invoke('generate-roadmap', { body: { force: true/false } })
// Reads student_analysis, calls Groq, returns a personalised LogicQuest TIERS tree.
// Caches result in future_projections.roadmap for 7 days.
// =====================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const GROQ_MODELS = [
    "llama-3.3-70b-versatile",
    "llama3-70b-8192",
    "llama-3.1-70b-versatile",
];

// ── Types ─────────────────────────────────────────────────────────────
interface GeneratedRoadmap {
    field: string;
    targetRole: string;
    summary: string;
    tiers: Array<{
        id: string;
        title: string;
        subtitle: string;
        nodes: Array<{
            id: string;
            title: string;
            type: string;
            status: string;
            jcReward: number;
            gap: string;
            time?: string;
            difficulty?: string;
            employer?: string;
            resources?: string[];
        }>;
    }>;
}

// ── Groq roadmap generation ────────────────────────────────────────────
async function callGroqForRoadmap(
    strengths: string[],
    weaknesses: string[],
    roles: Array<{ title: string; score: number }>,
    marketScore: number
): Promise<GeneratedRoadmap> {
    const apiKey = Deno.env.get("GROQ_API_KEY");
    if (!apiKey) throw new Error("GROQ_API_KEY secret is not set");

    const topRole = roles.length > 0
        ? [...roles].sort((a, b) => b.score - a.score)[0]
        : null;

    const rolesText = roles.length > 0
        ? roles.map((r) => `${r.title} (${r.score}%)`).join(", ")
        : "Not yet determined — infer from skill data below";

    const systemPrompt = `You are a personalised learning roadmap designer for Jump, a student career platform in Kazakhstan.
Generate a LogicQuest skill tree with EXACTLY 3 tiers tailored to the student's career field and gaps.

TIER IDs and titles must be exactly:
- "foundation" → "Roots (Foundation)"
- "trunk" → "Trunk (Specializations)"
- "canopy" → "Canopy (Expert Levels)"

RULES:
- Each tier has 3–4 regular nodes + exactly 1 boss node (type "boss") as the LAST node
- Regular node types: "lesson", "practice", or "p2p"
- ONLY the very first node (foundation tier, index 0) gets status "available"; all others get "locked"
- jcReward ranges: lesson=100–300, practice=300–700, p2p=200–400, boss=800–2000
- Every node MUST have: id, title, type, status, jcReward, gap, time, difficulty
- Boss nodes MUST have "employer" field (use real Kazakhstan companies: Kaspi.kz, Kolesa Group, Jusan Bank, AITU, Damu Fund, Halyk Bank, etc.)
- Nodes must use SPECIFIC tools/concepts for the exact field (web dev → HTML/CSS/JS/React; medicine → anatomy/pharmacology/clinical reasoning; design → Figma/typography/UX research; marketing → SEO/copywriting/analytics; law → legal research/case analysis)
- Do NOT include skills already listed in strengths
- "summary" must be 1–2 encouraging sentences personalised to the student's role

Output ONLY valid JSON. No markdown fences, no explanation, nothing outside the JSON object.

Required JSON shape:
{
  "field": "string (e.g. Web Development)",
  "targetRole": "string (e.g. Frontend Developer)",
  "summary": "string",
  "tiers": [
    {
      "id": "foundation",
      "title": "Roots (Foundation)",
      "subtitle": "string",
      "nodes": [
        {"id":"f1","title":"...","type":"lesson","status":"available","jcReward":150,"gap":"...","time":"30m","difficulty":"Easy","resources":["..."]},
        {"id":"f2","title":"...","type":"practice","status":"locked","jcReward":300,"gap":"...","time":"45m","difficulty":"Medium"},
        {"id":"f3","title":"...","type":"lesson","status":"locked","jcReward":200,"gap":"...","time":"35m","difficulty":"Easy"},
        {"id":"boss_f","title":"...","type":"boss","status":"locked","jcReward":1000,"gap":"...","time":"90m","difficulty":"Hard","employer":"Kaspi.kz"}
      ]
    },
    {"id":"trunk","title":"Trunk (Specializations)","subtitle":"...","nodes":[...]},
    {"id":"canopy","title":"Canopy (Expert Levels)","subtitle":"...","nodes":[...]}
  ]
}`;

    const userPrompt = `Generate a personalised roadmap for this student:

TARGET ROLES: ${rolesText}
PRIMARY GOAL: ${topRole?.title ?? "Determine from skills below"}
MARKET RELEVANCE SCORE: ${marketScore}/100

STRENGTHS — student already knows these (DO NOT include in roadmap):
${strengths.length > 0 ? strengths.map((s) => `• ${s}`).join("\n") : "• None identified yet"}

WEAKNESSES / SKILL GAPS — build the roadmap to address these:
${weaknesses.length > 0 ? weaknesses.map((w) => `• ${w}`).join("\n") : "• General fundamentals in their chosen field"}

Output the complete roadmap JSON now.`;

    let lastError = "No models tried yet";

    for (const model of GROQ_MODELS) {
        try {
            console.log(`[generate-roadmap] Trying ${model}...`);

            const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        { role: "system", content: systemPrompt },
                        { role: "user", content: userPrompt },
                    ],
                    temperature: 0.35,
                    max_tokens: 4096,
                    response_format: { type: "json_object" },
                }),
            });

            if (!res.ok) {
                const errText = await res.text();
                lastError = `${model} HTTP ${res.status}: ${errText.slice(0, 300)}`;
                console.error(`[generate-roadmap] ${lastError}`);
                continue;
            }

            const data = await res.json();
            const content: string | undefined = data.choices?.[0]?.message?.content;

            if (!content) {
                lastError = `${model} returned empty content`;
                console.error(`[generate-roadmap] ${lastError}`);
                continue;
            }

            // Strip potential markdown fences just in case
            const cleanContent = content
                .replace(/^```json\s*/i, "")
                .replace(/^```\s*/i, "")
                .replace(/\s*```$/i, "")
                .trim();

            const parsed: GeneratedRoadmap = JSON.parse(cleanContent);

            if (!Array.isArray(parsed.tiers) || parsed.tiers.length === 0) {
                lastError = `${model} returned invalid tiers structure`;
                continue;
            }

            console.log(`[generate-roadmap] ✅ Success with ${model} → field: "${parsed.field}", role: "${parsed.targetRole}"`);
            return parsed;

        } catch (err) {
            lastError = `${model} exception: ${(err as Error).message}`;
            console.error(`[generate-roadmap] ${lastError}`);
        }
    }

    throw new Error(`All Groq models failed. Last error: ${lastError}`);
}

// ── Main Deno handler ──────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    const respond = (body: unknown, status = 200) =>
        new Response(JSON.stringify(body), {
            status,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
        });

    try {
        // ── Step 1: Read body FIRST — request body stream can only be consumed once ──
        let forceRegen = false;
        try {
            const rawBody = await req.text();
            if (rawBody && rawBody.trim().length > 0) {
                const parsedBody = JSON.parse(rawBody);
                forceRegen = parsedBody?.force === true;
            }
        } catch (_parseErr) {
            // No body or malformed — fine, force stays false
        }

        // ── Step 2: Auth check ─────────────────────────────────────────
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            return respond({ error: "Missing Authorization header" }, 401);
        }

        const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
        const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
        const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

        const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            global: { headers: { Authorization: authHeader } },
        });

        const { data: { user }, error: authErr } = await anonClient.auth.getUser();
        if (authErr || !user) {
            console.error("[generate-roadmap] Auth error:", authErr?.message);
            return respond({ error: "Unauthorized" }, 401);
        }

        console.log(`[generate-roadmap] Request from user: ${user.id} | force: ${forceRegen}`);
        const serviceClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

        // ── Step 3: Fetch student analysis ────────────────────────────
        const { data: analysis, error: dbErr } = await serviceClient
            .from("student_analysis")
            .select("strengths, weaknesses, future_projections, market_relevance_score")
            .eq("student_id", user.id)
            .maybeSingle();

        if (dbErr) {
            console.error("[generate-roadmap] DB error:", dbErr.message);
            return respond({ error: `Database error: ${dbErr.message}` }, 500);
        }

        if (!analysis) {
            return respond({
                error: "no_analysis",
                message: "Complete an AI Interview first to generate your personalised roadmap.",
            }, 404);
        }

        // ── Step 4: Return cache if fresh and not forced ───────────────
        const cachedRoadmap = analysis.future_projections?.roadmap;
        const lastGenAt: string | undefined = analysis.future_projections?.roadmap_generated_at;
        const ageMs = lastGenAt ? (Date.now() - new Date(lastGenAt).getTime()) : Infinity;
        const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

        if (cachedRoadmap?.tiers?.length > 0 && ageMs < SEVEN_DAYS_MS && !forceRegen) {
            console.log("[generate-roadmap] Serving cached roadmap (age: " + Math.round(ageMs / 3600000) + "h)");
            return respond({ success: true, roadmap: cachedRoadmap, cached: true });
        }

        // ── Step 5: Generate fresh roadmap via Groq ───────────────────
        const strengths: string[] = analysis.strengths ?? [];
        const weaknesses: string[] = analysis.weaknesses ?? [];
        const roles: Array<{ title: string; score: number }> =
            (analysis.future_projections?.roles ?? []).filter(
                (r: { title?: unknown; score?: unknown }) =>
                    typeof r.title === "string" && typeof r.score === "number"
            );
        const marketScore: number = analysis.market_relevance_score ?? 0;

        console.log(`[generate-roadmap] Generating | roles: ${roles.length} | strengths: ${strengths.length} | weaknesses: ${weaknesses.length}`);

        const roadmap = await callGroqForRoadmap(strengths, weaknesses, roles, marketScore);

        // ── Step 6: Persist roadmap in student_analysis ───────────────
        const updatedProjections = {
            ...(analysis.future_projections ?? {}),
            roadmap,
            roadmap_generated_at: new Date().toISOString(),
        };

        const { error: updateErr } = await serviceClient
            .from("student_analysis")
            .update({ future_projections: updatedProjections })
            .eq("student_id", user.id);

        if (updateErr) {
            // Non-fatal: roadmap was generated, just not persisted
            console.error("[generate-roadmap] Failed to persist roadmap:", updateErr.message);
        } else {
            console.log("[generate-roadmap] Roadmap persisted for user:", user.id);
        }

        return respond({ success: true, roadmap, cached: false });

    } catch (err) {
        const msg = (err as Error).message ?? "Unknown error";
        console.error("[generate-roadmap] Unhandled error:", msg);
        return respond({ error: msg }, 500);
    }
});