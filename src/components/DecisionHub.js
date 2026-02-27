import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableWithoutFeedback, Animated, Dimensions, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import MaskedView from '@react-native-masked-view/masked-view';

const { width, height } = Dimensions.get('window');

export default function DecisionHub({ onSelectPractice, onSelectRoadmap }) {
    // Interaction states
    const [activeCard, setActiveCard] = useState(null);

    // Press animation scales
    const practiceScale = useRef(new Animated.Value(1)).current;
    const roadmapScale = useRef(new Animated.Value(1)).current;

    // Entrance animation states
    const laserY = useRef(new Animated.Value(0)).current;
    const laserOpacity = useRef(new Animated.Value(1)).current;
    const contentOpacity = useRef(new Animated.Value(0)).current;
    const contentScale = useRef(new Animated.Value(0.95)).current;

    // Ambient Glow pulse
    const glowPulse = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Entrance Sequence: 1.2s total conceptually
        Animated.sequence([
            // 1. Laser sweep down (600ms)
            Animated.timing(laserY, {
                toValue: height,
                duration: 600,
                useNativeDriver: true,
            }),
            // 2. Fade out laser while fading in and scaling up content
            Animated.parallel([
                Animated.timing(laserOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(contentOpacity, {
                    toValue: 1,
                    duration: 600,
                    useNativeDriver: true,
                }),
                Animated.spring(contentScale, {
                    toValue: 1,
                    friction: 8,
                    useNativeDriver: true,
                })
            ])
        ]).start(() => {
            // Once visible, trigger the infinite ambient glow
            Animated.loop(
                Animated.sequence([
                    Animated.timing(glowPulse, {
                        toValue: 1,
                        duration: 1500,
                        useNativeDriver: true,
                    }),
                    Animated.timing(glowPulse, {
                        toValue: 0,
                        duration: 1500,
                        useNativeDriver: true,
                    })
                ])
            ).start();
        });
    }, []);

    const handlePressIn = (card) => {
        setActiveCard(card);
        Animated.parallel([
            Animated.spring(card === 'practice' ? practiceScale : roadmapScale, {
                toValue: 1.05,
                useNativeDriver: true,
            }),
            Animated.timing(card === 'practice' ? roadmapScale : practiceScale, {
                toValue: 0.95,
                duration: 200,
                useNativeDriver: true,
            })
        ]).start();
    };

    const handlePressOut = () => {
        setActiveCard(null);
        Animated.parallel([
            Animated.spring(practiceScale, {
                toValue: 1,
                useNativeDriver: true,
            }),
            Animated.spring(roadmapScale, {
                toValue: 1,
                useNativeDriver: true,
            })
        ]).start();
    };

    // Interpolate glowing values between 0.2 and 0.6 opacity
    const glowOpacity = glowPulse.interpolate({
        inputRange: [0, 1],
        outputRange: [0.15, 0.4]
    });

    return (
        <SafeAreaView style={styles.container}>
            {/* The Scanning Laser Line */}
            <Animated.View style={[
                styles.laserLine,
                { opacity: laserOpacity, transform: [{ translateY: laserY }] }
            ]} />

            <Animated.ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                style={[
                    styles.scrollView,
                    { opacity: contentOpacity, transform: [{ scale: contentScale }] }
                ]}
            >
                <View style={styles.header}>
                    <MaskedView
                        style={{ height: 50, width: '100%', alignItems: 'center', justifyContent: 'center' }}
                        maskElement={
                            <View style={{ backgroundColor: 'transparent', width: '100%', alignItems: 'center' }}>
                                <Text style={styles.titleMasked}>Decision Hub</Text>
                            </View>
                        }
                    >
                        <LinearGradient
                            colors={['#FFFFFF', '#AAAAAA', '#555555', '#FFFFFF']}
                            locations={[0, 0.4, 0.6, 1]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={{ flex: 1, width: '100%' }}
                        />
                    </MaskedView>
                </View>

                {/* PRACTICE CARD WRAPPER */}
                <View style={styles.cardWrapper}>
                    {/* Ambient Glow */}
                    <Animated.View style={[styles.ambientGlow, { backgroundColor: '#4CAF50', opacity: glowOpacity }]} />

                    <TouchableWithoutFeedback
                        onPressIn={() => handlePressIn('practice')}
                        onPressOut={handlePressOut}
                        onPress={onSelectPractice}
                    >
                        <Animated.View style={[
                            styles.card,
                            { borderColor: activeCard === 'practice' ? '#4CAF50' : '#2A2A2A' },
                            { transform: [{ scale: practiceScale }], opacity: activeCard === 'roadmap' ? 0.3 : 1 }
                        ]}>
                            <LinearGradient
                                colors={['rgba(76, 175, 80, 0.15)', 'transparent']}
                                style={StyleSheet.absoluteFill}
                                borderRadius={24}
                            />
                            <View style={styles.iconContainerGreen}>
                                <Ionicons name="terminal-outline" size={48} color="#4CAF50" />
                            </View>
                            <Text style={styles.cardTitle}>Practice</Text>
                            <Text style={styles.cardDesc}>
                                Tackle real-world tasks and internships curated for your current skill level. Filter by difficulty, industry, and compensation.
                            </Text>
                            <Text style={styles.cardActionGreen}>Explore Tasks →</Text>
                        </Animated.View>
                    </TouchableWithoutFeedback>
                </View>

                {/* ROADMAP CARD WRAPPER */}
                <View style={styles.cardWrapper}>
                    {/* Ambient Glow */}
                    <Animated.View style={[styles.ambientGlow, { backgroundColor: '#9C27B0', opacity: glowOpacity }]} />

                    <TouchableWithoutFeedback
                        onPressIn={() => handlePressIn('roadmap')}
                        onPressOut={handlePressOut}
                        onPress={onSelectRoadmap}
                    >
                        <Animated.View style={[
                            styles.card,
                            { borderColor: activeCard === 'roadmap' ? '#9C27B0' : '#2A2A2A' },
                            { transform: [{ scale: roadmapScale }], opacity: activeCard === 'practice' ? 0.3 : 1 }
                        ]}>
                            <LinearGradient
                                colors={['rgba(156, 39, 176, 0.15)', 'transparent']}
                                style={StyleSheet.absoluteFill}
                                borderRadius={24}
                            />
                            <View style={styles.iconContainerPurple}>
                                <Ionicons name="map-outline" size={48} color="#9C27B0" />
                            </View>
                            <Text style={styles.cardTitle}>Career Trajectory</Text>
                            <Text style={styles.cardDesc}>
                                Follow an interactive roadmap to bridge your skill gaps. Access tailored educational modules to level up your profile.
                            </Text>
                            <Text style={styles.cardActionPurple}>View Roadmap →</Text>
                        </Animated.View>
                    </TouchableWithoutFeedback>
                </View>

                {/* Bottom padding block */}
                <View style={{ height: 40 }} />
            </Animated.ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212', // Deep Charcoal background
    },
    laserLine: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 6,
        backgroundColor: '#9C27B0',
        shadowColor: '#9C27B0',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 15,
        elevation: 10,
        zIndex: 100,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 20,
    },
    header: {
        alignItems: 'center',
        marginBottom: 30, // Standalone, no subtext
    },
    titleMasked: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 34,
        letterSpacing: 1,
        textAlign: 'center',
    },
    cardWrapper: {
        width: '100%',
        minHeight: height * 0.65, // Massive card size forcing scrolling
        marginBottom: 30,
        justifyContent: 'center', // Center card vertically within wrapper if smaller, but generally fills it
    },
    ambientGlow: {
        position: 'absolute',
        top: '10%',
        bottom: '10%',
        left: '10%',
        right: '10%',
        borderRadius: 100,
        // High spread blur approximation using huge shadow radius/elevation
        shadowColor: '#FFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 50,
        elevation: 20,
    },
    card: {
        flex: 1,
        backgroundColor: '#1A1A1A',
        borderRadius: 24,
        padding: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.7,
        shadowRadius: 20,
        elevation: 15,
        overflow: 'hidden',
    },
    iconContainerGreen: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    iconContainerPurple: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    cardTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 28,
        color: '#FFFFFF',
        marginBottom: 16,
    },
    cardDesc: {
        fontFamily: 'Inter_400Regular',
        fontSize: 16,
        color: '#A0A0A0',
        lineHeight: 26,
        textAlign: 'center',
        marginBottom: 32,
    },
    cardActionGreen: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 18,
        color: '#4CAF50',
        letterSpacing: 0.5,
    },
    cardActionPurple: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 18,
        color: '#9C27B0',
        letterSpacing: 0.5,
    }
});
