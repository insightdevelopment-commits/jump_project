import React, { useState, useEffect, useRef } from 'react';
import { GROQ_API_KEY } from '../services/config';
import { StyleSheet, Text, View, TouchableOpacity, Animated, TextInput, Platform, Keyboard,  } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator } from 'react-native';
import { supabase } from '../services/supabaseClient';

const INSTRUCTION_TIPS = [
    "Step 1: Be honest. There are no wrong answers here.",
    "Step 2: Mention specific tools (e.g., Python, Figma, Excel).",
    "Step 3: Highlight your soft skills like teamwork or leadership.",
    "Step 4: Keep your answers concise but informative.",
    "Step 5: Ready? Hit the 'Go' button below!"
];

const RevealingText = ({ text, isBot, style }) => {
    const [displayedText, setDisplayedText] = useState('');

    useEffect(() => {
        if (!isBot) {
            setDisplayedText(text);
            return;
        }
        let currentIndex = 0;
        const interval = setInterval(() => {
            if (currentIndex <= text.length) {
                setDisplayedText(text.slice(0, currentIndex));
                currentIndex += Math.floor(Math.random() * 3) + 1;
            } else {
                setDisplayedText(text);
                clearInterval(interval);
            }
        }, 15);
        return () => clearInterval(interval);
    }, [text, isBot]);

    return <Text style={style}>{displayedText}</Text>;
};

const MessageBubble = ({ msg }) => {
    const isBot = msg.type === 'bot';
    const scale = useRef(new Animated.Value(0.95)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(scale, {
                toValue: 1,
                duration: 250,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 1,
                duration: 250,
                useNativeDriver: true,
            })
        ]).start();
    }, []);

    return (
        <Animated.View style={[
            styles.messageBubbleBase,
            isBot ? styles.botBubble : styles.userBubble,
            { opacity, transform: [{ scale }] }
        ]}>
            {msg.isTyping ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#9C27B0" />
                    <Text style={[styles.messageText, styles.botText, { marginLeft: 8 }]}>Thinking...</Text>
                </View>
            ) : (
                <RevealingText text={msg.text} isBot={isBot} style={[styles.messageText, isBot ? styles.botText : styles.userText]} />
            )}
        </Animated.View>
    );
};

const SCRIPTED_QUESTIONS = [
    "Could you describe a relevant project or experience you've had in this area?",
    "What do you consider your biggest strength, and what is a weakness you are currently working on?",
    "How do you typically handle working in a team or collaborating with others?",
    "Where do you see yourself professionally in the next few years?"
];

export default function AIInterview({ onBack, onFinish }) {
    const [isInterviewStarted, setIsInterviewStarted] = useState(false);
    const [messages, setMessages] = useState([
        { id: '1', type: 'bot', text: 'Hello! I can consult you! Press go to start!' }
    ]);
    const [inputText, setInputText] = useState('');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isInterviewFinished, setIsInterviewFinished] = useState(false);
    const [finalResults, setFinalResults] = useState(null);

    // --- Timed Instructions Animation Logic ---
    const [tipIndex, setTipIndex] = useState(0);
    const tipOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (isInterviewStarted) return; // Stop showing tips once started

        const interval = setInterval(() => {
            // Fade out
            Animated.timing(tipOpacity, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
            }).start(() => {
                // Change text
                setTipIndex((prev) => (prev + 1) % INSTRUCTION_TIPS.length);
                // Fade in
                Animated.timing(tipOpacity, {
                    toValue: 1,
                    duration: 500,
                    useNativeDriver: true,
                }).start();
            });
        }, 5000); // 5 seconds per tip

        return () => clearInterval(interval);
    }, [isInterviewStarted]);

    // Handle starting the interview
    const handleStart = () => {
        // Optional: add a tiny fade-out animation for the instructions
        setIsInterviewStarted(true);
        setMessages((prev) => [
            ...prev,
            { id: Date.now().toString(), type: 'bot', text: "Great! Let's get started. What roles or fields are you currently most interested in pursuing?" }
        ]);
    };

    // Handle sending a standard text message
    // Fetch interactive Groq response for interview questions (Q1-Q4)
    const fetchGroqResponse = async (userMessage, history, targetIndex) => {
        try {
            let systemPrompt = 'You are an AI interviewer for students. Keep your questions and responses concise and adaptive. Ask one question at a time.';
            systemPrompt += `\n\nThe student just answered a question. Briefly analyze their answer with encouraging feedback. Then, you MUST ask the following question exactly or in a natural transition: "${SCRIPTED_QUESTIONS[targetIndex]}"\nDo not ask any other main questions, only this one.`;

            const apiMessages = [
                { role: 'system', content: systemPrompt },
                ...history.filter(m => !m.isTyping).map(m => ({ role: m.type === 'bot' ? 'assistant' : 'user', content: m.text })),
                { role: 'user', content: userMessage }
            ];

            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${GROQ_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'llama-3.1-8b-instant',
                    messages: apiMessages,
                }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error?.message || 'API request failed');
            if (data.choices && data.choices.length > 0) return data.choices[0].message.content;
        } catch (error) {
            console.error('Groq API Error in AIInterview:', error);
        }
        return "I'm having trouble connecting right now. Could you please repeat that?";
    };

    // Trigger the server-side Analysis Engine via Edge Function
    const triggerAnalysis = async (transcript) => {
        try {
            // Refresh session to ensure the JWT is valid and fresh
            const { data: { session }, error: refreshError } = await supabase.auth.refreshSession();
            if (refreshError || !session) {
                console.error('[AIInterview] Session refresh failed:', refreshError?.message);
                // Fall back to getUser
            }

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            console.log('[AIInterview] Calling analyze-user for user:', user.id);
            console.log('[AIInterview] Transcript length:', transcript?.length);

            const { data, error } = await supabase.functions.invoke('analyze-user', {
                body: {
                    student_id: user.id,
                    interview_transcript: transcript,
                }
            });

            if (error) {
                // Extract the actual error body from FunctionsHttpError
                let errorDetails = error.message;
                if (error.context && typeof error.context.json === 'function') {
                    try {
                        const errorBody = await error.context.json();
                        errorDetails = JSON.stringify(errorBody);
                        console.error('[AIInterview] Edge Function error body:', errorBody);
                    } catch (_) {
                        console.error('[AIInterview] Could not parse error body');
                    }
                }
                console.error('[AIInterview] Edge Function error:', errorDetails);
                throw new Error(`Analysis failed: ${errorDetails}`);
            }

            console.log('[AIInterview] Analysis result received:', JSON.stringify(data).slice(0, 200));
            return data?.data || data;
        } catch (err) {
            console.error('[AIInterview] triggerAnalysis error:', err);
            return null;
        }
    };

    const handleSend = async () => {
        if (!inputText.trim()) return;
        const userMsg = inputText.trim();
        setInputText('');

        const newHistory = [
            ...messages,
            { id: Date.now().toString(), type: 'user', text: userMsg }
        ];

        setMessages(newHistory);

        const botDraftId = 'draft_' + Date.now();
        setMessages((prev) => [
            ...prev,
            { id: botDraftId, type: 'bot', text: 'Typing...', isTyping: true }
        ]);

        const botReply = await fetchGroqResponse(userMsg, newHistory, currentQuestionIndex);

        if (currentQuestionIndex >= SCRIPTED_QUESTIONS.length) {
            // ── Final analysis via Edge Function ──
            setMessages((prev) => prev.map(msg =>
                msg.id === botDraftId ? { id: Date.now().toString(), type: 'bot', text: '🔬 Analyzing your profile with AI... This may take a moment.' } : msg
            ));

            // Build the full transcript from the conversation
            const fullTranscript = newHistory
                .filter(m => !m.isTyping)
                .map(m => `${m.type === 'bot' ? 'Interviewer' : 'Student'}: ${m.text}`)
                .join('\n');

            const analysisResult = await triggerAnalysis(fullTranscript);

            if (analysisResult) {
                setFinalResults(analysisResult);
                setMessages((prev) => prev.map(msg =>
                    msg.text?.includes('Analyzing') ? { id: Date.now().toString(), type: 'bot', text: '✅ Analysis complete! Your strengths, growth areas, and career projections have been saved. Click "See Results" below.' } : msg
                ));
            } else {
                setMessages((prev) => prev.map(msg =>
                    msg.text?.includes('Analyzing') ? { id: Date.now().toString(), type: 'bot', text: '⚠️ Analysis could not be completed right now. Your interview data has been recorded. Tap "See Results" to continue.' } : msg
                ));
            }
            setIsInterviewFinished(true);
        } else {
            setMessages((prev) => prev.map(msg =>
                msg.id === botDraftId ? { id: Date.now().toString(), type: 'bot', text: botReply } : msg
            ));
            setCurrentQuestionIndex(prev => prev + 1);
        }
    };



    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAwareScrollView
                style={styles.container}
                contentContainerStyle={{ flexGrow: 1 }}
                enableOnAndroid={true}
                extraScrollHeight={Platform.OS === 'ios' ? 20 : 0}
                keyboardOpeningTime={0}
                keyboardShouldPersistTaps="handled"
            >
                {/* HEADER: Transparent top bar with circular Avatar on right */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Text style={styles.backButtonText}>← Back</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.profileCircle}>
                        <Text style={styles.profileInitials}>ST</Text>
                    </TouchableOpacity>

                </View>

                {/* CHAT CONTAINER */}
                <View style={styles.chatScrollContainer}>
                    {messages.map((msg, idx) => (
                        <View key={msg.id}>
                            <MessageBubble msg={msg} />

                            {/* Render the specialized Timed Instruction Module directly under the first greeting */}
                            {idx === 0 && !isInterviewStarted && (
                                <Animated.View style={[styles.guideBox, { opacity: tipOpacity }]}>
                                    <Text style={styles.guideBoxText}>{INSTRUCTION_TIPS[tipIndex]}</Text>
                                    <View style={styles.progressDotsRow}>
                                        {INSTRUCTION_TIPS.map((_, dotIdx) => (
                                            <View key={dotIdx} style={[styles.progressDot, tipIndex === dotIdx && styles.progressDotActive]} />
                                        ))}
                                    </View>
                                </Animated.View>
                            )}
                        </View>
                    ))}
                </View>

            </KeyboardAwareScrollView>

            {/* INPUT BAR: Initial "Go" button or Input Field remains at the absolute bottom */}
            <View style={styles.inputBar}>
                {isInterviewFinished ? (
                    <TouchableOpacity style={styles.goButton} onPress={() => onFinish && onFinish(finalResults)} activeOpacity={0.8}>
                        <LinearGradient
                            colors={['#4CAF50', '#2E7D32']}
                            style={styles.goButtonGradient}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        >
                            <Text style={styles.goButtonText}>See Results</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                ) : !isInterviewStarted ? (
                    <TouchableOpacity style={styles.goButton} onPress={handleStart} activeOpacity={0.8}>
                        <LinearGradient
                            colors={['#9C27B0', '#673AB7']}
                            style={styles.goButtonGradient}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        >
                            <Text style={styles.goButtonText}>Go</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.textInputContainer}>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Type your answer here..."
                            placeholderTextColor="#666"
                            value={inputText}
                            onChangeText={setInputText}
                            multiline
                        />
                        <TouchableOpacity
                            style={[styles.sendButtonWrap]}
                            onPress={handleSend}
                            disabled={!inputText.trim()}
                        >
                            {!inputText.trim() ? (
                                <View style={styles.sendButtonDisabled}>
                                    <Ionicons name="arrow-up" size={20} color="#888" />
                                </View>
                            ) : (
                                <LinearGradient
                                    colors={['#9C27B0', '#673AB7']}
                                    style={styles.sendButtonActive}
                                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                                >
                                    <Ionicons name="arrow-up" size={20} color="#FFF" />
                                </LinearGradient>
                            )}
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212', // Deep Charcoal
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 15,
        backgroundColor: 'transparent',
        zIndex: 10,
    },
    backButton: {
        padding: 10,
        marginLeft: -10,
    },
    backButtonText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        color: '#9C27B0', // Purple accent for back button
    },

    profileCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#1E1E1E',
        borderWidth: 1.5,
        borderColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    profileInitials: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        color: '#D0D0D0',
    },
    avatarGlowRing: {
        padding: 3, // Thinner glow
        borderRadius: 25,
        backgroundColor: 'rgba(156, 39, 176, 0.2)', // Purple glowing ring
        shadowColor: '#9C27B0',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 8,
    },
    aiAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#1E1E1E',
        borderWidth: 1.5,
        borderColor: '#9C27B0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarIcon: {
        fontSize: 20,
    },

    // --- CHAT CONTAINER ---
    chatScrollContainer: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 30,
    },
    messageBubbleBase: {
        maxWidth: '85%',
        paddingVertical: 14,
        paddingHorizontal: 18,
        borderRadius: 20,
        marginBottom: 16,
        // Glassmorphic properties
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    botBubble: {
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(40, 40, 40, 0.7)', // Semi-transparent dark gray
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)', // Slight purple tint for bot
        borderBottomLeftRadius: 4,
    },
    userBubble: {
        alignSelf: 'flex-end',
        backgroundColor: 'rgba(33, 150, 243, 0.2)', // Blue tint for student user
        borderWidth: 1,
        borderColor: 'rgba(33, 150, 243, 0.4)',
        borderBottomRightRadius: 4,
    },
    messageText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 15,
        lineHeight: 22,
    },
    botText: {
        color: '#E0E0E0',
    },
    userText: {
        color: '#FFFFFF',
    },

    // --- TIMED INSTRUCTION MODULE ---
    guideBox: {
        backgroundColor: 'rgba(20, 20, 20, 0.8)',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        width: '90%',
        alignSelf: 'center',
        borderLeftWidth: 4,
        borderLeftColor: '#4CAF50', // Green accent
        // subtle shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 5,
    },
    guideBoxText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#A0A0A0',
        lineHeight: 20,
        textAlign: 'center',
        marginBottom: 10,
    },
    progressDotsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#333',
        marginHorizontal: 4,
    },
    progressDotActive: {
        backgroundColor: '#4CAF50', // Green accent active
        width: 16,
    },

    // --- INPUT BAR ---
    inputBar: {
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: 'rgba(18, 18, 18, 0.95)',
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
    },
    goButton: {
        shadowColor: '#9C27B0',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        elevation: 8,
    },
    goButtonGradient: {
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    goButtonText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 20,
        color: '#FFF',
        letterSpacing: 2,
    },
    textInputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    textInput: {
        flex: 1,
        backgroundColor: '#1E1E1E',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 20,
        color: '#E0E0E0',
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 12,
        maxHeight: 120,
        minHeight: 48,
        fontFamily: 'Inter_400Regular',
        fontSize: 15,
    },
    sendButtonWrap: {
        marginLeft: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 2,
    },
    sendButtonActive: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#9C27B0',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
        elevation: 3,
    },
    sendButtonDisabled: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#333',
    }
});
