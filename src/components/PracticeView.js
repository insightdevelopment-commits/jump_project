import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GROQ_API_KEY } from '../services/config';

import MultipleChoiceModule from './PracticeModules/MultipleChoiceModule';
import StandardPracticeModule from './PracticeModules/StandardPracticeModule';

export default function PracticeView({ nodeData, taskData, onBack, onComplete, isCompleting }) {
    if (!nodeData && !taskData) return null;

    // Normalize data source
    const title = nodeData?.title || taskData?.title || 'Task';
    const gap = nodeData?.gap || taskData?.description || 'Practical implementation';
    const difficulty = nodeData?.difficulty || taskData?.difficulty || 'Medium';
    const type = nodeData?.type || 'practice';
    const rewardJc = nodeData?.jcReward || taskData?.reward_jc || 0;

    const typeColor = type === 'boss' ? '#FF5722' : '#4CAF50';

    const [isGenerating, setIsGenerating] = useState(true);
    const [moduleData, setModuleData] = useState(null);
    const [genError, setGenError] = useState(null);

    useEffect(() => {
        generateHub();
    }, [nodeData?.id, taskData?.id]);

    const generateHub = async () => {
        setIsGenerating(true);
        setGenError(null);

        try {
            const systemPrompt = `You are the architect for LogicQuest's interactive learning modules.
Based on the topic and the student's skill gap, determine the best interactive module type: 'multiple_choice' or 'standard_text'.
If the topic is theoretical or a pure knowledge/concept check, choose "multiple_choice" and provide EXACTLY 3-5 tricky questions.
If the topic is practical (writing code, drafting a document, analyzing logs, building strategy), choose "standard_text" and provide a Technical Assignment (assignment_tz) formatted in Markdown, a checklist of 3-5 specific requirements, and 2-3 initial hints.

Return exactly a JSON object matching one of these structures:

For multiple_choice:
{
  "interactive_type": "multiple_choice",
  "questions": [
    {
      "text": "...",
      "options": ["...", "..."],
      "correctIndex": 0,
      "feedback": ["Why wrong...", "Why correct..."]
    }
  ]
}

For standard_text:
{
  "interactive_type": "standard_text",
  "assignment_tz": "## Objective\\n...",
  "checklist": ["Requirement 1", "Requirement 2"],
  "initial_hints": ["Hint 1", "Hint 2"]
}
`;

            const userPrompt = `Topic/Title: ${title}
Context/Description: ${gap}
Difficulty: ${difficulty}
Source: ${taskData ? 'Employer Task' : 'AI Career Path'}
${taskData ? `Employer: ${taskData.company}` : ''}

Generate the module config JSON now.`;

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
                    temperature: 0.5,
                    max_tokens: 2500,
                    response_format: { type: 'json_object' }
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Groq API Error: ${response.status} - ${errText.slice(0, 100)}`);
            }

            const data = await response.json();
            const content = data.choices?.[0]?.message?.content;

            if (!content) throw new Error('Empty response from Groq');

            const parsed = JSON.parse(content);
            if (!parsed.interactive_type) {
                throw new Error('Invalid JSON structure returned');
            }

            setModuleData(parsed);
        } catch (err) {
            console.error('[PracticeHub] generation error:', err);
            setGenError('Failed to generate practice scenario. Please try again.');
        } finally {
            setIsGenerating(false);
        }
    };

    if (isGenerating) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={[styles.header, { borderBottomWidth: 0 }]}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Ionicons name="close" size={26} color="#FFF" />
                    </TouchableOpacity>
                </View>
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color={typeColor} />
                    <Text style={styles.loadingTitle}>Architecting Simulation...</Text>
                    <Text style={styles.loadingSub}>Determining the optimal interactive engagement type for {title}.</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (genError) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={[styles.header, { borderBottomWidth: 0 }]}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Ionicons name="close" size={26} color="#FFF" />
                    </TouchableOpacity>
                </View>
                <View style={styles.centerBox}>
                    <Ionicons name="warning-outline" size={48} color="#FF5252" />
                    <Text style={styles.errorText}>{genError}</Text>
                    <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#FF5252' }]} onPress={generateHub}>
                        <Text style={styles.primaryBtnText}>Retry Generation</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    if (moduleData?.interactive_type === 'multiple_choice') {
        return (
            <MultipleChoiceModule
                data={moduleData}
                nodeData={nodeData || { id: taskData?.id, title, jcReward: rewardJc, type }}
                onBack={onBack}
                onComplete={onComplete}
                isCompleting={isCompleting}
                onRetryReq={generateHub}
            />
        );
    }

    if (moduleData?.interactive_type === 'standard_text') {
        return (
            <StandardPracticeModule
                data={moduleData}
                nodeData={nodeData || { id: taskData?.id, title, jcReward: rewardJc, type }}
                taskData={taskData}
                onBack={onBack}
                onComplete={onComplete}
                isCompleting={isCompleting}
            />
        );
    }

    // Fallback if unsupported type
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="close" size={26} color="#FFF" />
                </TouchableOpacity>
            </View>
            <View style={styles.centerBox}>
                <Text style={styles.errorText}>Unsupported interactive format received. Please retry.</Text>
                <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: typeColor }]} onPress={generateHub}>
                    <Text style={styles.primaryBtnText}>Retry Generation</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16,
    },
    backButton: {
        width: 38, height: 38, borderRadius: 19, backgroundColor: '#1E1E1E',
        alignItems: 'center', justifyContent: 'center',
    },
    centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
    loadingTitle: { color: '#FFF', fontSize: 20, fontFamily: 'Syne_700Bold', marginTop: 24, marginBottom: 8 },
    loadingSub: { color: '#888', fontSize: 15, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 24 },
    errorText: { color: '#FF5252', fontSize: 16, fontFamily: 'Inter_500Medium', textAlign: 'center', marginTop: 20, marginBottom: 24 },
    primaryBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: 20, paddingVertical: 14, borderRadius: 12,
    },
    primaryBtnText: { color: '#FFF', fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});
