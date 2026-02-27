import React from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
    ScrollView, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { GROQ_API_KEY } from '../services/config';
import Markdown from 'react-native-markdown-display';

export default function LessonView({ nodeData, onBack, onComplete, isCompleting }) {
    if (!nodeData) return null;

    const { title, gap, resources, jcReward, time, difficulty, type } = nodeData;

    // Determine colors based on type (matching VisualDevelopmentPlan)
    const TYPE_COLORS = {
        lesson: '#2196F3',
        practice: '#4CAF50',
        boss: '#FF5722',
        p2p: '#9C27B0',
    };
    const typeColor = TYPE_COLORS[type] || '#2196F3';

    // ── Dynamic Content Generation State ──
    const [isGenerating, setIsGenerating] = React.useState(true);
    const [lessonContent, setLessonContent] = React.useState('');
    const [genError, setGenError] = React.useState(null);

    React.useEffect(() => {
        generateContent();
    }, [nodeData.id]);

    const generateContent = async () => {
        setIsGenerating(true);
        setGenError(null);

        try {
            const systemPrompt = `You are a helpful programming and career tutor for Jump, an ed-tech platform in Kazakhstan.
You are generating a detailed lesson or challenge for a student.
The node type is: ${type}.
Format your response entirely in engaging Markdown. Use headers, bullet points, and code blocks where appropriate.
Keep the tone encouraging, structured, and highly practical.
If it's a "lesson", explain the core concepts of the topic clearly and provide examples.
If it's a "practice" or "boss", give a clear challenge description, constraints, and hints to solve it.`;

            const userPrompt = `Topic/Title: ${title}
Identified Gap / Context: ${gap}
Difficulty: ${difficulty || 'Medium'}

Please generate the comprehensive content for this module now.`;

            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${GROQ_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'llama-3.3-70b-versatile',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt },
                    ],
                    temperature: 0.6,
                    max_tokens: 3000,
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Groq API Error: ${response.status} - ${errText.slice(0, 100)}`);
            }

            const data = await response.json();
            const content = data.choices?.[0]?.message?.content;

            if (!content) {
                throw new Error('Groq returned an empty response.');
            }

            setLessonContent(content.trim());
        } catch (err) {
            console.error('[LessonView] generation error:', err);
            setGenError('Failed to generate lesson content. Please try again.');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={26} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>
                    {type === 'practice' ? 'Practice' : type === 'boss' ? 'Challenge' : 'Lesson'}
                </Text>
                <View style={{ width: 38 }} /> {/* Placeholder for balance */}
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Node Title & Meta */}
                <View style={styles.heroSection}>
                    <LinearGradient
                        colors={[`${typeColor}15`, 'transparent']}
                        style={StyleSheet.absoluteFill}
                        borderRadius={16}
                    />
                    <Text style={[styles.heroTitle, { color: typeColor }]}>{title}</Text>

                    <View style={styles.statsRow}>
                        {jcReward && (
                            <View style={styles.statPillJC}>
                                <Ionicons name="diamond-outline" size={12} color="#FFD700" style={{ marginRight: 4 }} />
                                <Text style={styles.statTextJC}>+{jcReward} JC</Text>
                            </View>
                        )}
                        {time && (
                            <View style={styles.statPill}>
                                <Ionicons name="time-outline" size={12} color="#AAA" style={{ marginRight: 4 }} />
                                <Text style={styles.statText}>{time}</Text>
                            </View>
                        )}
                        {difficulty && (
                            <View style={styles.statPill}>
                                <Ionicons name="bar-chart-outline" size={12} color="#AAA" style={{ marginRight: 4 }} />
                                <Text style={styles.statText}>{difficulty}</Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* Main Content (AI Generated) */}
                <View style={styles.contentSection}>
                    <Text style={styles.sectionTitle}>Overview</Text>
                    {isGenerating ? (
                        <View style={styles.loadingBox}>
                            <ActivityIndicator size="small" color={typeColor} />
                            <Text style={styles.loadingText}>Structuring module material...</Text>
                        </View>
                    ) : genError ? (
                        <View style={styles.errorBox}>
                            <Text style={styles.errorText}>{genError}</Text>
                            <TouchableOpacity style={styles.retryBtn} onPress={generateContent}>
                                <Text style={styles.retryBtnText}>Retry Generation</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <Markdown
                            style={{
                                body: styles.markdownBody,
                                heading1: styles.markdownH1,
                                heading2: styles.markdownH2,
                                heading3: styles.markdownH3,
                                paragraph: styles.markdownP,
                                code_block: styles.markdownCodeBlock,
                                code_inline: styles.markdownCodeInline,
                                list_item: styles.markdownListItem,
                                bullet_list: styles.markdownList,
                                ordered_list: styles.markdownList,
                            }}
                        >
                            {lessonContent}
                        </Markdown>
                    )}
                </View>

                {/* Resources */}
                {resources && resources.length > 0 && (
                    <View style={styles.resourcesSection}>
                        <Text style={styles.sectionTitle}>Reading Material & Links</Text>
                        {resources.map((res, idx) => (
                            <View key={idx} style={styles.resourceCard}>
                                <Ionicons name="link-outline" size={20} color={typeColor} style={{ marginRight: 12 }} />
                                <Text style={styles.resourceText}>{res}</Text>
                            </View>
                        ))}
                    </View>
                )}

                <View style={{ height: 100 }} /> {/* Bottom padding */}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.completeBtn, { backgroundColor: typeColor }]}
                    onPress={() => onComplete(nodeData.id)}
                    disabled={isCompleting}
                >
                    {isCompleting ? (
                        <ActivityIndicator color="#FFF" />
                    ) : (
                        <>
                            <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" style={{ marginRight: 8 }} />
                            <Text style={styles.completeBtnText}>Complete & Earn {jcReward} JC</Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },

    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12,
        borderBottomWidth: 1, borderBottomColor: '#1E1E1E',
    },
    backButton: {
        width: 38, height: 38, borderRadius: 19, backgroundColor: '#1E1E1E',
        alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontFamily: 'Syne_700Bold', color: '#FFF', flex: 1, textAlign: 'center' },

    scrollContent: { padding: 16 },

    heroSection: {
        padding: 20, borderWidth: 1, borderColor: '#1E1E1E', borderRadius: 16,
        marginBottom: 24, overflow: 'hidden'
    },
    heroTitle: { fontSize: 24, fontFamily: 'Syne_700Bold', marginBottom: 16 },
    statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    statPillJC: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1600',
        borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    },
    statTextJC: { color: '#FFD700', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
    statPill: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E1E',
        borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    },
    statText: { color: '#AAA', fontSize: 13, fontFamily: 'Inter_400Regular' },

    contentSection: { marginBottom: 24 },
    sectionTitle: { fontSize: 18, fontFamily: 'Syne_700Bold', color: '#FFF', marginBottom: 16 },
    bodyText: { fontSize: 15, fontFamily: 'Inter_400Regular', color: '#CCC', lineHeight: 24 },

    loadingBox: { padding: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A1A1A', borderRadius: 12 },
    loadingText: { color: '#888', marginTop: 12, fontFamily: 'Inter_400Regular' },
    errorBox: { padding: 20, alignItems: 'center', backgroundColor: '#331111', borderRadius: 12 },
    errorText: { color: '#FF8A80', textAlign: 'center', marginBottom: 12, fontFamily: 'Inter_400Regular' },
    retryBtn: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#FF5252', borderRadius: 8 },
    retryBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 13 },

    // Markdown styles
    markdownBody: { color: '#DDD', fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 24 },
    markdownH1: { color: '#FFF', fontSize: 22, fontFamily: 'Syne_700Bold', marginTop: 16, marginBottom: 8 },
    markdownH2: { color: '#FFF', fontSize: 18, fontFamily: 'Syne_700Bold', marginTop: 16, marginBottom: 8 },
    markdownH3: { color: '#FFF', fontSize: 16, fontFamily: 'Syne_700Bold', marginTop: 12, marginBottom: 6 },
    markdownP: { color: '#CCC', fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 24, marginBottom: 12 },
    markdownCodeBlock: { backgroundColor: '#1E1E1E', padding: 12, borderRadius: 8, color: '#4CAF50', fontFamily: 'monospace', marginBottom: 12 },
    markdownCodeInline: { backgroundColor: '#1E1E1E', color: '#4CAF50', fontFamily: 'monospace', paddingHorizontal: 4, borderRadius: 4 },
    markdownListItem: { color: '#CCC', fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 24, marginBottom: 4 },
    markdownList: { marginBottom: 12 },

    resourcesSection: { marginBottom: 24 },
    resourceCard: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1A1A',
        padding: 16, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#222'
    },
    resourceText: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', color: '#FFF' },

    footer: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: '#121212', padding: 16, borderTopWidth: 1, borderTopColor: '#1E1E1E',
    },
    completeBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 12,
    },
    completeBtnText: { color: '#FFF', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
