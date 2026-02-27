import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LineChart } from 'react-native-chart-kit';
import { Platform, ActivityIndicator } from 'react-native';
import { supabase } from '../services/supabaseClient';

const screenWidth = Dimensions.get('window').width;
const CARD_WIDTH = screenWidth * 0.6;
const CARD_MARGIN = 20;
const SNAP_INTERVAL = CARD_WIDTH + CARD_MARGIN;

// Custom Radar Chart with Two Datasets (Ideal vs User)
import Svg, { Polygon, Line, Text as SvgText, Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

const RadarChart = ({ data }) => {
    const size = screenWidth - 80;
    const center = size / 2;
    const radius = center - 40;
    const angleStep = (Math.PI * 2) / data.length;

    // Background Grid
    const levels = 5;
    const gridPolygons = [];
    for (let level = 1; level <= levels; level++) {
        const r = (radius / levels) * level;
        let points = [];
        for (let i = 0; i < data.length; i++) {
            const x = center + r * Math.sin(i * angleStep);
            const y = center - r * Math.cos(i * angleStep);
            points.push(`${x},${y}`);
        }
        gridPolygons.push(points.join(" "));
    }

    // Two Datasets: Ideal Match (Requirements) vs Actual Match (User)
    const idealPoints = [];
    const userPoints = [];
    const labels = [];

    for (let i = 0; i < data.length; i++) {
        const item = data[i];

        // Ideal polygon
        const idealVal = Math.max(0, Math.min(100, item.ideal || 80)); // default 80 if not provided
        const idealR = (radius * idealVal) / 100;
        const ix = center + idealR * Math.sin(i * angleStep);
        const iy = center - idealR * Math.cos(i * angleStep);
        idealPoints.push(`${ix},${iy}`);

        // User polygon
        const userVal = Math.max(0, Math.min(100, item.match));
        const userR = (radius * userVal) / 100;
        const ux = center + userR * Math.sin(i * angleStep);
        const uy = center - userR * Math.cos(i * angleStep);
        userPoints.push(`${ux},${uy}`);

        // Label Position
        const labelR = radius + 25;
        const lx = center + labelR * Math.sin(i * angleStep);
        const ly = center - labelR * Math.cos(i * angleStep);
        labels.push(
            <SvgText
                key={`label-${i}`}
                x={lx}
                y={ly}
                fill="#E0E0E0"
                fontSize="12"
                textAnchor="middle"
                alignmentBaseline="middle"
                fontFamily="Inter_600SemiBold"
            >
                {item.name}
            </SvgText>
        );
    }

    return (
        <View style={{ alignItems: 'center', marginVertical: 10 }}>
            <View style={styles.radarLegend}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: 'rgba(255,255,255,0.4)', borderWidth: 1, borderColor: '#888', borderStyle: 'dashed' }]} />
                    <Text style={styles.legendText}>Ideal Candidate</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: '#9C27B0' }]} />
                    <Text style={styles.legendText}>You</Text>
                </View>
            </View>
            <Svg width={size} height={size}>
                {gridPolygons.map((points, idx) => (
                    <Polygon key={`grid-${idx}`} points={points} stroke="rgba(255,255,255,0.05)" strokeWidth="1" fill="none" />
                ))}
                {data.map((_, i) => {
                    const x = center + radius * Math.sin(i * angleStep);
                    const y = center - radius * Math.cos(i * angleStep);
                    return <Line key={`axis-${i}`} x1={center} y1={center} x2={x} y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />;
                })}

                {/* Ideal Candidate Polygon */}
                <Polygon points={idealPoints.join(" ")} stroke="#888" strokeWidth="1.5" strokeDasharray="4, 4" fill="rgba(255,255,255,0.05)" />

                {/* User Match Polygon */}
                <Polygon points={userPoints.join(" ")} fill="rgba(156, 39, 176, 0.45)" stroke="#9C27B0" strokeWidth="2" />

                {userPoints.map((pt, i) => {
                    const [x, y] = pt.split(',');
                    return <Circle key={`dot-${i}`} cx={x} cy={y} r="4" fill="#E040FB" />;
                })}
                {labels}
            </Svg>
        </View>
    );
};

// Fallback roles data with new Segmented Analytics requirements
const FALLBACK_ROLES = [
    {
        id: '1',
        title: 'Fullstack Developer',
        icon: '💻',
        score: 85,
        skills: [
            { name: 'JavaScript', match: 90, ideal: 95 },
            { name: 'React', match: 85, ideal: 90 },
            { name: 'Node.js', match: 75, ideal: 85 },
            { name: 'Databases', match: 80, ideal: 75 },
            { name: 'API Design', match: 95, ideal: 90 },
            { name: 'Docker', match: 30, ideal: 85 } // Deliberate weakness
        ],
        marketRelevance: [
            { year: '24', value: 70 },
            { year: '25', value: 75 },
            { year: '26', value: 82 },
            { year: '27', value: 85 },
            { year: '28', value: 88 }
        ],
        averageSalary: '$110k - $140k',
        competencies: ['Systems Thinking', 'Agile', 'Code Review', 'Debugging'],
        analytics: {
            weaknesses: [
                'Lack of containerization (Docker/K8s) experience.',
                'Occasional friction when switching contexts across the stack.',
                'Limited proven history architecting AWS cloud networks.'
            ],
            improvements: [
                'Complete the "Cloud Fundamentals & Containerization" module',
                'Build a full-stack project using Docker Compose',
                'Earn an AWS Developer Associate Certification'
            ],
            future: 'Estimated salary bracket ($110k - $140k). High trajectory with moderate AI risk.'
        }
    },
    {
        id: '2',
        title: 'Backend Developer',
        icon: '⚙️',
        score: 92,
        skills: [
            { name: 'Architecture', match: 85, ideal: 90 },
            { name: 'Databases', match: 95, ideal: 90 },
            { name: 'Security', match: 80, ideal: 85 },
            { name: 'Algorithms', match: 90, ideal: 80 },
            { name: 'Go/Python', match: 85, ideal: 85 },
            { name: 'Message Queues', match: 50, ideal: 80 }
        ],
        marketRelevance: [
            { year: '24', value: 80 },
            { year: '25', value: 82 },
            { year: '26', value: 85 },
            { year: '27', value: 88 },
            { year: '28', value: 92 }
        ],
        averageSalary: '$120k - $150k',
        competencies: ['Scalability', 'Microservices', 'Performance Tuning', 'Cloud APIs'],
        analytics: {
            weaknesses: [
                'Tendency to over-engineer monolithic solutions.',
                'Missing event-driven architecture experience (Kafka/RabbitMQ).'
            ],
            improvements: [
                'Adopt asynchronous design patterns',
                'Implement a Kafka message queue in a side project',
                'Study CQRS and Event Sourcing patterns'
            ],
            future: 'Estimated salary bracket ($120k - $150k). Critical role growth alongside AI infrastructure demands. Low AI risk.'
        }
    },
    {
        id: '3',
        title: 'DevOps Engineer',
        icon: '🚀',
        score: 78,
        skills: [
            { name: 'CI/CD', match: 85, ideal: 95 },
            { name: 'Cloud (AWS/GCP)', match: 70, ideal: 90 },
            { name: 'Linux', match: 90, ideal: 85 },
            { name: 'Scripting', match: 80, ideal: 85 },
            { name: 'Monitoring', match: 45, ideal: 80 }
        ],
        marketRelevance: [
            { year: '24', value: 75 },
            { year: '25', value: 80 },
            { year: '26', value: 88 },
            { year: '27', value: 92 },
            { year: '28', value: 96 }
        ],
        averageSalary: '$130k - $160k',
        competencies: ['Automation', 'Infrastructure as Code', 'Reliability', 'Security'],
        analytics: {
            weaknesses: [
                'Gap in advanced cloud networking and Terraform setup.',
                'Observability practices (Datadog/Prometheus) need tightening.'
            ],
            improvements: [
                'Complete the "Terraform Mastery" pathway',
                'Set up Prometheus/Grafana in a home lab',
                'Implement a multi-environment CI/CD pipeline'
            ],
            future: 'Estimated salary bracket ($130k - $160k). Unprecedented demand layout. Very Low AI risk.'
        }
    }
];

export default function CompatibilityScreen({ results, onBack, onContinue }) {
    const [rolesData, setRolesData] = useState(results?.roles?.length > 0 ? results.roles : FALLBACK_ROLES);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const fetchSavedAssessment = async () => {
            if (results?.roles?.length > 0) return; // Prop takes precedence

            setIsLoading(true);
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) {
                    setRolesData(FALLBACK_ROLES);
                    return;
                }

                // Read from student_analysis table (populated by the analyze-user Edge Function)
                const { data, error } = await supabase
                    .from('student_analysis')
                    .select('future_projections, strengths, weaknesses, market_relevance_score')
                    .eq('student_id', user.id)
                    .maybeSingle();

                if (data && data.future_projections?.roles?.length > 0) {
                    console.log('[CompatibilityScreen] Loaded AI roles from student_analysis');
                    setRolesData(data.future_projections.roles);
                } else {
                    console.log('[CompatibilityScreen] No AI roles found, using fallback');
                    setRolesData(FALLBACK_ROLES);
                }
            } catch (err) {
                console.error("Error fetching saved assessment:", err);
                setRolesData(FALLBACK_ROLES);
            } finally {
                setIsLoading(false);
            }
        };

        fetchSavedAssessment();
    }, [results]);

    const [activeIndex, setActiveIndex] = useState(0);
    const scrollX = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(0)).current;

    // Observer Pattern States
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const [displayRole, setDisplayRole] = useState(rolesData[0]);
    const [animatedScore, setAnimatedScore] = useState(rolesData[0]?.score || 0);

    // Initial sync & Observer for Data Changes
    useEffect(() => {
        const nextRole = rolesData[activeIndex] || rolesData[0];
        if (!nextRole) return;

        // 300ms Cross-fade Animation (150ms out, 150ms in)
        Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
            setDisplayRole(nextRole);

            Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }).start();

            // Count Up Animation for numerical properties
            let tempScore = 0;
            const targetScore = nextRole.score || 0;
            const stepValue = Math.ceil(targetScore / 30) || 1;
            const countInterval = setInterval(() => {
                tempScore += stepValue;
                if (tempScore >= targetScore) {
                    tempScore = targetScore;
                    clearInterval(countInterval);
                }
                setAnimatedScore(tempScore);
            }, 10);
        });
    }, [activeIndex, rolesData]);

    const activeRole = displayRole || rolesData[0];

    const triggerDataPulse = () => {
        pulseAnim.setValue(0);
        Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 0, duration: 400, useNativeDriver: true })
        ]).start();
    };

    const handleMomentumScrollEnd = (event) => {
        const position = event.nativeEvent.contentOffset.x;
        const index = Math.round(position / SNAP_INTERVAL);
        const safeIndex = Math.max(0, Math.min(index, rolesData.length - 1));

        if (safeIndex !== activeIndex) {
            setActiveIndex(safeIndex);
            triggerDataPulse();
        }
    };

    const handleScroll = Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: false }
    );

    const chartConfig = {
        backgroundGradientFrom: "#121212",
        backgroundGradientTo: "#121212",
        color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(224, 224, 224, ${opacity})`,
        strokeWidth: 2,
        barPercentage: 0.5,
        useShadowColorFromDataset: false,
        propsForDots: { r: "4", strokeWidth: "2", stroke: "#4CAF50" }
    };

    const hasMarketData = activeRole.marketRelevance && activeRole.marketRelevance.length > 0;
    const marketData = {
        labels: hasMarketData ? activeRole.marketRelevance.map(d => d.year) : ["24", "25", "26", "27", "28"],
        datasets: [{
            data: hasMarketData ? activeRole.marketRelevance.map(d => d.value) : [0, 0, 0, 0, 0],
            color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
            strokeWidth: 2
        }],
        legend: ["Relevance Forecast"]
    };

    return (
        <View style={styles.container}>
            {isLoading && (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(18,18,18,0.8)', zIndex: 100, justifyContent: 'center', alignItems: 'center' }]}>
                    <ActivityIndicator size="large" color="#9C27B0" />
                </View>
            )}
            {/* Background Data Pulse overlay */}
            <Animated.View style={[
                StyleSheet.absoluteFill,
                {
                    backgroundColor: 'rgba(156, 39, 176, 0.08)',
                    opacity: pulseAnim,
                    zIndex: 0
                }
            ]} pointerEvents="none" />

            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Text style={styles.backButtonText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Compatibility Hub</Text>
                <View style={{ width: 60 }} />
            </View>

            {/* ROLE DISCOVERY CAROUSEL */}
            <View style={styles.carouselContainer}>
                <Animated.FlatList
                    data={rolesData}
                    keyExtractor={(item) => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    decelerationRate="fast"
                    snapToInterval={SNAP_INTERVAL}
                    contentContainerStyle={{
                        paddingHorizontal: (screenWidth - CARD_WIDTH) / 2,
                        paddingVertical: 20,
                    }}
                    onScroll={handleScroll}
                    onMomentumScrollEnd={handleMomentumScrollEnd}
                    scrollEventThrottle={16}
                    renderItem={({ item, index }) => {
                        const inputRange = [
                            (index - 1) * SNAP_INTERVAL,
                            index * SNAP_INTERVAL,
                            (index + 1) * SNAP_INTERVAL,
                        ];

                        const scale = scrollX.interpolate({
                            inputRange, outputRange: [0.95, 1.1, 0.95], extrapolate: 'clamp',
                        });

                        const opacity = scrollX.interpolate({
                            inputRange, outputRange: [0.6, 1, 0.6], extrapolate: 'clamp',
                        });

                        const borderColor = scrollX.interpolate({
                            inputRange, outputRange: ['#444444', '#7B1FA2', '#444444'], extrapolate: 'clamp',
                        });

                        const shadowRadius = scrollX.interpolate({
                            inputRange, outputRange: [0, 15, 0], extrapolate: 'clamp',
                        });

                        return (
                            <Animated.View
                                style={[
                                    styles.roleCard,
                                    {
                                        transform: [{ scale }],
                                        opacity,
                                        borderColor,
                                        shadowRadius,
                                        shadowColor: '#7B1FA2',
                                        shadowOpacity: 0.6,
                                        shadowOffset: { width: 0, height: 0 },
                                    }
                                ]}
                            >
                                <Text style={styles.roleIcon}>{item.icon}</Text>
                                <Text style={styles.roleTitle} numberOfLines={2}>{item.title}</Text>
                            </Animated.View>
                        );
                    }}
                />
            </View>

            <Animated.ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                style={{ opacity: fadeAnim }}
            >

                <View style={styles.scoreRow}>
                    <View style={styles.scoreCard}>
                        <Text style={styles.scoreLabel}>Match Score</Text>
                        <Text style={styles.scoreValue}>{animatedScore}%</Text>
                    </View>
                    <View style={styles.salaryCard}>
                        <Text style={styles.scoreLabel}>Avg. Salary</Text>
                        <Text style={styles.salaryValue}>{activeRole.averageSalary}</Text>
                    </View>
                </View>

                {/* SKILLS RADAR CHART */}
                {activeRole.skills && activeRole.skills.length >= 3 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Skill Match</Text>
                        <RadarChart data={activeRole.skills} />
                    </View>
                )}

                {/* HIGH-CONTRAST SEGMENTED ANALYTICS */}
                <View style={styles.analyticsWrapper}>
                    <Text style={styles.analyticsHeaderTitle}>Analytics</Text>

                    <LinearGradient colors={['rgba(156,39,176,0.8)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.sectionDivider} />

                    {/* A. Your Weaknesses */}
                    <View style={[styles.analyticsCard, { borderLeftColor: '#F44336' }]}>
                        <Text style={[styles.analyticsSubHeader, { color: '#F44336' }]}>Your Weaknesses</Text>
                        {Array.isArray(activeRole.analytics?.weaknesses) ? (
                            activeRole.analytics.weaknesses.map((weakness, i) => (
                                <Text key={i} style={styles.analyticsBullet}>• {weakness}</Text>
                            ))
                        ) : (
                            <Text style={styles.analyticsText}>No exact weaknesses found.</Text>
                        )}
                    </View>

                    {/* B. How to Improve */}
                    <View style={[styles.analyticsCard, { borderLeftColor: '#9C27B0' }]}>
                        <Text style={[styles.analyticsSubHeader, { color: '#9C27B0' }]}>How to Improve</Text>
                        {Array.isArray(activeRole.analytics?.improvements) ? (
                            activeRole.analytics.improvements.map((improvement, i) => (
                                <Text key={i} style={styles.analyticsBullet}>• {improvement}</Text>
                            ))
                        ) : (
                            <Text style={styles.analyticsText}>No exact steps found.</Text>
                        )}

                        <TouchableOpacity style={styles.roadmapButton}>
                            <Text style={styles.roadmapButtonText}>+ Add to Roadmap</Text>
                        </TouchableOpacity>
                    </View>

                    {/* C. Your Future */}
                    <View style={[styles.analyticsCard, { borderLeftColor: '#00C853' }]}>
                        <Text style={[styles.analyticsSubHeader, { color: '#00C853' }]}>Your Future</Text>
                        <Text style={styles.metricsText}>
                            {activeRole.analytics?.future}
                        </Text>
                    </View>

                    {/* D. Digital Footprint Impact */}
                    <View style={styles.glassCard}>
                        <Text style={[styles.analyticsSubHeader, { color: '#E0E0E0' }]}>Digital Footprint Impact</Text>
                        <Text style={styles.analyticsText}>{activeRole.analytics?.digitalFootprint}</Text>
                    </View>
                </View>

                <LinearGradient colors={['rgba(156,39,176,0.8)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.sectionDivider} />

                {/* MARKET RELEVANCE CHART */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Market Relevance</Text>
                    {hasMarketData ? (
                        <View style={styles.chartWrapper}>
                            <LineChart
                                data={marketData}
                                width={screenWidth - 40}
                                height={200}
                                chartConfig={chartConfig}
                                bezier
                                style={{ marginVertical: 8, borderRadius: 16 }}
                            />
                        </View>
                    ) : (
                        <Text style={styles.noDataText}>Market data unavailable.</Text>
                    )}
                </View>

                {/* CONTINUE BUTTON */}
                <TouchableOpacity style={styles.continueButton} onPress={onContinue} activeOpacity={0.8}>
                    <LinearGradient
                        colors={['#2196F3', '#1976D2']}
                        style={styles.continueButtonGradient}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    >
                        <Text style={styles.continueButtonText}>Open Full Roadmap</Text>
                    </LinearGradient>
                </TouchableOpacity>

            </Animated.ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 50 : 30, paddingBottom: 15,
        backgroundColor: '#1E1E1E', borderBottomWidth: 1, borderBottomColor: '#333', zIndex: 10,
    },
    headerTitle: { color: '#FFF', fontFamily: 'Inter_700Bold', fontSize: 18 },
    backButton: { padding: 10, marginLeft: -10 },
    backButtonText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: '#9C27B0' },
    carouselContainer: {
        height: 160, backgroundColor: '#121212', borderBottomWidth: 1, borderBottomColor: '#222', zIndex: 2,
    },
    roleCard: {
        width: CARD_WIDTH, height: 100, marginHorizontal: CARD_MARGIN / 2,
        backgroundColor: '#1E1E1E', borderRadius: 16, borderWidth: 2,
        alignItems: 'center', justifyContent: 'center', padding: 15,
    },
    roleIcon: { fontSize: 32, marginBottom: 8 },
    roleTitle: { color: '#FFF', fontFamily: 'Inter_700Bold', fontSize: 14, textAlign: 'center' },
    scrollContent: { padding: 20, paddingBottom: 60 },
    scoreRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
    scoreCard: {
        flex: 1, backgroundColor: 'rgba(156, 39, 176, 0.1)', borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)', borderRadius: 16, padding: 16, alignItems: 'center', marginRight: 10,
    },
    salaryCard: {
        flex: 1, backgroundColor: 'rgba(76, 175, 80, 0.1)', borderWidth: 1,
        borderColor: 'rgba(76, 175, 80, 0.3)', borderRadius: 16, padding: 16, alignItems: 'center', marginLeft: 10,
    },
    scoreLabel: { color: '#E0E0E0', fontFamily: 'Inter_400Regular', fontSize: 12, marginBottom: 8, textTransform: 'uppercase' },
    scoreValue: { color: '#9C27B0', fontFamily: 'Syne_800ExtraBold', fontSize: 32 },
    salaryValue: { color: '#4CAF50', fontFamily: 'Syne_800ExtraBold', fontSize: 22, marginTop: 5 },
    section: { marginBottom: 30 },
    sectionTitle: { color: '#FFF', fontFamily: 'Inter_700Bold', fontSize: 18, marginBottom: 16 },
    chartWrapper: { alignItems: 'center' },
    radarLegend: { flexDirection: 'row', justifyContent: 'center', marginBottom: 15 },
    legendItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 15 },
    legendColor: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
    legendText: { color: '#A0A0A0', fontFamily: 'Inter_400Regular', fontSize: 12 },

    analyticsWrapper: { marginBottom: 30 },
    analyticsHeaderTitle: {
        color: '#FFF', fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 26, letterSpacing: 2, marginBottom: 10, textTransform: 'uppercase'
    },
    sectionDivider: { height: 1, width: '100%', marginBottom: 20 },
    analyticsCard: {
        backgroundColor: '#1A1A1A', borderRadius: 12, padding: 16,
        borderLeftWidth: 4, marginBottom: 16,
    },
    glassCard: {
        backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 16,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginBottom: 16,
    },
    analyticsSubHeader: { fontFamily: 'Inter_700Bold', fontSize: 16, marginBottom: 10 },
    analyticsText: { color: '#B0B0B0', fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 22 },
    analyticsBullet: { color: '#CFCFCF', fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 22, marginBottom: 6, paddingLeft: 5 },
    metricsText: { color: '#E0E0E0', fontFamily: 'Inter_400Regular', fontSize: 14, marginBottom: 8, lineHeight: 20 },
    metricsLabel: { fontFamily: 'Inter_700Bold', color: '#FFF' },
    roadmapButton: {
        marginTop: 15, backgroundColor: 'rgba(156, 39, 176, 0.15)', borderWidth: 1, borderColor: '#9C27B0',
        borderRadius: 8, paddingVertical: 10, alignItems: 'center'
    },
    roadmapButtonText: { color: '#E040FB', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    continueButton: { marginTop: 10, borderRadius: 12, overflow: 'hidden' },
    continueButtonGradient: { paddingVertical: 18, alignItems: 'center' },
    continueButtonText: { color: '#FFF', fontFamily: 'Inter_700Bold', fontSize: 16, letterSpacing: 0.5 }
});
