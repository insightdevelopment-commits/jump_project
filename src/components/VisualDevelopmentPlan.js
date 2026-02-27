// =====================================================================
// Jump Platform — VisualDevelopmentPlan (LogicQuest Tree)
// =====================================================================
// Calls Groq DIRECTLY from the client (same pattern as AIInterview.js).
// No edge function required. Reads student_analysis from Supabase,
// builds a personalised roadmap, saves it back, and renders the tree.
// =====================================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, ScrollView,
    TouchableOpacity, Animated, Platform, ActivityIndicator,
    RefreshControl, Dimensions, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../services/supabaseClient';
import { GROQ_API_KEY } from '../services/config';

import LessonView from './LessonView';
import PracticeView from './PracticeView';

const { width } = Dimensions.get('window');

// ── Groq models to try in order ───────────────────────────────────────
const GROQ_MODELS = [
    'llama-3.3-70b-versatile',
    'llama3-70b-8192',
    'llama-3.1-70b-versatile',
];

// ── Fallback tree (shown before analysis is done) ─────────────────────
const FALLBACK_TIERS = [
    {
        id: 'foundation',
        title: 'Roots (Foundation)',
        subtitle: 'Complete your AI Interview to unlock your personalised tree',
        nodes: [
            {
                id: 'demo_f1',
                title: 'Complete AI Interview',
                type: 'lesson',
                status: 'available',
                jcReward: 0,
                gap: 'Answer 5 questions or upload your CV so Jump can build your unique roadmap.',
                time: '5m',
                difficulty: 'Easy',
            },
        ],
    },
];

// ── Colours & icons per node type ────────────────────────────────────
const TYPE_COLORS = {
    lesson: '#2196F3',
    practice: '#4CAF50',
    boss: '#FF5722',
    p2p: '#9C27B0',
};
const TYPE_ICONS = {
    lesson: 'book-outline',
    practice: 'terminal-outline',
    boss: 'skull-outline',
    p2p: 'people-outline',
};

// ─────────────────────────────────────────────────────────────────────
// Groq: generate a personalised roadmap
// ─────────────────────────────────────────────────────────────────────
async function generateRoadmapViaGroq(strengths, weaknesses, roles, marketScore) {
    const topRole = roles.length > 0
        ? [...roles].sort((a, b) => b.score - a.score)[0]
        : null;

    const rolesText = roles.length > 0
        ? roles.map(r => `${r.title} (${r.score}%)`).join(', ')
        : 'Not yet determined — infer from skill data below';

    const systemPrompt = `You are a personalised learning roadmap designer for Jump, a student career platform in Kazakhstan.
Generate a LogicQuest skill tree with EXACTLY 3 tiers tailored to the student's career field and gaps.

TIER IDs must be exactly: "foundation", "trunk", "canopy"
TIER titles must be exactly: "Roots (Foundation)", "Trunk (Specializations)", "Canopy (Expert Levels)"

STRICT RULES:
- Each tier: 3–4 regular nodes + exactly 1 boss node (type "boss") as the LAST node in the array
- Regular node types: "lesson", "practice", or "p2p"
- ONLY the very first node of the foundation tier gets status "available" — ALL others must be "locked"
- jcReward: lesson=100–300, practice=300–700, p2p=200–400, boss=800–2000
- Every node MUST have: id, title, type, status, jcReward, gap, time, difficulty
- Boss nodes MUST have an "employer" field — use real Kazakhstan companies relevant to the field (Kaspi.kz, Kolesa Group, Jusan Bank, AITU, Damu Fund, Halyk Bank, Choco, etc.)
- Use SPECIFIC tools/concepts for the exact career field (web dev → HTML/CSS/JS/React; medicine → anatomy/pharmacology; design → Figma/typography/UX; marketing → SEO/copywriting/analytics; finance → Excel/modeling/Bloomberg)
- Do NOT include skills the student already has (listed under strengths)
- "summary" must be 1–2 encouraging sentences personalised to the student's target role

Return ONLY a valid JSON object. No markdown, no code fences, nothing outside the JSON.

Required JSON shape:
{
  "field": "Web Development",
  "targetRole": "Frontend Developer",
  "summary": "You're on a great path...",
  "tiers": [
    {
      "id": "foundation",
      "title": "Roots (Foundation)",
      "subtitle": "Core skills to close your gaps",
      "nodes": [
        {"id":"f1","title":"CSS Flexbox & Grid","type":"lesson","status":"available","jcReward":150,"gap":"Master responsive layout — the #1 skill gap for junior frontend roles.","time":"30m","difficulty":"Easy","resources":["css-tricks.com/snippets/css/a-guide-to-flexbox"]},
        {"id":"f2","title":"JavaScript Promises & Async/Await","type":"practice","status":"locked","jcReward":300,"gap":"Asynchronous code is unavoidable in modern web apps.","time":"45m","difficulty":"Medium"},
        {"id":"f3","title":"Git & GitHub Workflow","type":"p2p","status":"locked","jcReward":250,"gap":"All real teams use Git. You need this before any internship.","time":"35m","difficulty":"Easy"},
        {"id":"boss_f","title":"Build & Deploy a Portfolio Site","type":"boss","status":"locked","jcReward":1000,"gap":"Prove you can ship a real product from scratch.","time":"120m","difficulty":"Hard","employer":"Kaspi.kz"}
      ]
    },
    {"id":"trunk","title":"Trunk (Specializations)","subtitle":"Intermediate specialised skills","nodes":[]},
    {"id":"canopy","title":"Canopy (Expert Levels)","subtitle":"Advanced mastery & real challenges","nodes":[]}
  ]
}`;

    const userPrompt = `Generate a personalised roadmap for this student:

TARGET ROLES: ${rolesText}
PRIMARY GOAL: ${topRole?.title ?? 'Determine from skills below'}
MARKET RELEVANCE SCORE: ${marketScore}/100

STRENGTHS — student already knows these (DO NOT add to roadmap):
${strengths.length > 0 ? strengths.map(s => `• ${s}`).join('\n') : '• None identified yet'}

WEAKNESSES / SKILL GAPS — build the roadmap to address these:
${weaknesses.length > 0 ? weaknesses.map(w => `• ${w}`).join('\n') : '• General fundamentals in their chosen field'}

Output the complete roadmap JSON now.`;

    let lastError = 'No models tried';

    for (const model of GROQ_MODELS) {
        try {
            console.log(`[LogicQuest] Trying Groq model: ${model}`);

            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${GROQ_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt },
                    ],
                    temperature: 0.35,
                    max_tokens: 4096,
                    response_format: { type: 'json_object' },
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                lastError = `${model} HTTP ${response.status}: ${errText.slice(0, 200)}`;
                console.warn(`[LogicQuest] ${lastError}`);
                continue;
            }

            const data = await response.json();
            const content = data.choices?.[0]?.message?.content;

            if (!content) {
                lastError = `${model} returned empty content`;
                console.warn(`[LogicQuest] ${lastError}`);
                continue;
            }

            // Strip accidental markdown fences
            const clean = content
                .replace(/^```json\s*/i, '')
                .replace(/^```\s*/i, '')
                .replace(/\s*```$/i, '')
                .trim();

            const parsed = JSON.parse(clean);

            if (!Array.isArray(parsed.tiers) || parsed.tiers.length === 0) {
                lastError = `${model} returned invalid tiers`;
                console.warn(`[LogicQuest] ${lastError}`);
                continue;
            }

            console.log(`[LogicQuest] ✅ Roadmap generated — field: "${parsed.field}", role: "${parsed.targetRole}"`);
            return parsed;

        } catch (err) {
            lastError = `${model} exception: ${err.message}`;
            console.warn(`[LogicQuest] ${lastError}`);
        }
    }

    throw new Error(`All Groq models failed. Last: ${lastError}`);
}

// ── Save roadmap to Supabase (fire-and-forget) ─────────────────
const persistRoadmap = async (userId, roadmap) => {
    try {
        const payload = {
            student_id: userId,
            field: roadmap.field,
            target_role: roadmap.targetRole,
            summary: roadmap.summary,
            tiers: roadmap.tiers,
            updated_at: new Date().toISOString()
        };

        const { error: updateErr } = await supabase
            .from('student_roadmaps')
            .upsert(payload, { onConflict: 'student_id' });

        if (updateErr) {
            console.warn('[LogicQuest] Could not persist roadmap:', updateErr.message);
        } else {
            console.log('[LogicQuest] Roadmap saved to Supabase student_roadmaps table');
        }
    } catch (e) {
        console.warn('[LogicQuest] persistRoadmap exception:', e.message);
    }
};

// ─────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────

const Connector = ({ isLast }) => {
    if (isLast) return null;
    return (
        <View style={styles.connectorWrap}>
            <View style={styles.connectorLine} />
            <Ionicons name="chevron-down" size={13} color="#333" style={{ marginTop: -5 }} />
        </View>
    );
};

const NodeItem = ({ node, isLast, expandedNodeId, setExpandedNodeId, onNavigateToPractice, onStartLesson }) => {
    const isExpanded = expandedNodeId === node.id;
    const isLocked = node.status === 'locked';
    const isCompleted = node.status === 'completed';
    const isBoss = node.type === 'boss';

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(opacityAnim, {
            toValue: isExpanded ? 1 : 0,
            duration: 220,
            useNativeDriver: true,
        }).start();
    }, [isExpanded]);

    const handlePress = () => {
        if (isLocked) return;
        Animated.sequence([
            Animated.timing(scaleAnim, { toValue: 0.96, duration: 70, useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 1.00, duration: 70, useNativeDriver: true }),
        ]).start();
        setExpandedNodeId(isExpanded ? null : node.id);
    };

    const typeColor = TYPE_COLORS[node.type] || '#9C27B0';
    const typeIcon = TYPE_ICONS[node.type] || 'code-slash-outline';
    const borderColor = isBoss ? '#FF5722'
        : isCompleted ? '#00C853'
            : isLocked ? '#2A2A2A'
                : typeColor;

    return (
        <View style={styles.nodeWrap}>
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <TouchableOpacity
                    activeOpacity={isLocked ? 1 : 0.82}
                    onPress={handlePress}
                    style={[
                        styles.nodeCard,
                        { borderColor },
                        isBoss && styles.bossCard,
                        isCompleted && styles.completedCard,
                        isLocked && styles.lockedCard,
                    ]}
                >
                    {isBoss && (
                        <LinearGradient
                            colors={['rgba(255,87,34,0.12)', 'transparent']}
                            style={StyleSheet.absoluteFill}
                            borderRadius={16}
                        />
                    )}

                    {/* ── Row ── */}
                    <View style={styles.nodeRow}>
                        <View style={[styles.nodeIconBox, { backgroundColor: isLocked ? '#1E1E1E' : `${typeColor}22` }]}>
                            <Ionicons
                                name={isLocked ? 'lock-closed' : isCompleted ? 'checkmark-circle' : typeIcon}
                                size={20}
                                color={isLocked ? '#444' : isCompleted ? '#00C853' : typeColor}
                            />
                        </View>

                        <View style={styles.nodeTitleWrap}>
                            <Text style={[styles.nodeTitle, isLocked && styles.nodeTitleLocked]}>
                                {node.title}
                            </Text>
                            <View style={styles.badgeRow}>
                                {node.type && (
                                    <View style={[styles.typeBadge, { backgroundColor: `${typeColor}22` }]}>
                                        <Text style={[styles.typeBadgeText, { color: typeColor }]}>
                                            {node.type.toUpperCase()}
                                        </Text>
                                    </View>
                                )}
                                {node.difficulty && (
                                    <View style={styles.diffBadge}>
                                        <Text style={styles.diffBadgeText}>{node.difficulty}</Text>
                                    </View>
                                )}
                            </View>
                        </View>

                        <View style={styles.jcBadge}>
                            <Ionicons name="diamond-outline" size={11} color="#FFD700" />
                            <Text style={styles.jcBadgeText}>+{node.jcReward}</Text>
                        </View>

                        {!isLocked && (
                            <Ionicons
                                name={isExpanded ? 'chevron-up' : 'chevron-down'}
                                size={15}
                                color="#555"
                                style={{ marginLeft: 4 }}
                            />
                        )}
                    </View>

                    {/* ── Expanded panel ── */}
                    <Animated.View style={{ opacity: opacityAnim, overflow: 'hidden' }}>
                        {isExpanded && (
                            <View style={styles.expandedPanel}>
                                {/* Stats */}
                                <View style={styles.statsRow}>
                                    <View style={styles.statPillJC}>
                                        <Ionicons name="diamond-outline" size={12} color="#FFD700" style={{ marginRight: 3 }} />
                                        <Text style={styles.statTextJC}>+{node.jcReward} JC</Text>
                                    </View>
                                    {node.time && (
                                        <View style={styles.statPill}>
                                            <Ionicons name="time-outline" size={12} color="#AAA" style={{ marginRight: 3 }} />
                                            <Text style={styles.statText}>{node.time}</Text>
                                        </View>
                                    )}
                                    {node.difficulty && (
                                        <View style={styles.statPill}>
                                            <Ionicons name="bar-chart-outline" size={12} color="#AAA" style={{ marginRight: 3 }} />
                                            <Text style={styles.statText}>{node.difficulty}</Text>
                                        </View>
                                    )}
                                </View>

                                <Text style={styles.loreText}>{node.gap}</Text>

                                {isBoss && node.employer && (
                                    <View style={styles.employerTag}>
                                        <Ionicons name="business-outline" size={13} color="#FF5722" style={{ marginRight: 6 }} />
                                        <Text style={styles.employerText}>Sponsored by {node.employer}</Text>
                                    </View>
                                )}

                                {node.resources?.length > 0 && (
                                    <View style={styles.resourcesWrap}>
                                        <Text style={styles.resourcesLabel}>📚 Resources:</Text>
                                        {node.resources.map((r, i) => (
                                            <Text key={i} style={styles.resourceItem}>• {r}</Text>
                                        ))}
                                    </View>
                                )}

                                <TouchableOpacity
                                    style={[styles.startBtn, { backgroundColor: typeColor }]}
                                    onPress={() => {
                                        if (node.type === 'lesson') {
                                            onStartLesson && onStartLesson(node);
                                        } else {
                                            onNavigateToPractice && onNavigateToPractice(node);
                                        }
                                    }}
                                >
                                    <Text style={styles.startBtnText}>
                                        {isBoss ? '⚔️ Attempt Challenge' : node.type === 'practice' ? '🚀 Start Practice' : '📖 Begin Lesson'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </Animated.View>
                </TouchableOpacity>
            </Animated.View>

            <Connector isLast={isLast} />
        </View>
    );
};

// ─────────────────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────────────────
export default function VisualDevelopmentPlan({ onBack, onNavigateToPractice, onStartInterview }) {
    const [tiers, setTiers] = useState(FALLBACK_TIERS);
    const [expandedNodeId, setExpandedNodeId] = useState(null);
    const [isFogActive, setIsFogActive] = useState(true);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);
    const [roadmapMeta, setRoadmapMeta] = useState(null);
    const [hasAnalysis, setHasAnalysis] = useState(false);

    // Lesson Viewer State
    const [viewerNode, setViewerNode] = useState(null); // the active lesson we are viewing
    const [viewerPracticeNode, setViewerPracticeNode] = useState(null); // active practice/boss we are viewing
    const [completingNode, setCompletingNode] = useState(false);

    const pulseAnim = useRef(new Animated.Value(0.4)).current;

    useEffect(() => {
        if (!loading) return;
        const anim = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
            ])
        );
        anim.start();
        return () => anim.stop();
    }, [loading]);

    // ── Main fetch / generate flow ─────────────────────────────────
    const fetchRoadmap = useCallback(async (force = false) => {
        try {
            setError(null);

            // 1. Get current user
            const { data: { user }, error: userErr } = await supabase.auth.getUser();
            if (userErr || !user) {
                console.warn('[LogicQuest] Not authenticated');
                setLoading(false);
                setRefreshing(false);
                return;
            }

            // 2. Fetch student_analysis row + student_roadmaps row
            const [analysisRes, roadmapRes] = await Promise.all([
                supabase
                    .from('student_analysis')
                    .select('strengths, weaknesses, future_projections, market_relevance_score')
                    .eq('student_id', user.id)
                    .maybeSingle(),
                supabase
                    .from('student_roadmaps')
                    .select('*')
                    .eq('student_id', user.id)
                    .maybeSingle()
            ]);

            const analysis = analysisRes.data;
            const dbErr = analysisRes.error;
            const roadmapData = roadmapRes.data;

            if (dbErr) {
                throw new Error(`DB error: ${dbErr.message}`);
            }

            // 3. No analysis yet → show CTA
            if (!analysis || (!analysis.strengths?.length && !analysis.weaknesses?.length)) {
                console.log('[LogicQuest] No analysis found — showing CTA');
                setHasAnalysis(false);
                setTiers(FALLBACK_TIERS);
                setLoading(false);
                setRefreshing(false);
                return;
            }

            setHasAnalysis(true);

            // 4. Use cached roadmap if fresh (< 7 days) and not forced
            const genAt = roadmapData?.updated_at;
            const ageMs = genAt ? Date.now() - new Date(genAt).getTime() : Infinity;
            const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

            if (roadmapData?.tiers?.length > 0 && ageMs < WEEK_MS && !force) {
                console.log('[LogicQuest] Using cached roadmap (age: ' + Math.round(ageMs / 3600000) + 'h)');
                applyRoadmap({
                    field: roadmapData.field,
                    targetRole: roadmapData.target_role,
                    summary: roadmapData.summary,
                    tiers: roadmapData.tiers
                });
                setLoading(false);
                setRefreshing(false);
                return;
            }

            // 5. Generate fresh roadmap via Groq (client-side)
            const strengths = analysis.strengths ?? [];
            const weaknesses = analysis.weaknesses ?? [];
            const roles = (analysis.future_projections?.roles ?? [])
                .filter(r => r && typeof r.title === 'string' && typeof r.score === 'number');
            const marketScore = analysis.market_relevance_score ?? 0;

            console.log(`[LogicQuest] Generating roadmap | roles: ${roles.length} | strengths: ${strengths.length} | weaknesses: ${weaknesses.length}`);

            const roadmap = await generateRoadmapViaGroq(strengths, weaknesses, roles, marketScore);

            // 6. Apply to UI
            applyRoadmap(roadmap);

            // 7. Save back to Supabase asynchronously
            persistRoadmap(user.id, roadmap);

        } catch (err) {
            console.error('[VisualDevelopmentPlan] fetchRoadmap error:', err);
            setError(err.message || 'Could not load your roadmap. Please try again.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    const applyRoadmap = (roadmap) => {
        if (!roadmap?.tiers?.length) return;
        setTiers(roadmap.tiers);
        setRoadmapMeta({
            field: roadmap.field,
            targetRole: roadmap.targetRole,
            summary: roadmap.summary,
        });
        setIsFogActive(false);
    };

    useEffect(() => { fetchRoadmap(); }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchRoadmap(true);
    };

    // ── Completion handlers ──────────────────────────────────────────
    // Common completion handler for both Lesson and Practice
    const handleCompleteNode = async (nodeId) => {
        setCompletingNode(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            // 1. Deep clone current tiers
            const newTiers = JSON.parse(JSON.stringify(tiers));

            let foundNode = false;
            let nodeUnlocked = false;

            // 2. Iterate to find and mark completed, then unlock the next
            for (let t = 0; t < newTiers.length; t++) {
                const tier = newTiers[t];
                for (let n = 0; n < tier.nodes.length; n++) {
                    const node = tier.nodes[n];

                    if (foundNode && !nodeUnlocked) {
                        // This is the immediate NEXT node -> unlock it
                        node.status = 'available';
                        nodeUnlocked = true;
                        break;
                    }

                    if (node.id === nodeId) {
                        node.status = 'completed';
                        foundNode = true;
                    }
                }
                if (nodeUnlocked) break;
            }

            // 3. Update local state
            setTiers(newTiers);
            setViewerNode(null);
            setViewerPracticeNode(null);

            // 4. Persist to DB
            const payload = {
                student_id: user.id,
                field: roadmapMeta.field,
                target_role: roadmapMeta.targetRole,
                summary: roadmapMeta.summary,
                tiers: newTiers,
                updated_at: new Date().toISOString()
            };

            const { error: updateErr } = await supabase
                .from('student_roadmaps')
                .upsert(payload, { onConflict: 'student_id' });

            if (updateErr) throw new Error(updateErr.message);

        } catch (error) {
            console.error('Failed to complete node:', error);
            Alert.alert('Error', 'Could not save your progress.');
        } finally {
            setCompletingNode(false);
            setViewerNode(null);
            setViewerPracticeNode(null);
        }
    };

    // ─────────────────────────────────────────────────────────────────
    // Render
    // ─────────────────────────────────────────────────────────────────
    if (viewerPracticeNode) {
        return (
            <PracticeView
                nodeData={viewerPracticeNode}
                onBack={() => setViewerPracticeNode(null)}
                onComplete={handleCompleteNode}
                isCompleting={completingNode}
            />
        );
    }

    if (viewerNode) {
        return (
            <LessonView
                nodeData={viewerNode}
                onBack={() => setViewerNode(null)}
                onComplete={handleCompleteNode}
                isCompleting={completingNode}
            />
        );
    }

    return (
        <SafeAreaView style={styles.container}>

            {/* ── Header ── */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={26} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>LogicQuest Tree</Text>
                <View style={styles.jcWalletBox}>
                    <Ionicons name="diamond" size={14} color="#FFD700" style={{ marginRight: 5 }} />
                    <Text style={styles.jcWalletText}>0 JC</Text>
                </View>
            </View>

            {/* ── Personalisation banner ── */}
            {roadmapMeta && (
                <View style={styles.metaBanner}>
                    <LinearGradient
                        colors={['rgba(156,39,176,0.2)', 'rgba(33,150,243,0.1)']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.metaRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
                            <Text style={styles.metaField}>{roadmapMeta.field}</Text>
                            <Text style={styles.metaArrow}> → </Text>
                            <Text style={styles.metaRole} numberOfLines={1}>{roadmapMeta.targetRole}</Text>
                        </View>
                        <TouchableOpacity style={styles.regenBtn} onPress={onRefresh} disabled={refreshing}>
                            <Ionicons name="refresh" size={14} color="#9C27B0" />
                        </TouchableOpacity>
                    </View>
                    {roadmapMeta.summary ? (
                        <Text style={styles.metaSummary}>{roadmapMeta.summary}</Text>
                    ) : null}
                </View>
            )}

            {/* ── Loading ── */}
            {loading && (
                <View style={styles.centreBox}>
                    <ActivityIndicator size="large" color="#9C27B0" />
                    <Animated.Text style={[styles.loadingText, { opacity: pulseAnim }]}>
                        ✨ Building your personalised roadmap...
                    </Animated.Text>
                    <Text style={styles.loadingSubText}>
                        Analysing your strengths, skill gaps and career goals
                    </Text>
                </View>
            )}

            {/* ── Error ── */}
            {!loading && error && (
                <View style={styles.centreBox}>
                    <Ionicons name="cloud-offline-outline" size={48} color="#F44336" />
                    <Text style={styles.errorText}>{error}</Text>
                    <TouchableOpacity
                        style={styles.retryBtn}
                        onPress={() => { setLoading(true); fetchRoadmap(); }}
                    >
                        <Text style={styles.retryBtnText}>Try Again</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* ── No analysis CTA ── */}
            {!loading && !error && !hasAnalysis && (
                <View style={styles.centreBox}>
                    <Ionicons name="analytics-outline" size={56} color="#9C27B0" style={{ marginBottom: 16 }} />
                    <Text style={styles.noAnalysisTitle}>Your tree awaits 🌱</Text>
                    <Text style={styles.noAnalysisText}>
                        Complete an AI Interview or upload your CV so Jump can build a personalised learning roadmap based on your interests and strengths.
                    </Text>
                    {onStartInterview && (
                        <TouchableOpacity style={styles.startInterviewBtn} onPress={onStartInterview}>
                            <Ionicons name="mic-outline" size={17} color="#FFF" style={{ marginRight: 8 }} />
                            <Text style={styles.startInterviewBtnText}>Start AI Interview</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* ── The tree ── */}
            {!loading && !error && (
                <View style={{ flex: 1 }}>
                    {isFogActive && (
                        <View style={styles.fogOverlay} pointerEvents="none">
                            <LinearGradient
                                colors={['rgba(18,18,18,0.95)', 'rgba(18,18,18,0.5)', 'transparent']}
                                style={StyleSheet.absoluteFill}
                            />
                        </View>
                    )}

                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                tintColor="#9C27B0"
                                colors={['#9C27B0']}
                            />
                        }
                    >
                        {/* Canopy at top, Roots at bottom */}
                        {[...tiers].reverse().map((tier, tierIdx) => (
                            <View key={tier.id} style={[styles.tierSection, tierIdx === 0 && { paddingTop: 50 }]}>
                                <Text style={styles.tierTitle}>{tier.title}</Text>
                                <Text style={styles.tierSubtitle}>{tier.subtitle}</Text>
                                <View style={styles.nodesList}>
                                    {tier.nodes.map((node, nodeIdx) => (
                                        <NodeItem
                                            key={node.id}
                                            node={node}
                                            isLast={nodeIdx === tier.nodes.length - 1}
                                            expandedNodeId={expandedNodeId}
                                            setExpandedNodeId={setExpandedNodeId}
                                            onNavigateToPractice={(nodeData) => {
                                                setViewerPracticeNode(nodeData);
                                            }}
                                            onStartLesson={(n) => setViewerNode(n)}
                                        />
                                    ))}
                                </View>
                            </View>
                        ))}
                        <View style={{ height: 120 }} />
                    </ScrollView>
                </View>
            )}
        </SafeAreaView>
    );
}

// ─────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 8 : 16,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#1E1E1E',
    },
    backButton: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: '#1E1E1E',
        alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontFamily: 'Syne_700Bold', color: '#FFF' },
    jcWalletBox: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#1E1E1E', borderRadius: 20,
        paddingHorizontal: 12, paddingVertical: 6,
    },
    jcWalletText: { color: '#FFD700', fontSize: 13, fontFamily: 'Inter_600SemiBold' },

    // Meta banner
    metaBanner: {
        marginHorizontal: 16, marginTop: 12,
        borderRadius: 14, borderWidth: 1,
        borderColor: '#9C27B033', padding: 12, overflow: 'hidden',
    },
    metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    metaField: { color: '#CE93D8', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
    metaArrow: { color: '#555', fontSize: 13, fontFamily: 'Inter_400Regular' },
    metaRole: { color: '#888', fontSize: 12, fontFamily: 'Inter_400Regular', flexShrink: 1 },
    regenBtn: { padding: 6, borderRadius: 20, backgroundColor: '#9C27B022' },
    metaSummary: { color: '#AAA', fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 6, lineHeight: 18 },

    // Centre states (loading / error / no-analysis)
    centreBox: {
        flex: 1, alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: 32, gap: 12,
    },
    loadingText: { color: '#CE93D8', fontSize: 15, fontFamily: 'Inter_600SemiBold', textAlign: 'center', marginTop: 12 },
    loadingSubText: { color: '#555', fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center' },
    errorText: { color: '#F44336', fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
    retryBtn: { backgroundColor: '#F44336', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 10, marginTop: 8 },
    retryBtnText: { color: '#FFF', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
    noAnalysisTitle: { color: '#FFF', fontSize: 22, fontFamily: 'Syne_700Bold', textAlign: 'center' },
    noAnalysisText: { color: '#888', fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22 },
    startInterviewBtn: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#9C27B0', borderRadius: 14,
        paddingHorizontal: 24, paddingVertical: 12, marginTop: 8,
    },
    startInterviewBtnText: { color: '#FFF', fontSize: 15, fontFamily: 'Inter_600SemiBold' },

    // Fog
    fogOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: 180, zIndex: 10 },

    // Scroll / tiers
    scrollContent: { paddingHorizontal: 16, paddingTop: 16 },
    tierSection: { marginBottom: 32 },
    tierTitle: { fontSize: 17, fontFamily: 'Syne_700Bold', color: '#FFF', marginBottom: 4 },
    tierSubtitle: { fontSize: 12, fontFamily: 'Inter_400Regular', color: '#555', marginBottom: 16 },
    nodesList: {},

    // Connector
    nodeWrap: {},
    connectorWrap: { alignItems: 'center', marginVertical: 2 },
    connectorLine: { width: 2, height: 16, backgroundColor: '#222' },

    // Node card
    nodeCard: {
        backgroundColor: '#1A1A1A', borderRadius: 16,
        borderWidth: 1.5, padding: 14, overflow: 'hidden',
    },
    bossCard: {
        borderWidth: 2,
        shadowColor: '#FF5722', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
    },
    completedCard: { backgroundColor: '#0D1F13' },
    lockedCard: { opacity: 0.5 },

    nodeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    nodeIconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    nodeTitleWrap: { flex: 1 },
    nodeTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#FFF', marginBottom: 4 },
    nodeTitleLocked: { color: '#444' },
    badgeRow: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
    typeBadge: { borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 },
    typeBadgeText: { fontSize: 9, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
    diffBadge: { backgroundColor: '#242424', borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 },
    diffBadgeText: { fontSize: 9, fontFamily: 'Inter_400Regular', color: '#777' },
    jcBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#1A1600', borderRadius: 8,
        paddingHorizontal: 7, paddingVertical: 3, gap: 3,
    },
    jcBadgeText: { color: '#FFD700', fontSize: 11, fontFamily: 'Inter_600SemiBold' },

    // Expanded
    expandedPanel: {
        marginTop: 12, borderRadius: 12,
        backgroundColor: '#111', padding: 12, gap: 10,
    },
    statsRow: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
    statPillJC: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#1A1600', borderRadius: 8,
        paddingHorizontal: 8, paddingVertical: 4,
    },
    statTextJC: { color: '#FFD700', fontSize: 12, fontFamily: 'Inter_600SemiBold' },
    statPill: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#1E1E1E', borderRadius: 8,
        paddingHorizontal: 8, paddingVertical: 4,
    },
    statText: { color: '#AAA', fontSize: 12, fontFamily: 'Inter_400Regular' },
    loreText: { color: '#AAA', fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },
    employerTag: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#FF572215', borderRadius: 8,
        paddingHorizontal: 10, paddingVertical: 6,
    },
    employerText: { color: '#FF8A65', fontSize: 12, fontFamily: 'Inter_600SemiBold' },
    resourcesWrap: { backgroundColor: '#161616', borderRadius: 8, padding: 10, gap: 4 },
    resourcesLabel: { color: '#666', fontSize: 12, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
    resourceItem: { color: '#2196F3', fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
    startBtn: { borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 4 },
    startBtnText: { color: '#FFF', fontSize: 14, fontFamily: 'Inter_700Bold' },
});