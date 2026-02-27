// =====================================================================
// Jump Platform — analyze-user Edge Function
// Supabase Edge Function (Deno runtime)
// =====================================================================
// Accepts AI interview data, calls Groq LLM, and upserts the
// structured result into student_analysis using the service_role key
// (bypasses RLS — the "Analysis Shield" write path).
// =====================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
};

interface AnalysisRequest {
    student_id: string;
    interview_transcript?: string;
    cv_text?: string;
    github_links?: string[];
}

interface AIAnalysisResult {
    strengths: string[];
    weaknesses: string[];
    future_projections: Record<string, unknown>;
    market_relevance_score: number;
}

// ── Groq AI call ────────────────────────────────────────────────────
const GROQ_MODELS = [
    "llama-3.3-70b-versatile",
    "llama3-70b-8192",
    "llama-3.1-70b-versatile",
];

async function generateAnalysis(
    transcript: string,
    cvText: string,
    githubLinks: string[]
): Promise<AIAnalysisResult> {
    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY is not configured in Edge Function secrets");
    }

    const systemPrompt = `You are a strict, realistic career analyst AI for the Jump platform (based in Kazakhstan).
You analyze candidate data from multiple sources: interview transcripts, CV/resume text, GitHub profiles, portfolio links, LinkedIn, and social presence.

CRITICAL RULES FOR REALISM:
- Match scores MUST reflect the student's ACTUAL demonstrated level based on the provided data. A student who "knows a bit of Python" gets 20-40%, NOT 80-95%.
- Only list skills the candidate ACTUALLY has based on the data provided. Do NOT invent skills they never mentioned.
- For GitHub profiles: analyze the languages used in repos, number of repos, and stars to infer coding skills.
- For CV text: extract skills, education, and experience mentioned.
- For portfolio/LinkedIn/social: note the professional presence and any relevant info.
- Scores should typically range 25-65% for students. Only give 70%+ if solid evidence of deep expertise.
- Salaries must be realistic ANNUAL figures in Kazakhstani Tenge (₸). Entry-level: 1,200,000-3,600,000 ₸/year. Mid: 3,600,000-7,200,000 ₸/year. Senior: 7,200,000-14,400,000 ₸/year.
- Weaknesses must be SPECIFIC to what the candidate lacks, not generic advice.
- If the data is minimal, still generate a valid analysis but with lower scores and more growth areas.

Return a JSON object with EXACTLY this structure:
{
  "strengths": ["specific strength based on data..."],
  "weaknesses": ["specific weakness or gap..."],
  "market_relevance_score": <integer 15-70 for students>,
  "roles": [
    {
      "id": "1",
      "title": "Role Title",
      "icon": "emoji",
      "score": <integer 25-75, realistic match based on demonstrated skills>,
      "skills": [
        { "name": "SkillName", "match": <int 10-80 based on demonstrated level>, "ideal": <int 60-95 what employer expects> }
      ],
      "marketRelevance": [
        { "year": "24", "value": <int> },
        { "year": "25", "value": <int> },
        { "year": "26", "value": <int> },
        { "year": "27", "value": <int> },
        { "year": "28", "value": <int> }
      ],
      "averageSalary": "X,XXX,XXX – Y,YYY,YYY ₸/year",
      "competencies": ["competency1", "competency2"],
      "analytics": {
        "weaknesses": ["specific weakness for this role..."],
        "improvements": ["specific actionable step..."],
        "future": "Realistic career trajectory description with salary range in ₸/year."
      }
    }
  ]
}

Generate exactly 3 roles. Each role must have 5-6 skills. Skills match values MUST be lower than ideal values for a student.
Base everything strictly on the data provided. Do NOT hallucinate skills or experience not mentioned in the data.`;

    const userPrompt = `
=== CANDIDATE DATA ===

${transcript && transcript.length > 10 ? `--- INTERVIEW TRANSCRIPT ---\n${transcript}\n` : ""}
${cvText && cvText.length > 10 ? `--- CV / RESUME / DATA HUB ---\n${cvText}\n` : ""}
${githubLinks?.length ? `--- GITHUB ---\n${githubLinks.join("\n")}\n` : ""}

Analyze this candidate based on ALL available data above. If data is limited, make conservative estimates. Return the JSON result.`;

    // Try each model in order until one succeeds
    let lastError = "";
    for (const model of GROQ_MODELS) {
        try {
            console.log(`[analyze-user] Trying Groq model: ${model}`);
            const response = await fetch(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${GROQ_API_KEY}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        model,
                        messages: [
                            { role: "system", content: systemPrompt },
                            { role: "user", content: userPrompt },
                        ],
                        temperature: 0.3,
                        max_tokens: 4096,
                        response_format: { type: "json_object" },
                    }),
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`[analyze-user] Groq model ${model} failed (${response.status}): ${errorText}`);
                lastError = `Groq API error with ${model} (${response.status}): ${errorText}`;
                continue; // Try next model
            }

            const data = await response.json();
            const content = data.choices?.[0]?.message?.content;

            if (!content) {
                console.error(`[analyze-user] Empty response from Groq model ${model}`);
                lastError = `Empty response from Groq model ${model}`;
                continue;
            }

            console.log(`[analyze-user] Successfully got response from model: ${model}`);
            const parsed: AIAnalysisResult = JSON.parse(content);

            // Clamp score to 0-100
            parsed.market_relevance_score = Math.max(
                0,
                Math.min(100, Math.round(parsed.market_relevance_score ?? 0))
            );

            return parsed;
        } catch (err) {
            console.error(`[analyze-user] Error with model ${model}:`, err);
            lastError = `${model}: ${(err as Error).message}`;
            continue;
        }
    }

    throw new Error(`All Groq models failed. Last error: ${lastError}`);
}

// ── Main handler ────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        console.log("[analyze-user] Function invoked");

        // ── Auth check ──────────────────────────────────────────────────
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            console.error("[analyze-user] Missing Authorization header");
            return new Response(
                JSON.stringify({ error: "Missing Authorization header" }),
                { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // Create an anon client to verify the caller's identity
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

        const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } },
        });

        const {
            data: { user },
            error: authError,
        } = await anonClient.auth.getUser();

        if (authError || !user) {
            console.error("[analyze-user] Auth failed:", authError?.message);
            return new Response(
                JSON.stringify({ error: "Unauthorized", details: authError?.message }),
                { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        console.log(`[analyze-user] Authenticated user: ${user.id}`);

        // Verify the caller's role — use service client to avoid RLS issues
        const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

        const { data: profile, error: profileError } = await serviceClient
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (profileError) {
            console.warn(`[analyze-user] Profile lookup warning: ${profileError.message}. Defaulting to student role.`);
        }

        const userRole = profile?.role || "student";
        console.log(`[analyze-user] User role: ${userRole}`);

        // ── Parse request body ──────────────────────────────────────────
        const body: AnalysisRequest = await req.json();
        console.log(`[analyze-user] Request body student_id: ${body.student_id}, transcript length: ${body.interview_transcript?.length ?? 0}`);

        if (!body.student_id) {
            return new Response(
                JSON.stringify({ error: "student_id is required" }),
                { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // Auth rules:
        // - Admin can analyze any student
        // - Student can only analyze themselves
        const isAdmin = userRole === "admin";
        const isSelfAnalysis = userRole === "student" && body.student_id === user.id;

        if (!isAdmin && !isSelfAnalysis) {
            console.error(`[analyze-user] Forbidden: role=${userRole}, student_id=${body.student_id}, user.id=${user.id}`);
            return new Response(
                JSON.stringify({
                    error: "Forbidden: you can only analyze your own profile",
                }),
                { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // ── Generate AI analysis ────────────────────────────────────────
        console.log("[analyze-user] Starting Groq AI analysis...");
        const analysis = await generateAnalysis(
            body.interview_transcript ?? "",
            body.cv_text ?? "",
            body.github_links ?? []
        );
        console.log("[analyze-user] AI analysis complete:", JSON.stringify(analysis).slice(0, 200));

        // ── Upsert into student_analysis using SERVICE ROLE KEY ─────────
        // This bypasses RLS — the only authorized write path.
        console.log("[analyze-user] Upserting into student_analysis...");

        const { data: upsertData, error: upsertError } = await serviceClient
            .from("student_analysis")
            .upsert(
                {
                    student_id: body.student_id,
                    strengths: analysis.strengths,
                    weaknesses: analysis.weaknesses,
                    future_projections: {
                        roles: (analysis as any).roles || [],
                        market_relevance_score: analysis.market_relevance_score,
                    },
                    market_relevance_score: analysis.market_relevance_score,
                    last_ai_update: new Date().toISOString(),
                },
                { onConflict: "student_id" }
            )
            .select()
            .single();

        if (upsertError) {
            console.error("[analyze-user] Upsert error:", upsertError);
            throw new Error(`Upsert failed: ${upsertError.message}`);
        }

        console.log("[analyze-user] Upsert successful for student:", body.student_id);

        return new Response(
            JSON.stringify({
                success: true,
                data: upsertData,
            }),
            {
                status: 200,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
        );
    } catch (err) {
        console.error("[analyze-user] Unhandled error:", err);
        return new Response(
            JSON.stringify({ error: (err as Error).message }),
            {
                status: 500,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
        );
    }
});
