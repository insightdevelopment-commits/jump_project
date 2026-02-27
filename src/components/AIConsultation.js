import React, { useRef, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Dimensions, Animated, Easing, TextInput, ScrollView, Platform,  } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function AIConsultation({ onAnalyzePress, onStartInterview }) {
    // --- Animation Values for Staggered Reveal ---
    const headerOpacity = useRef(new Animated.Value(0)).current;
    const headerY = useRef(new Animated.Value(-20)).current;

    const titleOpacity = useRef(new Animated.Value(0)).current;
    const titleY = useRef(new Animated.Value(20)).current;

    const card1Opacity = useRef(new Animated.Value(0)).current;
    const card1Y = useRef(new Animated.Value(40)).current;

    const card2Opacity = useRef(new Animated.Value(0)).current;
    const card2Y = useRef(new Animated.Value(40)).current;

    // Run the entrance animations sequentially
    useEffect(() => {
        Animated.stagger(150, [
            Animated.parallel([
                Animated.timing(headerOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
                Animated.timing(headerY, { toValue: 0, duration: 600, useNativeDriver: true, easing: Easing.out(Easing.ease) })
            ]),
            Animated.parallel([
                Animated.timing(titleOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
                Animated.timing(titleY, { toValue: 0, duration: 600, useNativeDriver: true, easing: Easing.out(Easing.ease) })
            ]),
            Animated.parallel([
                Animated.timing(card1Opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
                Animated.timing(card1Y, { toValue: 0, duration: 600, useNativeDriver: true, easing: Easing.out(Easing.ease) })
            ]),
            Animated.parallel([
                Animated.timing(card2Opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
                Animated.timing(card2Y, { toValue: 0, duration: 600, useNativeDriver: true, easing: Easing.out(Easing.ease) })
            ]),
        ]).start();
    }, []);

    return (
        <SafeAreaView style={styles.container}>
            {/* Background Graphic Elements */}
            <View style={styles.bgGraphic1} />
            <View style={styles.bgGraphic2} />

            {/* Top Header Navigation */}
            <Animated.View style={[styles.topNav, { opacity: headerOpacity, transform: [{ translateY: headerY }] }]}>
                <Text style={styles.navLogo}>Jump</Text>
                <TouchableOpacity style={styles.profileCircle}>
                    <Text style={styles.profileInitials}>ST</Text>
                </TouchableOpacity>
            </Animated.View>

            {/* Screen Title */}
            <Animated.View style={[styles.headerSection, { opacity: titleOpacity, transform: [{ translateY: titleY }] }]}>
                <Text style={styles.dashboardTitle}>Build Your Profile</Text>
                <Text style={styles.dashboardSubtitle}>Choose how you want to securely showcase your skills and integrate your data.</Text>
            </Animated.View>

            <ScrollView contentContainerStyle={styles.cardsScroll} showsVerticalScrollIndicator={false}>

                {/* Option 1: AI Interview */}
                <Animated.View style={[styles.optionCard, { opacity: card1Opacity, transform: [{ translateY: card1Y }] }]}>
                    <LinearGradient colors={['rgba(33,150,243,0.15)', 'transparent']} style={StyleSheet.absoluteFill} borderRadius={20} />
                    <View style={styles.cardHeader}>
                        <View style={styles.iconContainerBlue}>
                            <Text style={styles.cardIcon}>🧠</Text>
                        </View>
                        <Text style={styles.cardTitle}>Proforientation</Text>
                    </View>
                    <Text style={styles.cardDesc}>
                        An adaptive 5-question chat session to seamlessly identify your soft and hard skills natively.
                    </Text>
                    <TouchableOpacity style={styles.actionButton} onPress={onStartInterview}>
                        <Text style={styles.actionButtonText}>Start Assessment</Text>
                    </TouchableOpacity>
                </Animated.View>

                {/* Option 2: Data Integration */}
                <Animated.View style={[styles.optionCard, { opacity: card2Opacity, transform: [{ translateY: card2Y }] }]}>
                    <LinearGradient colors={['rgba(156,39,176,0.15)', 'transparent']} style={StyleSheet.absoluteFill} borderRadius={20} />
                    <View style={styles.cardHeader}>
                        <View style={styles.iconContainerPurple}>
                            <Text style={styles.cardIcon}>🔗</Text>
                        </View>
                        <Text style={styles.cardTitle}>Data Integration</Text>
                    </View>
                    <Text style={styles.cardDesc}>
                        Provide links to your digital footprint and upload an existing CV for instant background analysis.
                    </Text>

                    <TouchableOpacity style={[styles.actionButton, styles.uploadButton]} onPress={onAnalyzePress}>
                        <Text style={styles.actionButtonText}>Open Data Hub</Text>
                    </TouchableOpacity>
                </Animated.View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0A0A0A', // Deep official dark mode
    },
    // --- Background Graphics ---
    bgGraphic1: {
        position: 'absolute',
        width: width * 1.2,
        height: width * 1.2,
        borderRadius: width * 0.6,
        backgroundColor: 'rgba(33, 150, 243, 0.03)',
        top: -width * 0.5,
        right: -width * 0.4,
    },
    bgGraphic2: {
        position: 'absolute',
        width: width,
        height: width,
        borderRadius: width * 0.5,
        backgroundColor: 'rgba(156, 39, 176, 0.03)',
        bottom: -width * 0.2,
        left: -width * 0.4,
    },

    // --- Typography & Layout ---
    topNav: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        marginBottom: 30,
    },
    navLogo: {
        fontFamily: 'Inter_700Bold', // Switching from Syne to Inter for an official look
        fontSize: 24,
        color: '#FFFFFF',
        letterSpacing: 1,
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

    headerSection: {
        paddingHorizontal: 24,
        marginBottom: 30,
    },
    dashboardTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 32,
        color: '#FFFFFF',
        marginBottom: 10,
        letterSpacing: -0.5,
    },
    dashboardSubtitle: {
        fontFamily: 'Inter_400Regular',
        fontSize: 15,
        color: '#A0A0A0',
        lineHeight: 22,
    },
    cardsScroll: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    optionCard: {
        backgroundColor: '#121212',
        borderRadius: 20,
        padding: 24,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#2A2A2A',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 8,
        overflow: 'hidden', // to contain linear gradient
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    iconContainerBlue: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: 'rgba(33, 150, 243, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    iconContainerPurple: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    cardIcon: {
        fontSize: 24,
    },
    cardTitle: {
        fontFamily: 'Inter_700Bold', // Official font
        fontSize: 20,
        color: '#E0E0E0',
    },
    cardDesc: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#909090',
        lineHeight: 22,
        marginBottom: 24,
    },
    actionButton: {
        backgroundColor: '#2196F3', // Primary Blue
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    uploadButton: {
        backgroundColor: '#9C27B0', // Purple
    },
    actionButtonText: {
        fontFamily: 'Inter_600SemiBold',
        color: '#FFFFFF',
        fontSize: 15,
    },
    inputGroup: {
        marginBottom: 20,
    },
    linkInput: {
        fontFamily: 'Inter_400Regular',
        backgroundColor: '#080808', // very dark for inputs to contrast card
        color: '#FFFFFF',
        height: 50,
        borderRadius: 10,
        paddingHorizontal: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#222',
        fontSize: 14,
    }
});
