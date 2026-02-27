// =====================================================================
// Jump Platform — VisualDevelopmentPlan (LogicQuest Tree)
// =====================================================================
// Fetches the student's AI-generated roadmap from the generate-roadmap
// Supabase Edge Function (backed by Groq LLM).
// Falls back to a static demo tree if the student hasn't completed an
// AI Interview yet.
// =====================================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, ScrollView,
    TouchableOpacity, Animated, Platform, ActivityIndicator,
    RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../services/supabaseClient';

// ── Fallback static tree shown before analysis is complete ──────────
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

// ── Type badge colours ────────────────────────────────────────────────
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

// ── Connector line between nodes ─────────────────────────────────────
const Connector = ({ isLast }) => {
    if (isLast) return null;
    return (
        <View style={styles.connectorWrap}>
            <View style={styles.connectorLine} />
            <Ionicons name="chevron-down" size={14} color="#444" style={styles.connectorArrow} />
        </View>
    );
};

// ── Single node card ─────────────────────────────────────────────────
const NodeItem = ({ node, isLast, expandedNodeId, setExpandedNodeId, onNavigateToPractice }) => {
    const isExpanded = expandedNodeId === node.id;
    const isLocked = node.status === 'locked';
    const isCompleted = node.status === 'completed';
    const isBoss = node.type === 'boss';

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const heightAnim = useRef(new Animated.Value(0)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(heightAnim, {
                toValue: isExpanded ? 1 : 0,
                duration: 260,
                useNativeDriver: false,
            }),
            Animated.timing(opacityAnim, {
                toValue: isExpanded ? 1 : 0,
                duration: 220,
                useNativeDriver: true,
            }),
        ]).start();
    }, [isExpanded]);

    const handlePress = () => {
        if (isLocked) return;
        Animated.sequence([
            Animated.timing(scaleAnim, { toValue: 0.96, duration: 80, useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
        ]).start();
        setExpandedNodeId(isExpanded ? null : node.id);
    };

    const typeColor = TYPE_COLORS[node.type] || '#9C27B0';
    const typeIcon = TYPE_ICONS[node.type] || 'code-slash-outline';

    const borderColor = isBoss
        ? '#FF5722'
        : isCompleted
            ? '#00C853'
            : isLocked
                ? '#2A2A2A'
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
                    {/* Glow background for boss nodes */}
                    {isBoss && (
                        <LinearGradient
                            colors={['rgba(255,87,34,0.12)', 'transparent']}
                            style={StyleSheet.absoluteFill}
                            borderRadius={16}
                        />
                    )}

                    <View style={styles.nodeRow}>
                        {/* Status / type icon */}
                        <View style={[
                            styles.nodeIconBox,
                            { backgroundColor: isLocked ? '#1E1E1E' : `${typeColor}22` }
                        ]}>
                            <Ionicons
                                name={isLocked ? 'lock-closed' : isCompleted ? 'checkmark-circle' : typeIcon}
                                size={20}
                                color={isLocked ? '#444' : isCompleted ? '#00C853' : typeColor}
                            />
                        </View>

                        {/* Title + type badge */}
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

                        {/* JC reward */}
                        <View style={styles.jcBadge}>
                            <Ionicons name="diamond-outline" size={12} color="#FFD700" />
                            <Text style={styles.jcBadgeText}>+{node.jcReward}</Text>
                        </View>

                        {/* Expand arrow */}
                        {!isLocked && (
                            <Ionicons
                                name={isExpanded ? 'chevron-up' : 'chevron-down'}
                                size={16}
                                color="#666"
                                style={{ marginLeft: 6 }}
                            />
                        )}
                    </View>

                    {/* Expanded panel */}
                    <Animated.View style={{ opacity: opacityAnim, overflow: 'hidden' }}>
                        {isExpanded && (
                            <View style={styles.expandedPanel}>
                                <LinearGradient
                                    colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.01)']}
                                    style={StyleSheet.absoluteFill}
                                    borderRadius={12}
                                />

                                {/* Stats row */}
                                <View style={styles.statsRow}>
                                    <View style={styles.statPillJC}>
                                        <Ionicons name="diamond-outline" size={13} color="#FFD700" style={{ marginRight: 3 }} />
                                        <Text style={styles.statTextJC}>+{node.jcReward} JC</Text>
                                    </View>
                                    {node.time && (
                                        <View style={styles.statPill}>
                                            <Ionicons name="time-outline" size={13} color="#AAA" style={{ marginRight: 3 }} />
                                            <Text style={styles.statText}>{node.time}</Text>
                                        </View>
                                    )}
                                    {node.difficulty && (
                                        <View style={styles.statPill}>
                                            <Ionicons name="bar-chart-outline" size={13} color="#AAA" style={{ marginRight: 3 }} />
                                            <Text style={styles.statText}>{node.difficulty}</Text>
                                        </View>
                                    )}
                                </View>

                                {/* Why this matters */}
                                <Text style={styles.loreText}>{node.gap}</Text>

                                {/* Boss employer tag */}
                                {isBoss && node.employer && (
                                    <View style={styles.employerTag}>
                                        <Ionicons name="business-outline" size={14} color="#FF5722" style={{ marginRight: 6 }} />
                                        <Text style={styles.employerText}>Sponsored by {node.employer}</Text>
                                    </View>
                                )}

                                {/* Resources */}
                                {node.resources?.length > 0 && (
                                    <View style={styles.resourcesWrap}>
                                        <Text style={styles.resourcesLabel}>📚 Resources:</Text>
                                        {node.resources.map((r, i) => (
                                            <Text key={i} style={styles.resourceItem}>• {r}</Text>
                                        ))}
                                    </View>
                                )}

                                {/* CTA */}
                                <TouchableOpacity
                                    style={[styles.startBtn, { backgroundColor: typeColor }]}
                                    onPress={onNavigateToPractice}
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

// ── Main screen ───────────────────────────────────────────────────────
export default function VisualDevelopmentPlan({ onBack, onNavigateToPractice, onStartInterview }) {
    const [tiers, setTiers] = useState(FALLBACK_TIERS);
    const [expandedNodeId, setExpandedNodeId] = useState(null);
    const [isFogActive, setIsFogActive] = useState(true);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);
    const [roadmapMeta, setRoadmapMeta] = useState(null); // { field, targetRole, summary }
    const [hasAnalysis, setHasAnalysis] = useState(false);

    const loadingOpacity = useRef(new Animated.Value(0)).current;

    // Pulse animation for loading skeleton
    useEffect(() => {
        if (loading) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(loadingOpacity, { toValue: 1, duration: 700, useNativeDriver: true }),
                    Animated.timing(loadingOpacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
                ])
            ).start();
        } else {
            loadingOpacity.setValue(1);
        }
    }, [loading]);

    const fetchRoadmap = useCallback(async (force = false) => {
        try {
            setError(null);

            // 1. Check if student has an analysis record
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setLoading(false);
                setRefreshing(false);
                return;
            }

            const { data: analysis } = await supabase
                .from('student_analysis')
                .select('strengths, weaknesses, future_projections, market_relevance_score')
                .eq('student_id', user.id)
                .maybeSingle();

            if (!analysis || (!analysis.strengths?.length && !analysis.weaknesses?.length)) {
                // No analysis yet — show fallback
                setHasAnalysis(false);
                setTiers(FALLBACK_TIERS);
                setLoading(false);
                setRefreshing(false);
                return;
            }

            setHasAnalysis(true);

            // 2. Check if a cached roadmap exists in future_projections
            const cachedRoadmap = analysis.future_projections?.roadmap;
            const lastGenerated = analysis.future_projections?.roadmap_generated_at;
            const isStale = !lastGenerated ||
                (Date.now() - new Date(lastGenerated).getTime()) > 7 * 24 * 60 * 60 * 1000;

            if (cachedRoadmap && !isStale && !force) {
                // Use cached
                applyRoadmap(cachedRoadmap);
                setLoading(false);
                setRefreshing(false);
                return;
            }

            // 3. Call the generate-roadmap Edge Function
            const { data: result, error: funcError } = await supabase.functions.invoke(
                'generate-roadmap',
                { body: { force: force === true } }
            );

            if (funcError) {
                // Try to extract structured error from the response
                const errMsg = funcError.message || '';
                // Supabase SDK wraps non-2xx responses in funcError; the JSON body
                // is available in funcError.context for non-FunctionsHttpError cases.
                // Check common patterns:
                if (errMsg.includes('no_analysis') || errMsg.includes('404')) {
                    setHasAnalysis(false);
                    setTiers(FALLBACK_TIERS);
                    return;
                }
                throw new Error(`Edge function error: ${errMsg}`);
            }

            if (!result) {
                throw new Error('Empty response from generate-roadmap');
            }

            if (result.error === 'no_analysis') {
                setHasAnalysis(false);
                setTiers(FALLBACK_TIERS);
            } else if (result.roadmap?.tiers?.length > 0) {
                applyRoadmap(result.roadmap);
            } else {
                throw new Error('Roadmap data missing or empty in response');
            }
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
        // Unlock fog only if there's real content
        setIsFogActive(false);
    };

    useEffect(() => {
        fetchRoadmap();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchRoadmap(true); // force regenerate
    };

    // ── Render ─────────────────────────────────────────────────────────
    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>LogicQuest Tree</Text>
                <TouchableOpacity style={styles.jcWalletBox}>
                    <Ionicons name="diamond" size={15} color="#FFD700" style={{ marginRight: 5 }} />
                    <Text style={styles.jcWalletText}>0 JC</Text>
                </TouchableOpacity>
            </View>

            {/* Personalisation banner */}
            {roadmapMeta && (
                <View style={styles.metaBanner}>
                    <LinearGradient
                        colors={['rgba(156,39,176,0.2)', 'rgba(33,150,243,0.1)']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.metaRow}>
                        <View style={styles.metaInfo}>
                            <Text style={styles.metaField}>{roadmapMeta.field}</Text>
                            <Text style={styles.metaRole}>→ {roadmapMeta.targetRole}</Text>
                        </View>
                        <TouchableOpacity style={styles.regenBtn} onPress={onRefresh} disabled={refreshing}>
                            <Ionicons name="refresh" size={15} color="#9C27B0" />
                        </TouchableOpacity>
                    </View>
                    {roadmapMeta.summary && (
                        <Text style={styles.metaSummary}>{roadmapMeta.summary}</Text>
                    )}
                </View>
            )}

            {/* Loading state */}
            {loading && (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#9C27B0" />
                    <Animated.Text style={[styles.loadingText, { opacity: loadingOpacity }]}>
                        ✨ Building your personalised roadmap with AI...
                    </Animated.Text>
                    <Text style={styles.loadingSubText}>
                        Analysing your strengths, skill gaps and career goals
                    </Text>
                </View>
            )}

            {/* Error state */}
            {!loading && error && (
                <View style={styles.errorContainer}>
                    <Ionicons name="cloud-offline-outline" size={48} color="#F44336" />
                    <Text style={styles.errorText}>{error}</Text>
                    <TouchableOpacity style={styles.retryBtn} onPress={() => { setLoading(true); fetchRoadmap(); }}>
                        <Text style={styles.retryBtnText}>Try Again</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* No analysis CTA */}
            {!loading && !error && !hasAnalysis && (
                <View style={styles.noAnalysisContainer}>
                    <Ionicons name="analytics-outline" size={56} color="#9C27B0" style={{ marginBottom: 16 }} />
                    <Text style={styles.noAnalysisTitle}>Your tree awaits 🌱</Text>
                    <Text style={styles.noAnalysisText}>
                        Complete an AI Interview or upload your CV to let Jump build a personalised learning roadmap based on your interests and strengths.
                    </Text>
                    {onStartInterview && (
                        <TouchableOpacity style={styles.startInterviewBtn} onPress={onStartInterview}>
                            <Ionicons name="mic-outline" size={18} color="#FFF" style={{ marginRight: 8 }} />
                            <Text style={styles.startInterviewBtnText}>Start AI Interview</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* The tree */}
            {!loading && !error && (
                <View style={{ flex: 1 }}>
                    {/* Fog of War overlay */}
                    {isFogActive && (
                        <View style={styles.fogOverlay} pointerEvents="none">
                            <LinearGradient
                                colors={['rgba(18,18,18,0.95)', 'rgba(18,18,18,0.6)', 'rgba(18,18,18,0)']}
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
                        {/* Render tiers reversed: Canopy at top, Roots at bottom */}
                        {[...tiers].reverse().map((tier, tierIndex) => (
                            <View key={tier.id} style={[styles.tierSection, tierIndex === 0 && { paddingTop: 50 }]}>
                                <Text style={styles.tierTitle}>{tier.title}</Text>
                                <Text style={styles.tierSubtitle}>{tier.subtitle}</Text>

                                <View style={styles.nodesList}>
                                    {tier.nodes.map((node, nodeIndex) => (
                                        <NodeItem
                                            key={node.id}
                                            node={node}
                                            isLast={nodeIndex === tier.nodes.length - 1}
                                            expandedNodeId={expandedNodeId}
                                            setExpandedNodeId={setExpandedNodeId}
                                            onNavigateToPractice={onNavigateToPractice}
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

// ── Styles ────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },

    // ── Header ─────────────────────────────────────────────────────────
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
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#1E1E1E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontFamily: 'Syne_700Bold',
        color: '#FFFFFF',
    },
    jcWalletBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1E1E',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    jcWalletText: {
        color: '#FFD700',
        fontSize: 13,
        fontFamily: 'Inter_600SemiBold',
    },

    // ── Meta banner ────────────────────────────────────────────────────
    metaBanner: {
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#9C27B033',
        padding: 14,
        overflow: 'hidden',
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    metaInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaField: {
        color: '#CE93D8',
        fontSize: 13,
        fontFamily: 'Inter_600SemiBold',
    },
    metaRole: {
        color: '#888',
        fontSize: 12,
        fontFamily: 'Inter_400Regular',
    },
    regenBtn: {
        padding: 6,
        borderRadius: 20,
        backgroundColor: '#9C27B022',
    },
    metaSummary: {
        color: '#AAA',
        fontSize: 12,
        fontFamily: 'Inter_400Regular',
        marginTop: 6,
        lineHeight: 18,
    },

    // ── Loading ────────────────────────────────────────────────────────
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        gap: 12,
    },
    loadingText: {
        color: '#CE93D8',
        fontSize: 15,
        fontFamily: 'Inter_600SemiBold',
        textAlign: 'center',
        marginTop: 12,
    },
    loadingSubText: {
        color: '#666',
        fontSize: 13,
        fontFamily: 'Inter_400Regular',
        textAlign: 'center',
    },

    // ── Error ──────────────────────────────────────────────────────────
    errorContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        gap: 12,
    },
    errorText: {
        color: '#F44336',
        fontSize: 14,
        fontFamily: 'Inter_400Regular',
        textAlign: 'center',
    },
    retryBtn: {
        backgroundColor: '#F44336',
        borderRadius: 12,
        paddingHorizontal: 24,
        paddingVertical: 10,
        marginTop: 8,
    },
    retryBtnText: {
        color: '#FFF',
        fontSize: 14,
        fontFamily: 'Inter_600SemiBold',
    },

    // ── No analysis CTA ────────────────────────────────────────────────
    noAnalysisContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 36,
        gap: 12,
    },
    noAnalysisTitle: {
        color: '#FFFFFF',
        fontSize: 22,
        fontFamily: 'Syne_700Bold',
        textAlign: 'center',
    },
    noAnalysisText: {
        color: '#888',
        fontSize: 14,
        fontFamily: 'Inter_400Regular',
        textAlign: 'center',
        lineHeight: 22,
    },
    startInterviewBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#9C27B0',
        borderRadius: 14,
        paddingHorizontal: 24,
        paddingVertical: 12,
        marginTop: 8,
    },
    startInterviewBtnText: {
        color: '#FFF',
        fontSize: 15,
        fontFamily: 'Inter_600SemiBold',
    },

    // ── Fog overlay ────────────────────────────────────────────────────
    fogOverlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0,
        height: 180,
        zIndex: 10,
    },

    // ── Scroll + tiers ─────────────────────────────────────────────────
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 16,
    },
    tierSection: {
        marginBottom: 32,
    },
    tierTitle: {
        fontSize: 17,
        fontFamily: 'Syne_700Bold',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    tierSubtitle: {
        fontSize: 12,
        fontFamily: 'Inter_400Regular',
        color: '#666',
        marginBottom: 16,
    },
    nodesList: {
        gap: 0,
    },

    // ── Connector ──────────────────────────────────────────────────────
    nodeWrap: {},
    connectorWrap: {
        alignItems: 'center',
        marginVertical: 2,
    },
    connectorLine: {
        width: 2,
        height: 16,
        backgroundColor: '#2A2A2A',
    },
    connectorArrow: {
        marginTop: -6,
    },

    // ── Node card ──────────────────────────────────────────────────────
    nodeCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        borderWidth: 1.5,
        padding: 14,
        overflow: 'hidden',
    },
    bossCard: {
        borderWidth: 2,
        shadowColor: '#FF5722',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 6,
    },
    completedCard: {
        backgroundColor: '#0D1F13',
    },
    lockedCard: {
        opacity: 0.55,
    },
    nodeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    nodeIconBox: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    nodeTitleWrap: {
        flex: 1,
    },
    nodeTitle: {
        fontSize: 14,
        fontFamily: 'Inter_600SemiBold',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    nodeTitleLocked: {
        color: '#555',
    },
    badgeRow: {
        flexDirection: 'row',
        gap: 6,
        flexWrap: 'wrap',
    },
    typeBadge: {
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    typeBadgeText: {
        fontSize: 9,
        fontFamily: 'Inter_700Bold',
        letterSpacing: 0.5,
    },
    diffBadge: {
        backgroundColor: '#2A2A2A',
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    diffBadgeText: {
        fontSize: 9,
        fontFamily: 'Inter_400Regular',
        color: '#888',
    },
    jcBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1800',
        borderRadius: 8,
        paddingHorizontal: 7,
        paddingVertical: 3,
        gap: 3,
    },
    jcBadgeText: {
        color: '#FFD700',
        fontSize: 11,
        fontFamily: 'Inter_600SemiBold',
    },

    // ── Expanded panel ─────────────────────────────────────────────────
    expandedPanel: {
        marginTop: 12,
        borderRadius: 12,
        backgroundColor: '#111',
        padding: 12,
        gap: 10,
        overflow: 'hidden',
    },
    statsRow: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
    },
    statPillJC: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1800',
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    statTextJC: {
        color: '#FFD700',
        fontSize: 12,
        fontFamily: 'Inter_600SemiBold',
    },
    statPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1E1E',
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    statText: {
        color: '#AAA',
        fontSize: 12,
        fontFamily: 'Inter_400Regular',
    },
    loreText: {
        color: '#AAAAAA',
        fontSize: 13,
        fontFamily: 'Inter_400Regular',
        lineHeight: 20,
    },
    employerTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FF572215',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    employerText: {
        color: '#FF8A65',
        fontSize: 12,
        fontFamily: 'Inter_600SemiBold',
    },
    resourcesWrap: {
        backgroundColor: '#161616',
        borderRadius: 8,
        padding: 10,
        gap: 4,
    },
    resourcesLabel: {
        color: '#888',
        fontSize: 12,
        fontFamily: 'Inter_600SemiBold',
        marginBottom: 4,
    },
    resourceItem: {
        color: '#2196F3',
        fontSize: 12,
        fontFamily: 'Inter_400Regular',
        lineHeight: 18,
    },
    startBtn: {
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: 'center',
        marginTop: 4,
    },
    startBtnText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: 'Inter_700Bold',
    },
});