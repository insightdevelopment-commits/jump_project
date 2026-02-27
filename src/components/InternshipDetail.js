import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function InternshipDetail({ internship, onBack, onApply }) {
    const [isApplying, setIsApplying] = useState(false);

    // Simulating app state status 
    const [applicationStatus, setApplicationStatus] = useState(null); // 'Pending', 'Shortlisted', 'Accepted', etc

    const displayIntern = internship || {
        id: 'l1',
        company: 'Astana IT Hub',
        role: 'Frontend Intern',
        match: 95,
        duration: '3 Months',
        stipend: '150,000 ₸',
        location: 'Local (Astana)',
        type: 'Hybrid',
        startDate: 'June 1, 2026'
    };

    const isGlobal = displayIntern.location.includes('Global');
    const accentColor = isGlobal ? '#9C27B0' : '#4CAF50';
    const accentDim = isGlobal ? 'rgba(156, 39, 176, 0.15)' : 'rgba(76, 175, 80, 0.15)';

    const handleApply = () => {
        setIsApplying(true);
        setTimeout(() => {
            setIsApplying(false);
            setApplicationStatus('Pending');
            if (onApply) onApply(displayIntern);
        }, 1500);
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header Navigation */}
            <View style={styles.headerNav}>
                <TouchableOpacity style={styles.backButton} onPress={onBack}>
                    <Ionicons name="chevron-back" size={24} color="#FFF" />
                    <Text style={styles.backText}>Hub</Text>
                </TouchableOpacity>
                <View style={styles.headerActions}>
                    <TouchableOpacity style={styles.iconButton}>
                        <Ionicons name="bookmark-outline" size={22} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Hero Header */}
                <View style={styles.heroContainer}>
                    <LinearGradient
                        colors={['rgba(26,26,26,0)', '#121212']}
                        style={styles.heroGradient}
                    />
                    <View style={styles.heroContent}>
                        <View style={[styles.companyLogoBox, { borderColor: accentColor }]}>
                            <Ionicons name="business" size={48} color={accentColor} />
                        </View>
                        <Text style={styles.heroRole}>{displayIntern.role}</Text>
                        <View style={styles.heroSubRow}>
                            <Text style={styles.heroCompany}>{displayIntern.company}</Text>
                            <View style={styles.heroLocationBadge}>
                                <Ionicons name={isGlobal ? 'globe-outline' : 'location'} size={12} color="#AAA" />
                                <Text style={styles.heroLocationText}>{displayIntern.location}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Benefit Bar */}
                <View style={styles.benefitBarContainer}>
                    <View style={styles.benefitBar}>
                        <View style={styles.benefitChip}>
                            <Text style={styles.benefitLabel}>Monthly Stipend</Text>
                            <Text style={styles.benefitValue}>{displayIntern.stipend}</Text>
                        </View>
                        <View style={styles.benefitDivider} />
                        <View style={styles.benefitChip}>
                            <Text style={styles.benefitLabel}>Duration</Text>
                            <Text style={styles.benefitValue}>{displayIntern.duration}</Text>
                        </View>
                        <View style={styles.benefitDivider} />
                        <View style={styles.benefitChip}>
                            <Text style={styles.benefitLabel}>Start Date</Text>
                            <Text style={styles.benefitValue}>{displayIntern.startDate || 'Flexible'}</Text>
                        </View>
                    </View>
                </View>

                {/* The "Value" Block */}
                <View style={styles.sectionBlock}>
                    <Text style={styles.sectionHeader}>Why this role?</Text>
                    <View style={styles.valueCard}>
                        <Text style={styles.subHeader}>Learning Outcomes</Text>
                        <View style={styles.listItem}>
                            <Ionicons name="trending-up" size={16} color={accentColor} style={styles.listIcon} />
                            <Text style={styles.listText}>Master enterprise-level architecture patterns.</Text>
                        </View>
                        <View style={styles.listItem}>
                            <Ionicons name="people" size={16} color={accentColor} style={styles.listIcon} />
                            <Text style={styles.listText}>Collaborate in agile sprints with cross-functional teams.</Text>
                        </View>

                        <View style={styles.divider} />

                        {/* Roadmap Impact */}
                        <View style={styles.roadmapBox}>
                            <Ionicons name="git-branch-outline" size={18} color="#E1BEE7" style={{ marginRight: 10 }} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.roadmapBoxTitle}>LogicQuest Progression</Text>
                                <Text style={styles.roadmapBoxSub}>Unlocks: <Text style={{ color: '#E1BEE7', fontFamily: 'Inter_600SemiBold' }}>Senior Frontend Node</Text></Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Requirements */}
                <View style={styles.sectionBlock}>
                    <Text style={styles.sectionHeader}>Requirements</Text>

                    <Text style={styles.reqSubText}>Tools Needed</Text>
                    <View style={styles.skillsRow}>
                        {['React Native', 'Figma', 'TypeScript'].map(s => (
                            <View key={s} style={styles.skillTagBadge}>
                                <Text style={styles.skillTagText}>{s}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Mentor/Supervisor Info */}
                <View style={styles.sectionBlock}>
                    <Text style={styles.sectionHeader}>Mentor Info</Text>
                    <View style={styles.mentorCard}>
                        <View style={styles.mentorAvatar}>
                            <Ionicons name="person" size={24} color="#888" />
                        </View>
                        <View style={styles.mentorInfo}>
                            <Text style={styles.mentorName}>Sarah Jenkins</Text>
                            <Text style={styles.mentorTitle}>Senior Developer at {displayIntern.company}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                                <Ionicons name="checkmark-circle" size={14} color="#4CAF50" />
                                <Text style={styles.mentorVerifiedText}>Jump Verified Mentor</Text>
                            </View>
                        </View>
                        <View style={styles.responseBadge}>
                            <Text style={styles.responseLabel}>Typical Response</Text>
                            <Text style={styles.responseText}>&lt; 48 hours</Text>
                        </View>
                    </View>
                </View>

                {/* Additional Trust Signals */}
                <View style={styles.sectionBlock}>
                    <Text style={styles.sectionHeader}>Verified Reviews</Text>
                    <View style={styles.reviewCard}>
                        <View style={styles.reviewHeader}>
                            <View style={styles.starsRow}>
                                {[1, 2, 3, 4, 5].map(i => <Ionicons key={i} name="star" size={12} color="#FFD700" style={{ marginRight: 2 }} />)}
                            </View>
                            <Text style={styles.reviewDate}>2 weeks ago</Text>
                        </View>
                        <Text style={styles.reviewBody}>
                            "Incredible learning experience. The mentorship was top-notch and I was given real responsibilities immediately."
                        </Text>
                        <Text style={styles.reviewAuthor}>– Jump Alumni (AITU)</Text>
                    </View>
                </View>

                <View style={{ height: 160 }} />
            </ScrollView>

            {/* Request Participation System */}
            <LinearGradient
                colors={['rgba(18,18,18,0)', 'rgba(18,18,18,0.95)', '#121212']}
                style={styles.footerGradient}
                pointerEvents="box-none"
            >
                <View style={styles.footerContent}>
                    {/* AI Match Reasoning */}
                    {!applicationStatus && (
                        <View style={styles.aiMatchBox}>
                            <Ionicons name="sparkles" size={16} color="#E1BEE7" style={{ marginRight: 8, marginTop: 2 }} />
                            <Text style={styles.aiMatchText}>
                                <Text style={{ fontFamily: 'Inter_700Bold', color: '#E1BEE7' }}>AI Match Rating: {displayIntern.match}% - </Text>
                                Your recent LogicQuest tasks perfectly align with this role's requirements.
                            </Text>
                        </View>
                    )}

                    {applicationStatus === 'Pending' ? (
                        <View style={styles.statusPillPending}>
                            <Ionicons name="time" size={18} color="#FFC107" style={{ marginRight: 8 }} />
                            <Text style={styles.statusPillPendingText}>Pending — Awaiting Review</Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={[styles.applyBtn, { backgroundColor: '#00C853' }]}
                            onPress={handleApply}
                            disabled={isApplying}
                        >
                            {isApplying ? (
                                <ActivityIndicator color="#121212" size="small" />
                            ) : (
                                <>
                                    <Text style={styles.applyBtnText}>Request Participation</Text>
                                    <Ionicons name="arrow-forward" size={18} color="#121212" style={{ marginLeft: 8 }} />
                                </>
                            )}
                        </TouchableOpacity>
                    )}
                </View>
                {applicationStatus === 'Pending' && (
                    <Text style={styles.toastMsg}>Your CV and Roadmap progress have been sent to {displayIntern.company}.</Text>
                )}
            </LinearGradient>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    headerNav: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        backgroundColor: 'transparent',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        marginLeft: -8,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
    },
    backText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        marginLeft: 4,
        marginRight: 8,
    },
    headerActions: {
        flexDirection: 'row',
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
    },
    iconButton: {
        padding: 8,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    heroContainer: {
        height: 320,
        justifyContent: 'flex-end',
        position: 'relative',
        backgroundColor: '#1A1A1A',
    },
    heroGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '100%',
    },
    heroContent: {
        paddingHorizontal: 20,
        paddingBottom: 24,
    },
    companyLogoBox: {
        width: 72,
        height: 72,
        borderRadius: 16,
        backgroundColor: '#2A2A2A',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        marginBottom: 16,
    },
    heroRole: {
        color: '#FFF',
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 28,
        lineHeight: 34,
        marginBottom: 8,
    },
    heroSubRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
    },
    heroCompany: {
        color: '#CCC',
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 16,
    },
    heroLocationBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    heroLocationText: {
        color: '#AAA',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        marginLeft: 4,
    },
    benefitBarContainer: {
        paddingHorizontal: 20,
        marginBottom: 32,
        marginTop: 8,
    },
    benefitBar: {
        flexDirection: 'row',
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#00C853',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    benefitChip: {
        flex: 1,
        alignItems: 'center',
    },
    benefitLabel: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        marginBottom: 4,
    },
    benefitValue: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        textAlign: 'center',
    },
    benefitDivider: {
        width: 1,
        height: 30,
        backgroundColor: '#333',
    },
    sectionBlock: {
        paddingHorizontal: 20,
        marginBottom: 32,
    },
    sectionHeader: {
        color: '#FFF',
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 18,
        marginBottom: 16,
    },
    valueCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    subHeader: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        marginBottom: 12,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    listIcon: {
        marginTop: 2,
        marginRight: 10,
    },
    listText: {
        color: '#CCC',
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        lineHeight: 20,
        flex: 1,
    },
    divider: {
        height: 1,
        backgroundColor: '#333',
        marginVertical: 16,
    },
    roadmapBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
    },
    roadmapBoxTitle: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    roadmapBoxSub: {
        color: '#AAA',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        marginTop: 4,
    },
    reqSubText: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        marginBottom: 12,
    },
    skillsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    skillTagBadge: {
        backgroundColor: '#2A2A2A',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
    },
    skillTagText: {
        color: '#E0E0E0',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    mentorCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1E1E',
        padding: 16,
        borderRadius: 16,
    },
    mentorAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
    },
    mentorInfo: {
        flex: 1,
        marginLeft: 16,
    },
    mentorName: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 15,
    },
    mentorTitle: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        marginTop: 2,
    },
    mentorVerifiedText: {
        color: '#4CAF50',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
        marginLeft: 4,
    },
    responseBadge: {
        alignItems: 'flex-end',
    },
    responseLabel: {
        color: '#666',
        fontFamily: 'Inter_400Regular',
        fontSize: 9,
        marginBottom: 2,
    },
    responseText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 11,
    },
    reviewCard: {
        backgroundColor: '#1E1E1E',
        padding: 16,
        borderRadius: 16,
    },
    reviewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    starsRow: {
        flexDirection: 'row',
    },
    reviewDate: {
        color: '#666',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
    },
    reviewBody: {
        color: '#CCC',
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        lineHeight: 22,
        fontStyle: 'italic',
        marginBottom: 12,
    },
    reviewAuthor: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    footerGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 180,
        justifyContent: 'flex-end',
    },
    footerContent: {
        paddingHorizontal: 20,
        paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    },
    aiMatchBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.2)',
    },
    aiMatchText: {
        color: '#CCC',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        lineHeight: 18,
        flex: 1,
    },
    applyBtn: {
        height: 56,
        borderRadius: 28,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#00C853',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    applyBtnText: {
        color: '#121212',
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
    },
    statusPillPending: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        height: 56,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: '#FFC107',
    },
    statusPillPendingText: {
        color: '#FFC107',
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
    },
    toastMsg: {
        position: 'absolute',
        bottom: 15,
        alignSelf: 'center',
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
    }
});
