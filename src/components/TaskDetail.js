import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Platform, ActivityIndicator, TextInput, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../services/supabaseClient';

const { width } = Dimensions.get('window');

export default function TaskDetail({ task, onBack, onStartTask }) {
    const [submission, setSubmission] = useState(null); // existing submission if any
    const [employer, setEmployer] = useState(null);     // employer_profiles data
    const [loadingInit, setLoadingInit] = useState(true);

    const [submitText, setSubmitText] = useState('');
    const [fileUrl, setFileUrl] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);

    // Use the passed task — normalize fields from Supabase format if needed
    const t = task || {};
    const taskId = t.id;
    const taskTitle = t.title || t.label || 'Task';
    const employerId = t.employer_id;
    const difficulty = t.difficulty || 'Medium';
    const skills = Array.isArray(t.skills) ? t.skills : (t.skills ? [t.skills] : []);
    const rewardCash = t.reward_cash || 0;
    const rewardJc = t.reward_jc || 0;
    const deadlineHours = t.deadline_hours || 72;
    const description = t.description || '';
    const workFormat = t.work_format || t.workFormat || 'Remote';
    const category = t.category || '';

    useEffect(() => {
        initData();
    }, [taskId]);

    const initData = async () => {
        setLoadingInit(true);
        const { data: { user } } = await supabase.auth.getUser();
        setCurrentUser(user);

        // Fetch employer profile
        if (employerId) {
            const { data: ep } = await supabase
                .from('employer_profiles')
                .select('*')
                .eq('id', employerId)
                .maybeSingle();
            setEmployer(ep);
        }

        // Check existing submission
        if (user && taskId) {
            const { data: sub } = await supabase
                .from('task_submissions')
                .select('*')
                .eq('task_id', taskId)
                .eq('student_id', user.id)
                .maybeSingle();
            setSubmission(sub);
            if (sub) {
                setSubmitText(sub.submission_text || '');
                setFileUrl(sub.file_url || '');
            }
        }
        setLoadingInit(false);
    };

    const handleStartTask = async () => {
        if (!currentUser) { Alert.alert('Please log in first'); return; }

        // If already in progress, just navigate to simulation
        if (submission?.status === 'in_progress') {
            if (onStartTask) onStartTask(task);
            return;
        }

        setActionLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        // Get student name
        const { data: profile } = await supabase
            .from('profiles')
            .select('name, username')
            .eq('id', user.id)
            .maybeSingle();
        const studentName = (profile?.name || profile?.username || user.email?.split('@')[0] || 'Student');

        const { data, error } = await supabase.from('task_submissions').insert({
            task_id: taskId,
            student_id: user.id,
            student_name: studentName,
            status: 'in_progress',
        }).select().maybeSingle();

        if (error) {
            Alert.alert('Error', error.message);
        } else {
            setSubmission(data);
            if (onStartTask) onStartTask(task);
        }
        setActionLoading(false);
    };

    const renderDifficultySignal = (diff) => {
        let color = '#4CAF50'; let bars = 1;
        if (diff === 'Medium') { color = '#FFC107'; bars = 2; }
        if (diff === 'Hard') { color = '#9C27B0'; bars = 3; }
        return (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 16, gap: 2 }}>
                <View style={{ width: 4, height: '40%', borderRadius: 2, backgroundColor: bars >= 1 ? color : '#333' }} />
                <View style={{ width: 4, height: '70%', borderRadius: 2, backgroundColor: bars >= 2 ? color : '#333' }} />
                <View style={{ width: 4, height: '100%', borderRadius: 2, backgroundColor: bars >= 3 ? color : '#333' }} />
            </View>
        );
    };

    const submissionStatus = submission?.status;
    const isGraded = submissionStatus === 'graded';
    const isSubmitted = submissionStatus === 'submitted';
    const isInProgress = submissionStatus === 'in_progress';

    // Deadline display
    const deadlineLabel = deadlineHours >= 168 ? `${Math.round(deadlineHours / 24)} days` :
        deadlineHours >= 24 ? `${Math.round(deadlineHours / 24)}d` : `${deadlineHours}h`;

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.headerNav}>
                <TouchableOpacity style={styles.backButton} onPress={onBack}>
                    <Ionicons name="chevron-back" size={24} color="#FFF" />
                    <Text style={styles.backText}>Feed</Text>
                </TouchableOpacity>
                <Text style={styles.headerLogo}>JUMP</Text>
                <View style={styles.headerActions}>
                    <TouchableOpacity style={styles.iconButton}>
                        <Ionicons name="bookmark-outline" size={22} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconButton}>
                        <Ionicons name="share-social-outline" size={22} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Employer Profile Card */}
                {employer && (
                    <View style={styles.employerCard}>
                        <View style={styles.employerCardRow}>
                            {employer.avatar_url ? (
                                <Image
                                    source={{ uri: employer.avatar_url }}
                                    style={styles.employerAvatar}
                                />
                            ) : (
                                <View style={styles.employerAvatarFallback}>
                                    <Text style={styles.employerInitial}>
                                        {employer.company_name?.charAt(0)?.toUpperCase() || '?'}
                                    </Text>
                                </View>
                            )}
                            <View style={{ flex: 1 }}>
                                <Text style={styles.employerName}>{employer.company_name}</Text>
                                {employer.tagline ? (
                                    <Text style={styles.employerTagline}>{employer.tagline}</Text>
                                ) : null}
                                {employer.industry ? (
                                    <View style={styles.industryChip}>
                                        <Text style={styles.industryText}>{employer.industry}</Text>
                                    </View>
                                ) : null}
                            </View>
                        </View>
                        {employer.bio ? (
                            <Text style={styles.employerBio}>{employer.bio}</Text>
                        ) : null}
                    </View>
                )}

                {/* Task Identity */}
                <View style={styles.identitySection}>
                    <View style={styles.companyRow}>
                        <View style={[styles.companyLogo, { backgroundColor: '#3F51B5' }]} />
                        <Text style={styles.companyName}>
                            {employer?.company_name || t.company || 'Company'}{category ? ` | ${category}` : ''}
                        </Text>
                    </View>
                    <Text style={styles.taskTitle}>{taskTitle}</Text>
                    <View style={styles.tagsRow}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                            <View style={styles.infoTag}>
                                <Text style={styles.infoTagText}>⏱ {deadlineLabel}</Text>
                            </View>
                            <View style={styles.infoTag}>
                                <Text style={styles.infoTagText}>{difficulty}</Text>
                            </View>
                            <View style={[styles.infoTag, { backgroundColor: workFormat === 'Remote' ? 'rgba(0,188,212,0.15)' : 'rgba(255,87,34,0.15)', borderColor: workFormat === 'Remote' ? '#00BCD4' : '#FF5722' }]}>
                                <Text style={[styles.infoTagText, { color: workFormat === 'Remote' ? '#00BCD4' : '#FF5722' }]}>{workFormat}</Text>
                            </View>
                        </ScrollView>
                    </View>
                </View>

                {/* Overview Metrics */}
                <View style={styles.overviewCard}>
                    <View style={styles.overviewGrid}>
                        <View style={styles.metricBlock}>
                            <Text style={styles.metricLabel}>Cash Reward</Text>
                            <Text style={styles.metricValuePrimary}>{rewardCash > 0 ? `${rewardCash.toLocaleString()} ₸` : '—'}</Text>
                        </View>
                        <View style={styles.metricBlock}>
                            <Text style={styles.metricLabel}>JumpCoins</Text>
                            <Text style={[styles.metricValue, { color: '#FFD700' }]}>{rewardJc > 0 ? `${rewardJc} JC` : '—'}</Text>
                        </View>
                        <View style={[styles.metricBlock, { borderRightWidth: 0 }]}>
                            <Text style={styles.metricLabel}>Skills</Text>
                            <View style={styles.skillsContainer}>
                                {skills.length > 0 ? skills.slice(0, 3).map((s, i) => (
                                    <View key={i} style={styles.skillMiniTag}>
                                        <Text style={styles.skillMiniText}>{String(s).replace('#', '')}</Text>
                                    </View>
                                )) : <Text style={{ color: '#888', fontSize: 12 }}>—</Text>}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Task Description */}
                {description ? (
                    <View style={styles.detailsSection}>
                        <Text style={styles.sectionHeader}>Task Brief</Text>
                        <Text style={styles.briefText}>{description}</Text>
                    </View>
                ) : (
                    <View style={styles.detailsSection}>
                        <Text style={styles.sectionHeader}>Task Requirements</Text>
                        <Text style={styles.briefText}>
                            Complete the assigned objective efficiently using the skills listed above.
                            Deliver high-quality results within the specified time frame.
                        </Text>
                    </View>
                )}

                {/* Submission Status Panel */}
                {submission && !loadingInit && (
                    <View style={styles.submissionPanel}>
                        {isGraded && (
                            <View style={styles.gradedBox}>
                                <Ionicons name="trophy" size={32} color="#FFD700" style={{ marginRight: 12 }} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.gradedTitle}>
                                        Grade: {submission.grade}  ·  {submission.jc_awarded} JC  ·  {submission.cash_awarded} ₸
                                    </Text>
                                    <Text style={styles.gradedSub}>Reviewed by employer</Text>
                                </View>
                            </View>
                        )}

                        {isSubmitted && (
                            <View style={styles.submittedBox}>
                                <Ionicons name="hourglass-outline" size={32} color="#FF9800" style={{ marginRight: 12 }} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.submittedTitle}>Awaiting employer review</Text>
                                    <Text style={styles.submittedSub}>Submitted {new Date(submission.submitted_at).toLocaleDateString()}</Text>
                                </View>
                            </View>
                        )}

                        {isInProgress && (
                            <View style={styles.inProgressBox}>
                                <Text style={styles.inProgressLabel}>🚀 Task Simulation Active</Text>
                                <Text style={styles.briefText}>
                                    You are currently working on this task in the AI-powered simulation environment.
                                    Click "Resume Simulation" below to continue your work.
                                </Text>
                            </View>
                        )}
                    </View>
                )}

                <View style={{ height: 120 }} />
            </ScrollView>

            {/* Footer CTA */}
            <LinearGradient
                colors={['rgba(18,18,18,0)', 'rgba(18,18,18,0.9)', '#121212']}
                style={styles.footerGradient}
                pointerEvents="box-none"
            >
                <View style={styles.footerContent}>
                    {loadingInit ? (
                        <ActivityIndicator color="#9C27B0" />
                    ) : (
                        <>
                            <TouchableOpacity style={styles.secondaryBtn}>
                                <Ionicons name="bookmark-outline" size={24} color="#FFF" />
                            </TouchableOpacity>

                            {!submission && (
                                <TouchableOpacity
                                    style={styles.primaryBtn}
                                    onPress={handleStartTask}
                                    disabled={actionLoading}
                                >
                                    {actionLoading ? (
                                        <ActivityIndicator color="#121212" size="small" />
                                    ) : (
                                        <>
                                            <Text style={styles.primaryBtnText}>Start Task</Text>
                                            <Ionicons name="arrow-forward" size={20} color="#121212" style={{ marginLeft: 8 }} />
                                        </>
                                    )}
                                </TouchableOpacity>
                            )}

                            {isInProgress && (
                                <TouchableOpacity
                                    style={[styles.primaryBtn, { backgroundColor: '#9C27B0', shadowColor: '#9C27B0' }]}
                                    onPress={handleStartTask}
                                    disabled={actionLoading}
                                >
                                    {actionLoading ? (
                                        <ActivityIndicator color="#FFF" size="small" />
                                    ) : (
                                        <>
                                            <Text style={[styles.primaryBtnText, { color: '#FFF' }]}>Resume Simulation</Text>
                                            <Ionicons name="rocket-outline" size={18} color="#FFF" style={{ marginLeft: 8 }} />
                                        </>
                                    )}
                                </TouchableOpacity>
                            )}

                            {isSubmitted && (
                                <View style={[styles.primaryBtn, { backgroundColor: '#FF9800', opacity: 0.8 }]}>
                                    <Text style={[styles.primaryBtnText, { color: '#121212' }]}>⏳ Pending Review</Text>
                                </View>
                            )}

                            {isGraded && (
                                <View style={[styles.primaryBtn, { backgroundColor: '#00C853' }]}>
                                    <Text style={[styles.primaryBtnText, { color: '#121212' }]}>✓ Graded</Text>
                                </View>
                            )}
                        </>
                    )}
                </View>
            </LinearGradient>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },
    headerNav: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    backButton: { flexDirection: 'row', alignItems: 'center', padding: 8, marginLeft: -8, flex: 1 },
    backText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 15, marginLeft: 4 },
    headerLogo: { color: '#E1BEE7', fontFamily: 'Montserrat_800ExtraBold', fontSize: 18, letterSpacing: 2, flex: 1, textAlign: 'center' },
    headerActions: { flexDirection: 'row', justifyContent: 'flex-end', flex: 1 },
    iconButton: { padding: 8, marginLeft: 8 },
    scrollContent: { paddingHorizontal: 20, paddingTop: 20 },

    // Employer Profile Card
    employerCard: {
        backgroundColor: '#1A1A1A', borderRadius: 16, padding: 16, marginBottom: 24,
        borderWidth: 1, borderColor: 'rgba(156,39,176,0.3)',
    },
    employerCardRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    employerAvatar: { width: 52, height: 52, borderRadius: 26, marginRight: 14, borderWidth: 2, borderColor: '#9C27B0' },
    employerAvatarFallback: {
        width: 52, height: 52, borderRadius: 26, marginRight: 14, backgroundColor: '#2A2A2A',
        justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#9C27B0',
    },
    employerInitial: { color: '#E1BEE7', fontFamily: 'Montserrat_800ExtraBold', fontSize: 22 },
    employerName: { color: '#FFF', fontFamily: 'Inter_700Bold', fontSize: 16, marginBottom: 2 },
    employerTagline: { color: '#AAA', fontFamily: 'Inter_400Regular', fontSize: 13, marginBottom: 6 },
    industryChip: {
        alignSelf: 'flex-start', backgroundColor: 'rgba(156,39,176,0.15)', borderRadius: 20,
        paddingHorizontal: 10, paddingVertical: 3,
    },
    industryText: { color: '#E1BEE7', fontFamily: 'Inter_400Regular', fontSize: 11 },
    employerBio: {
        color: '#CCC', fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20,
        borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', paddingTop: 10, marginTop: 2,
    },

    // Task identity
    identitySection: { marginBottom: 24 },
    companyRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    companyLogo: { width: 32, height: 32, borderRadius: 16, marginRight: 12 },
    companyName: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
    taskTitle: { color: '#FFF', fontFamily: 'Syne_700Bold', fontSize: 28, lineHeight: 34, marginBottom: 16 },
    tagsRow: { flexDirection: 'row', alignItems: 'center' },
    infoTag: {
        backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
    },
    infoTagText: { color: '#AAA', fontFamily: 'Inter_400Regular', fontSize: 12 },

    // Overview
    overviewCard: {
        backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 16, padding: 16, marginBottom: 32,
    },
    overviewGrid: { flexDirection: 'row', justifyContent: 'space-between' },
    metricBlock: { flex: 1, borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10 },
    metricLabel: { color: '#888', fontFamily: 'Inter_400Regular', fontSize: 12, marginBottom: 6 },
    metricValuePrimary: { color: '#00E5FF', fontFamily: 'Inter_700Bold', fontSize: 15 },
    metricValue: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
    skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
    skillMiniTag: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
    skillMiniText: { color: '#CCC', fontFamily: 'Inter_400Regular', fontSize: 10 },

    // Details
    detailsSection: { marginBottom: 20 },
    sectionHeader: { color: '#FFF', fontFamily: 'Syne_700Bold', fontSize: 22, marginBottom: 16 },
    briefText: { color: '#AAA', fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 24, marginBottom: 24 },

    // Submission States
    submissionPanel: { marginBottom: 20 },
    gradedBox: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,200,83,0.08)',
        borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#00C853',
    },
    gradedTitle: { color: '#00C853', fontFamily: 'Inter_700Bold', fontSize: 14, marginBottom: 4 },
    gradedSub: { color: '#888', fontFamily: 'Inter_400Regular', fontSize: 12 },
    submittedBox: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,152,0,0.08)',
        borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#FF9800',
    },
    submittedTitle: { color: '#FF9800', fontFamily: 'Inter_700Bold', fontSize: 14, marginBottom: 4 },
    submittedSub: { color: '#888', fontFamily: 'Inter_400Regular', fontSize: 12 },
    inProgressBox: {
        backgroundColor: '#1A1A1A', borderRadius: 14, padding: 16, borderWidth: 1,
        borderColor: 'rgba(156,39,176,0.4)',
    },
    inProgressLabel: { color: '#E1BEE7', fontFamily: 'Inter_700Bold', fontSize: 15, marginBottom: 12 },
    submissionInput: {
        backgroundColor: '#121212', borderRadius: 10, borderWidth: 1, borderColor: '#333',
        color: '#FFF', fontFamily: 'Inter_400Regular', fontSize: 14,
        paddingHorizontal: 14, paddingVertical: 12, minHeight: 100,
    },

    // Footer
    footerGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 120, justifyContent: 'flex-end' },
    footerContent: {
        flexDirection: 'row', paddingHorizontal: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 24,
        alignItems: 'center', gap: 12,
    },
    secondaryBtn: {
        width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    },
    primaryBtn: {
        flex: 1, height: 56, borderRadius: 28, backgroundColor: '#00E5FF',
        flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
        shadowColor: '#00E5FF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
    },
    primaryBtnText: { color: '#121212', fontFamily: 'Inter_700Bold', fontSize: 16 },
});
