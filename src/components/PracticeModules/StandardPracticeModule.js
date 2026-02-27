import React, { useState } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView,
    TextInput, KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';
import { GROQ_API_KEY } from '../../services/config';
import { supabase } from '../../services/supabaseClient';

export default function StandardPracticeModule({ data, nodeData, taskData, onBack, onComplete, isCompleting }) {
    const { title, jcReward, type } = nodeData;
    const typeColor = type === 'boss' ? '#FF5722' : '#9C27B0'; // purple for coding

    const [activeTab, setActiveTab] = useState('tz'); // 'tz' or 'workspace'
    const [workspaceText, setWorkspaceText] = useState('');

    const [checklistStatus, setChecklistStatus] = useState(
        (data.checklist || []).map(() => false)
    );
    const [isValidating, setIsValidating] = useState(false);

    const [hintText, setHintText] = useState(null);
    const [isHintLoading, setIsHintLoading] = useState(false);

    // Determines if all items are ticked
    const isChecksComplete = checklistStatus.length > 0 && checklistStatus.every(s => s === true);
    const [isFinished, setIsFinished] = useState(false);

    const handleValidate = async () => {
        if (!workspaceText.trim()) return;
        setIsValidating(true);

        try {
            const systemPrompt = `You are an automated grader for a practice module.
The user is working on: ${title}.
Their current workspace text/code is provided below.
Evaluate their work against the following checklist requirements strictly.

Checklist:
${data.checklist.map((req, i) => `${i}: ${req}`).join('\n')}

Return EXACTLY a JSON array of booleans indicating whether each requirement is met. Array length must be ${data.checklist.length}.
Format: [true, false, true, ...]`;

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
                        { role: 'user', content: workspaceText },
                    ],
                    temperature: 0.1,
                }),
            });

            const resData = await response.json();
            const content = resData.choices?.[0]?.message?.content;

            // Attempt to parse array from content
            const match = content.match(/\[(.*?)\]/);
            if (match) {
                const arr = JSON.parse(`[${match[1]}]`);
                if (Array.isArray(arr) && arr.length === data.checklist.length) {
                    setChecklistStatus(arr);
                }
            }
        } catch (err) {
            console.error('[StandardPractice] validation error:', err);
        } finally {
            setIsValidating(false);
        }
    };

    const handleGetHint = async () => {
        setIsHintLoading(true);
        try {
            const systemPrompt = `You are an AI Tutor helping a student who is stuck on a practice module.
Topic: ${title}
Assignment: ${data.assignment_tz.slice(0, 500)}
Current Student Work: ${workspaceText.slice(0, 500)}

Provide a short, encouraging hint (1-2 sentences) to unblock them, but DO NOT give the direct answer.`;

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
                    ],
                    temperature: 0.7,
                }),
            });

            const resData = await response.json();
            setHintText(resData.choices?.[0]?.message?.content || "Keep going! Review the assignment details closely.");
        } catch (err) {
            console.error('[StandardPractice] hint error:', err);
            // Fallback to initial hints if available
            setHintText(data.initial_hints?.[0] || "Consider breaking the problem down into smaller steps.");
        } finally {
            setIsHintLoading(false);
        }
    };

    if (isFinished) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={[styles.header, { borderBottomWidth: 0 }]}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Ionicons name="close" size={26} color="#FFF" />
                    </TouchableOpacity>
                </View>

                <View style={styles.centerBox}>
                    <Ionicons name="rocket-outline" size={64} color="#FFD700" style={{ marginBottom: 16 }} />
                    <Text style={styles.resultTitle}>Task Mastered!</Text>
                    <Text style={styles.resultSub}>You successfully validated all checklist requirements for {title}.</Text>

                    <View style={{ height: 40 }} />

                    <TouchableOpacity
                        style={[styles.primaryBtn, { backgroundColor: typeColor, width: '100%' }]}
                        onPress={async () => {
                            if (taskData) {
                                try {
                                    const { data: { user } } = await supabase.auth.getUser();
                                    await supabase.from('task_submissions').update({
                                        submission_text: workspaceText,
                                        status: 'submitted',
                                        submitted_at: new Date().toISOString()
                                    }).eq('task_id', taskData.id).eq('student_id', user.id);
                                } catch (err) {
                                    console.error('[StandardPractice] Submission error:', err);
                                }
                            }
                            onComplete(nodeData.id);
                        }}
                        disabled={isCompleting}
                    >
                        {isCompleting ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <>
                                <Ionicons name={taskData ? "send-outline" : "diamond-outline"} size={20} color={taskData ? "#FFF" : "#FFD700"} style={{ marginRight: 8 }} />
                                <Text style={styles.primaryBtnText}>
                                    {taskData ? 'Confirm Submission' : `Claim ${jcReward} JC & Return`}
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <SafeAreaView style={{ flex: 1 }}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={26} color="#FFF" />
                    </TouchableOpacity>
                    <View style={styles.tabToggleRow}>
                        <TouchableOpacity
                            style={[styles.tabBtn, activeTab === 'tz' && { backgroundColor: typeColor }]}
                            onPress={() => setActiveTab('tz')}
                        >
                            <Ionicons name="reader-outline" size={16} color={activeTab === 'tz' ? '#FFF' : '#888'} style={{ marginRight: 6 }} />
                            <Text style={[styles.tabBtnText, activeTab === 'tz' && { color: '#FFF' }]}>Assignment</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.tabBtn, activeTab === 'workspace' && { backgroundColor: typeColor }]}
                            onPress={() => setActiveTab('workspace')}
                        >
                            <Ionicons name="terminal-outline" size={16} color={activeTab === 'workspace' ? '#FFF' : '#888'} style={{ marginRight: 6 }} />
                            <Text style={[styles.tabBtnText, activeTab === 'workspace' && { color: '#FFF' }]}>Workspace</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Main Content Area */}
                {activeTab === 'tz' ? (
                    <ScrollView contentContainerStyle={styles.tzScroll}>
                        <Markdown
                            style={{
                                body: styles.mdBody,
                                heading1: styles.mdH1,
                                heading2: styles.mdH2,
                                heading3: styles.mdH3,
                                code_block: styles.mdCode,
                                paragraph: styles.mdP,
                                list_item: styles.mdListItem
                            }}
                        >
                            {data.assignment_tz || "No assignment details provided."}
                        </Markdown>
                        <View style={{ height: 120 }} />
                    </ScrollView>
                ) : (
                    <View style={styles.workspaceArea}>
                        <TextInput
                            style={styles.textEditor}
                            multiline
                            placeholder="Draft your solution, code, or documentation here..."
                            placeholderTextColor="#666"
                            value={workspaceText}
                            onChangeText={setWorkspaceText}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>
                )}

                {/* AI Hint Floating Overlay */}
                {activeTab === 'workspace' && hintText && !isHintLoading && (
                    <View style={styles.hintOverlay}>
                        <View style={styles.hintHeader}>
                            <Ionicons name="bulb" size={16} color="#FFC107" style={{ marginRight: 6 }} />
                            <Text style={styles.hintHeaderText}>AI Tutor Hint</Text>
                            <TouchableOpacity onPress={() => setHintText(null)} style={{ marginLeft: 'auto' }}>
                                <Ionicons name="close" size={18} color="#888" />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.hintTextBody}>{hintText}</Text>
                    </View>
                )}

                {/* Slide-up Validation Checklist & Controls */}
                <View style={styles.bottomSheet}>
                    <View style={styles.checklistRow}>
                        <Text style={styles.checklistTitle}>Validation Checklist</Text>
                    </View>

                    {data.checklist && data.checklist.map((req, idx) => {
                        const isDone = checklistStatus[idx];
                        return (
                            <View key={idx} style={styles.checklistItem}>
                                <Ionicons
                                    name={isDone ? "checkmark-circle" : "ellipse-outline"}
                                    size={20}
                                    color={isDone ? "#4CAF50" : "#555"}
                                />
                                <Text style={[styles.checklistReq, isDone && styles.checklistReqDone]}>{req}</Text>
                            </View>
                        );
                    })}

                    <View style={styles.actionsRow}>
                        {activeTab === 'workspace' && (
                            <TouchableOpacity
                                style={styles.iconBtn}
                                onPress={handleGetHint}
                                disabled={isHintLoading}
                            >
                                {isHintLoading ? <ActivityIndicator size="small" color="#FFF" /> : <Ionicons name="bulb-outline" size={20} color="#FFC107" />}
                            </TouchableOpacity>
                        )}

                        {!isChecksComplete ? (
                            <TouchableOpacity
                                style={[styles.validateBtn, { flex: 1, backgroundColor: activeTab === 'workspace' && workspaceText ? typeColor : '#333' }]}
                                onPress={handleValidate}
                                disabled={!workspaceText || isValidating}
                            >
                                {isValidating ? (
                                    <ActivityIndicator size="small" color="#FFF" />
                                ) : (
                                    <Text style={[styles.validateBtnText, { color: workspaceText ? '#FFF' : '#888' }]}>
                                        Check Progress
                                    </Text>
                                )}
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={[styles.validateBtn, { flex: 1, backgroundColor: '#4CAF50' }]}
                                onPress={() => setIsFinished(true)}
                            >
                                <Ionicons name="rocket" size={18} color="#FFF" style={{ marginRight: 8 }} />
                                <Text style={styles.validateBtnText}>Submit Project</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0A0A0A' },
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16,
        borderBottomWidth: 1, borderBottomColor: '#1E1E1E',
        backgroundColor: '#121212', zIndex: 10
    },
    backButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    tabToggleRow: { flex: 1, flexDirection: 'row', backgroundColor: '#1E1E1E', borderRadius: 8, padding: 4 },
    tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 6 },
    tabBtnText: { color: '#888', fontFamily: 'Inter_600SemiBold', fontSize: 13 },

    // Markdown
    tzScroll: { padding: 20 },
    mdBody: { color: '#DDD', fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 24 },
    mdH1: { color: '#FFF', fontSize: 22, fontFamily: 'Syne_700Bold', marginTop: 16, marginBottom: 8 },
    mdH2: { color: '#FFF', fontSize: 18, fontFamily: 'Syne_700Bold', marginTop: 16, marginBottom: 8 },
    mdH3: { color: '#FFF', fontSize: 16, fontFamily: 'Syne_700Bold', marginTop: 12, marginBottom: 6 },
    mdP: { color: '#CCC', fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 24, marginBottom: 12 },
    mdCode: { backgroundColor: '#1E1E1E', padding: 12, borderRadius: 8, color: '#4CAF50', fontFamily: 'monospace', marginBottom: 12 },
    mdListItem: { color: '#CCC', fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 24, marginBottom: 4 },

    workspaceArea: { flex: 1, backgroundColor: '#111' },
    textEditor: { flex: 1, color: '#4CAF50', fontFamily: 'monospace', fontSize: 14, padding: 20, textAlignVertical: 'top' },

    hintOverlay: { position: 'absolute', bottom: 220, left: 16, right: 16, backgroundColor: '#1A1600', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#332900' },
    hintHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    hintHeaderText: { color: '#FFC107', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    hintTextBody: { color: '#FFF', fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },

    bottomSheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#1A1A1A', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#333' },
    checklistTitle: { color: '#FFF', fontFamily: 'Syne_700Bold', fontSize: 16, marginBottom: 12 },
    checklistItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
    checklistReq: { color: '#CCC', fontFamily: 'Inter_400Regular', fontSize: 14, marginLeft: 10, flex: 1, lineHeight: 20 },
    checklistReqDone: { color: '#4CAF50', textDecorationLine: 'line-through', opacity: 0.7 },

    actionsRow: { flexDirection: 'row', marginTop: 16, gap: 12 },
    iconBtn: { width: 50, height: 50, borderRadius: 12, backgroundColor: '#222', alignItems: 'center', justifyContent: 'center' },
    validateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 12, height: 50 },
    validateBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },

    centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
    resultTitle: { color: '#FFF', fontSize: 28, fontFamily: 'Syne_700Bold', marginBottom: 8 },
    resultSub: { color: '#AAA', fontSize: 15, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 24 },
    primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 14 },
    primaryBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
