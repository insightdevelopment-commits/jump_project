import React, { useState } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function MultipleChoiceModule({ data, nodeData, onBack, onComplete, isCompleting, onRetryReq }) {
    const { title, jcReward, type } = nodeData;
    const typeColor = type === 'boss' ? '#FF5722' : '#4CAF50';

    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [score, setScore] = useState(0);
    const [isFinished, setIsFinished] = useState(false);

    if (!data || !data.questions) return null;

    const handleSelectOption = (index) => {
        if (isSubmitted) return;
        setSelectedOption(index);
    };

    const handleSubmitAnswer = () => {
        if (selectedOption === null) return;
        setIsSubmitted(true);
        const currentQ = data.questions[currentIndex];
        if (selectedOption === currentQ.correctIndex) {
            setScore(prev => prev + 1);
        }
    };

    const handleNextQuestion = () => {
        if (currentIndex < data.questions.length - 1) {
            setCurrentIndex(prev => prev + 1);
            setSelectedOption(null);
            setIsSubmitted(false);
        } else {
            setIsFinished(true);
        }
    };

    if (isFinished) {
        const total = data.questions.length;
        const passMark = type === 'boss' ? total : Math.ceil(total / 2);
        const passed = score >= passMark;

        return (
            <SafeAreaView style={styles.container}>
                <View style={[styles.header, { borderBottomWidth: 0 }]}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Ionicons name="close" size={26} color="#FFF" />
                    </TouchableOpacity>
                </View>

                <View style={styles.centerBox}>
                    <Ionicons
                        name={passed ? "trophy-outline" : "skull-outline"}
                        size={64}
                        color={passed ? "#FFD700" : "#888"}
                        style={{ marginBottom: 16 }}
                    />
                    <Text style={styles.resultTitle}>
                        {passed ? 'Challenge Complete!' : 'Challenge Failed'}
                    </Text>
                    <Text style={styles.resultScore}>
                        You scored {score}/{total}
                    </Text>
                    <Text style={styles.resultSub}>
                        {passed
                            ? `Great job demonstrating your knowledge of ${title}.`
                            : type === 'boss' ? `Boss challenges require a perfect score. Review your gaps and try again!` : `You need at least ${passMark} correct answers to pass. Try again!`}
                    </Text>

                    <View style={{ height: 40 }} />

                    {passed ? (
                        <TouchableOpacity
                            style={[styles.primaryBtn, { backgroundColor: typeColor, width: '100%' }]}
                            onPress={() => onComplete(nodeData.id)}
                            disabled={isCompleting}
                        >
                            {isCompleting ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <>
                                    <Ionicons name="diamond-outline" size={20} color="#FFD700" style={{ marginRight: 8 }} />
                                    <Text style={styles.primaryBtnText}>Claim {jcReward} JC & Return</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            style={[styles.primaryBtn, { backgroundColor: '#333', width: '100%' }]}
                            onPress={() => {
                                setScore(0);
                                setCurrentIndex(0);
                                setSelectedOption(null);
                                setIsSubmitted(false);
                                setIsFinished(false);
                                if (onRetryReq) onRetryReq();
                            }}
                        >
                            <Ionicons name="refresh-outline" size={20} color="#FFF" style={{ marginRight: 8 }} />
                            <Text style={styles.primaryBtnText}>Retry Challenge</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </SafeAreaView>
        );
    }

    const currentQ = data.questions[currentIndex];
    const isCorrect = isSubmitted && selectedOption === currentQ.correctIndex;

    return (
        <SafeAreaView style={styles.container}>
            {/* Header / Progress */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="close" size={26} color="#FFF" />
                </TouchableOpacity>
                <View style={styles.progressWrap}>
                    <Text style={styles.progressText}>Question {currentIndex + 1} of {data.questions.length}</Text>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${((currentIndex + 1) / data.questions.length) * 100}%`, backgroundColor: typeColor }]} />
                    </View>
                </View>
                <View style={styles.scorePill}>
                    <Ionicons name="checkmark-circle-outline" size={14} color="#4CAF50" />
                    <Text style={styles.scoreText}>{score}</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.questionCard}>
                    <Text style={styles.questionText}>{currentQ.text}</Text>
                </View>

                <View style={styles.optionsWrap}>
                    {currentQ.options.map((opt, idx) => {
                        const isSelected = selectedOption === idx;
                        const isTheCorrectOne = isSubmitted && idx === currentQ.correctIndex;
                        const isWrongSelection = isSubmitted && isSelected && !isTheCorrectOne;

                        let borderColor = isSelected ? typeColor : '#333';
                        let bgColor = isSelected ? `${typeColor}15` : '#1A1A1A';
                        let textColor = isSelected ? '#FFF' : '#CCC';

                        if (isSubmitted) {
                            if (isTheCorrectOne) {
                                borderColor = '#4CAF50';
                                bgColor = 'rgba(76,175,80,0.15)';
                                textColor = '#4CAF50';
                            } else if (isWrongSelection) {
                                borderColor = '#F44336';
                                bgColor = 'rgba(244,67,54,0.15)';
                                textColor = '#F44336';
                            } else {
                                borderColor = '#222';
                                bgColor = '#111';
                                textColor = '#666';
                            }
                        }

                        return (
                            <TouchableOpacity
                                key={idx}
                                style={[styles.optionCard, { borderColor, backgroundColor: bgColor }]}
                                onPress={() => handleSelectOption(idx)}
                                activeOpacity={isSubmitted ? 1 : 0.7}
                            >
                                <View style={styles.optionRow}>
                                    <View style={[styles.optionCircle, { borderColor }]}>
                                        {isSelected && !isSubmitted && <View style={[styles.optionCircleInner, { backgroundColor: typeColor }]} />}
                                        {isTheCorrectOne && <Ionicons name="checkmark" size={16} color="#4CAF50" />}
                                        {isWrongSelection && <Ionicons name="close" size={16} color="#F44336" />}
                                    </View>
                                    <Text style={[styles.optionText, { color: textColor }]}>{opt}</Text>
                                </View>

                                {isSubmitted && (isSelected || isTheCorrectOne) && (
                                    <View style={[styles.feedbackWrap, { borderTopColor: borderColor + '40' }]}>
                                        <Text style={[styles.feedbackText, { color: isTheCorrectOne ? '#A5D6A7' : '#EF9A9A' }]}>
                                            {currentQ.feedback[idx] || (isTheCorrectOne ? 'Correct!' : 'Incorrect.')}
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
                <View style={{ height: 100 }} />
            </ScrollView>

            <View style={styles.footer}>
                {!isSubmitted ? (
                    <TouchableOpacity
                        style={[styles.primaryBtn, { backgroundColor: selectedOption !== null ? typeColor : '#333' }]}
                        onPress={handleSubmitAnswer}
                        disabled={selectedOption === null}
                    >
                        <Text style={[styles.primaryBtnText, { color: selectedOption !== null ? '#FFF' : '#888' }]}>
                            Submit Answer
                        </Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[styles.primaryBtn, { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: typeColor }]}
                        onPress={handleNextQuestion}
                    >
                        <Text style={[styles.primaryBtnText, { color: typeColor }]}>
                            {currentIndex < data.questions.length - 1 ? 'Next Question' : 'View Results'}
                        </Text>
                        <Ionicons name="arrow-forward" size={18} color={typeColor} style={{ marginLeft: 8 }} />
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#1E1E1E',
    },
    backButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center' },
    progressWrap: { flex: 1, marginHorizontal: 16, alignItems: 'center' },
    progressText: { color: '#888', fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 6 },
    progressBarBg: { width: '100%', height: 6, backgroundColor: '#1E1E1E', borderRadius: 3, overflow: 'hidden' },
    progressBarFill: { height: '100%', borderRadius: 3 },
    scorePill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E1E', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, gap: 6 },
    scoreText: { color: '#FFF', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
    scrollContent: { padding: 20 },
    questionCard: { marginBottom: 32 },
    questionText: { color: '#FFF', fontSize: 20, fontFamily: 'Syne_700Bold', lineHeight: 28 },
    optionsWrap: { gap: 12 },
    optionCard: { borderWidth: 1.5, borderRadius: 16, overflow: 'hidden' },
    optionRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
    optionCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    optionCircleInner: { width: 12, height: 12, borderRadius: 6 },
    optionText: { flex: 1, fontSize: 15, fontFamily: 'Inter_500Medium', lineHeight: 22 },
    feedbackWrap: { padding: 16, paddingTop: 12, borderTopWidth: 1, backgroundColor: 'rgba(0,0,0,0.2)' },
    feedbackText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20 },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#121212', padding: 16, borderTopWidth: 1, borderTopColor: '#1E1E1E' },
    primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 14 },
    primaryBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
    centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
    resultTitle: { color: '#FFF', fontSize: 28, fontFamily: 'Syne_700Bold', marginBottom: 8 },
    resultScore: { color: '#FFF', fontSize: 18, fontFamily: 'Inter_600SemiBold', marginBottom: 16 },
    resultSub: { color: '#AAA', fontSize: 15, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 24 },
});
