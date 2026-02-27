import React, { useRef, useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Dimensions, Animated, Image, Platform,  } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Gyroscope } from 'expo-sensors';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.8;
const CARD_MARGIN = (width - CARD_WIDTH) / 2;

const roles = [
    {
        id: 'Student',
        title: 'Student',
        color: '#2196F3', // Primary Blue
        image: require('../../assets/images/student_3d.png'),
        description: 'Exclusive .edu discounts, connect with peers, and access campus groups.',
    },
    {
        id: 'Employer',
        title: 'Employer',
        color: '#4CAF50', // Primary Green
        image: require('../../assets/images/employer_3d.png'),
        description: 'Recruit top student talent, list internships, and build your brand.',
    }
];

export default function RoleSelection({ onSelectRole }) {
    const scrollX = useRef(new Animated.Value(0)).current;
    const [activeRole, setActiveRole] = useState(roles[0].id);

    // Quick Gyro-Parallax approach
    const [gyroData, setGyroData] = useState({ x: 0, y: 0 });
    const gyroRef = useRef({ x: 0, y: 0 });

    useEffect(() => {
        let subscription;
        if (Platform.OS !== 'web') {
            Gyroscope.setUpdateInterval(50);
            subscription = Gyroscope.addListener(gyroData => {
                // Small smoothing logic
                gyroRef.current = {
                    x: gyroRef.current.x * 0.9 + gyroData.y * 0.1, // mapped for landscape tilting
                    y: gyroRef.current.y * 0.9 + gyroData.x * 0.1,
                };
                setGyroData({ x: gyroRef.current.x, y: gyroRef.current.y });
            });
        }

        return () => subscription && subscription.remove();
    }, []);

    const handleScroll = Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: false }
    );

    const handleMomentumScrollEnd = (event) => {
        const position = event.nativeEvent.contentOffset.x;
        const index = Math.round(position / width);
        setActiveRole(roles[index]?.id || 'Student');
    };

    // Gyro transforms for background
    const bgTranslateX = -(gyroData.x * 150); // Multiply for intensity
    const bgTranslateY = gyroData.y * 150;

    return (
        <SafeAreaView style={styles.container}>

            {/* Background with Gyroscope motion */}
            <Animated.View style={[StyleSheet.absoluteFill, {
                transform: [{ translateX: bgTranslateX }, { translateY: bgTranslateY }],
                width: width * 1.5,
                height: '150%',
                top: '-25%', left: '-25%'
            }]}>
                <LinearGradient
                    colors={['#1e1e1e', '#121212', '#0a0a0a']}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                />
                {/* You can add absolute positioned circle images here as "floating particles" for deeper effect */}
                <View style={styles.particleOne} />
                <View style={styles.particleTwo} />
            </Animated.View>

            <View style={styles.headerContainer}>
                <Text style={styles.headerText}>Choose Your Path</Text>
            </View>

            <View style={styles.carouselContainer}>
                <Animated.ScrollView
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handleScroll}
                    onMomentumScrollEnd={handleMomentumScrollEnd}
                    scrollEventThrottle={16}
                    contentContainerStyle={{ alignItems: 'center' }}
                    snapToInterval={width}
                    decelerationRate={Platform.OS === 'ios' ? 'fast' : 0.9}
                >
                    {roles.map((role, index) => {
                        const inputRange = [
                            (index - 1) * width,
                            index * width,
                            (index + 1) * width,
                        ];

                        // Parallax translation for card
                        const translateY = scrollX.interpolate({
                            inputRange,
                            outputRange: [50, 0, 50],
                            extrapolate: 'clamp',
                        });

                        // Image parallax
                        const imageTranslateX = scrollX.interpolate({
                            inputRange,
                            outputRange: [150, 0, -150],
                            extrapolate: 'clamp',
                        });

                        const scale = scrollX.interpolate({
                            inputRange,
                            outputRange: [0.8, 1, 0.8],
                            extrapolate: 'clamp',
                        });

                        return (
                            <View key={role.id} style={[styles.cardWrapper, { width }]}>
                                <Animated.View style={[
                                    styles.card,
                                    {
                                        backgroundColor: 'rgba(30, 30, 30, 0.65)',
                                        borderColor: role.color,
                                        transform: [{ translateY }, { scale }]
                                    }
                                ]}>

                                    <Animated.Image
                                        source={role.image}
                                        style={[styles.floatingImage, { transform: [{ translateX: imageTranslateX }] }]}
                                        resizeMode="contain"
                                    />

                                    <View style={styles.textContainer}>
                                        <Text style={[styles.cardTitle, { color: role.color, textShadowColor: role.color }]}>{role.title}</Text>
                                        <Text style={styles.cardDescription}>{role.description}</Text>
                                    </View>

                                </Animated.View>
                            </View>
                        );
                    })}
                </Animated.ScrollView>
            </View>

            <View style={styles.paginationContainer}>
                {roles.map((role, index) => {
                    const opacity = scrollX.interpolate({
                        inputRange: [(index - 1) * width, index * width, (index + 1) * width],
                        outputRange: [0.3, 1, 0.3],
                        extrapolate: 'clamp',
                    });
                    const dotWidth = scrollX.interpolate({
                        inputRange: [(index - 1) * width, index * width, (index + 1) * width],
                        outputRange: [8, 20, 8],
                        extrapolate: 'clamp',
                    });
                    return (
                        <Animated.View
                            key={index}
                            style={[
                                styles.dot,
                                { opacity, width: dotWidth, backgroundColor: role.color }
                            ]}
                        />
                    );
                })}
            </View>

            <View style={styles.bottomContainer}>
                <TouchableOpacity
                    style={[
                        styles.selectRoleButton,
                        { backgroundColor: activeRole === 'Student' ? '#2196F3' : '#4CAF50' }
                    ]}
                    onPress={() => onSelectRole(activeRole)}
                >
                    <Text style={styles.selectRoleButtonText}>
                        Continue as {activeRole}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
        overflow: 'hidden'
    },
    particleOne: {
        position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(33, 150, 243, 0.05)', top: '20%', left: '10%', blurRadius: 40
    },
    particleTwo: {
        position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(76, 175, 80, 0.05)', bottom: '20%', right: '5%', blurRadius: 40
    },
    headerContainer: {
        alignItems: 'center',
        marginTop: Platform.OS === 'ios' ? 80 : 100,
        marginBottom: 20,
        zIndex: 2,
    },
    headerText: {
        fontFamily: 'Syne_700Bold',
        fontSize: 28,
        color: '#FFFFFF',
        letterSpacing: 2.5,
    },
    carouselContainer: {
        flex: 1,
        justifyContent: 'center',
        zIndex: 2,
    },
    cardWrapper: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        width: CARD_WIDTH,
        height: 440,
        borderRadius: 24,
        borderWidth: 1,
        padding: 20,
        justifyContent: 'flex-start',
        alignItems: 'center',
        // Glassmorphic feeling
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 15,
    },
    floatingImage: {
        width: CARD_WIDTH * 0.8,
        height: CARD_WIDTH * 0.8,
        marginTop: 10,
        // Add extra shadow to make it pop like a 3d model
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.8,
        shadowRadius: 15,
    },
    textContainer: {
        alignItems: 'center',
        position: 'absolute',
        bottom: 40,
        paddingHorizontal: 20,
    },
    cardTitle: {
        fontFamily: 'Syne_700Bold',
        fontSize: 32,
        marginBottom: 10,
        letterSpacing: 1.5,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 8,
    },
    cardDescription: {
        fontFamily: 'Inter_400Regular',
        fontSize: 15,
        color: '#D0D0D0',
        textAlign: 'center',
        lineHeight: 22,
    },
    paginationContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 40,
        zIndex: 2,
    },
    dot: {
        height: 8,
        borderRadius: 4,
        marginHorizontal: 5,
    },
    bottomContainer: {
        paddingHorizontal: CARD_MARGIN,
        paddingBottom: Platform.OS === 'ios' ? 40 : 30,
        zIndex: 2,
    },
    selectRoleButton: {
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
    selectRoleButtonText: {
        fontFamily: 'Inter_700Bold',
        color: '#FFFFFF',
        fontSize: 18,
        letterSpacing: 0.5,
    },
});
