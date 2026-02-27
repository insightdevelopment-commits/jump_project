import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, Alert, Platform, Modal, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';

const { width, height } = Dimensions.get('window');

// Constants
const THEME_KEY = '@jump_theme';
const LANG_KEY = '@jump_language';
const LANGUAGES = [
    { code: 'EN', name: 'English', available: true },
    { code: 'RUS', name: 'Russian', available: false },
    { code: 'KAZ', name: 'Kazakh', available: false },
];

export default function SettingsHub({ visible, onClose, onLogout }) {
    const [theme, setTheme] = useState('dark');
    const [language, setLanguage] = useState('EN');
    const [showLangDropdown, setShowLangDropdown] = useState(false);
    const [toastMsg, setToastMsg] = useState('');

    // Animations
    const slideAnim = useRef(new Animated.Value(-width)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    // Circle Mask Animation for Theme Switch
    const circleAnim = useRef(new Animated.Value(0)).current;
    const [animatingTheme, setAnimatingTheme] = useState(null);
    const toastAnim = useRef(new Animated.Value(-100)).current;

    // Colors based on theme
    const isDark = theme === 'dark';
    const bgColor = isDark ? '#121212' : '#F5F5F7';
    const textColor = isDark ? '#FFF' : '#121212';
    const cardBgColor = isDark ? '#1A1A1A' : '#FFFFFF';
    const borderColor = isDark ? '#2A2A2A' : '#E0E0E0';
    const subTextColor = isDark ? '#888' : '#666';

    useEffect(() => {
        if (visible) {
            loadSettings();
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 350,
                    easing: Easing.out(Easing.poly(3)),
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 350,
                    useNativeDriver: true,
                })
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: -width,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                })
            ]).start();
            setShowLangDropdown(false);
        }
    }, [visible]);

    const loadSettings = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem(THEME_KEY);
            const savedLang = await AsyncStorage.getItem(LANG_KEY);
            if (savedTheme) setTheme(savedTheme);
            if (savedLang) setLanguage(savedLang);
        } catch (e) {
            console.error('Error loading settings', e);
        }
    };

    const handleThemeSwitch = async (newTheme) => {
        if (newTheme === theme) return;

        // Start Circle Mask Animation
        setAnimatingTheme(newTheme);
        circleAnim.setValue(0);

        Animated.timing(circleAnim, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false, // Cannot use native driver for width/height/borderRadius
        }).start(async () => {
            setTheme(newTheme);
            setAnimatingTheme(null);
            try {
                await AsyncStorage.setItem(THEME_KEY, newTheme);
            } catch (e) {
                console.error('Error saving theme', e);
            }
        });
    };

    const handleLanguageSelect = async (lang) => {
        setShowLangDropdown(false);
        if (!lang.available) {
            showToast(`We're translating the future of work. We'll ping you when ${lang.name} is live!`);
            return;
        }
        setLanguage(lang.code);
        try {
            await AsyncStorage.setItem(LANG_KEY, lang.code);
        } catch (e) {
            console.error('Error saving language', e);
        }
    };

    const showToast = (msg) => {
        setToastMsg(msg);
        Animated.sequence([
            Animated.timing(toastAnim, { toValue: Platform.OS === 'ios' ? 50 : 20, duration: 300, useNativeDriver: true }),
            Animated.delay(2500),
            Animated.timing(toastAnim, { toValue: -100, duration: 300, useNativeDriver: true })
        ]).start();
    };

    const confirmLogout = () => {
        Alert.alert(
            "Confirm Log Out",
            "Are you sure you want to exit your session?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Log Out", style: "destructive", onPress: onLogout }
            ]
        );
    };

    // Interpolate circle mask
    const circleSize = circleAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, height * 2],
    });

    // Circle origin depends on which button was pressed
    // Rough estimation based on layout: Dark is left half, Light is right half.
    const circleLeft = animatingTheme === 'dark' ? width * 0.25 : width * 0.75;
    const circleTop = 200; // Approx Y pos of the theme switcher

    return (
        <Modal visible={visible} transparent animationType="none">
            {/* Dimming Background */}
            <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
                <TouchableOpacity style={styles.overlayTouch} onPress={onClose} activeOpacity={1} />
            </Animated.View>

            {/* Slide-in Settings Panel */}
            <Animated.View style={[
                styles.panel,
                { backgroundColor: bgColor, transform: [{ translateX: slideAnim }] }
            ]}>

                {/* Circle Mask Animation Layer */}
                {animatingTheme && (
                    <Animated.View
                        style={[
                            styles.circleMask,
                            {
                                backgroundColor: animatingTheme === 'dark' ? '#121212' : '#F5F5F7',
                                width: circleSize,
                                height: circleSize,
                                borderRadius: height,
                                top: Animated.subtract(circleTop, Animated.divide(circleSize, 2)),
                                left: Animated.subtract(circleLeft, Animated.divide(circleSize, 2)),
                            }
                        ]}
                    />
                )}

                <SafeAreaView style={{ flex: 1, zIndex: 2 }}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={28} color={textColor} />
                        </TouchableOpacity>
                        <Text style={[styles.headerTitle, { color: textColor }]}>Settings</Text>
                        <View style={{ width: 44 }} />
                    </View>

                    <Animated.ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                        {/* Section A: Appearance & Personalization */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: subTextColor }]}>Appearance & Personalization</Text>

                            <View style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}>
                                {/* Theme Switcher */}
                                <View style={styles.themeContainer}>
                                    <TouchableOpacity
                                        style={[
                                            styles.themeBtn,
                                            styles.themeDarkBtn,
                                            theme === 'dark' && styles.themeBtnActiveDark
                                        ]}
                                        onPress={() => handleThemeSwitch('dark')}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons name="moon" size={24} color={theme === 'dark' ? '#E1BEE7' : '#888'} />
                                        <Text style={[styles.themeBtnText, theme === 'dark' ? { color: '#E1BEE7' } : { color: '#888' }]}>Dark</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[
                                            styles.themeBtn,
                                            styles.themeLightBtn,
                                            theme === 'light' && styles.themeBtnActiveLight
                                        ]}
                                        onPress={() => handleThemeSwitch('light')}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons name="sunny" size={24} color={theme === 'light' ? '#333' : '#888'} />
                                        <Text style={[styles.themeBtnText, theme === 'light' ? { color: '#333' } : { color: '#888' }]}>Light</Text>
                                    </TouchableOpacity>
                                </View>
                                {theme === 'light' && (
                                    <Text style={styles.lightWarning}>
                                        <Ionicons name="warning-outline" size={12} /> Warning: May cause temporary blindness out of night owls.
                                    </Text>
                                )}

                                <View style={[styles.divider, { backgroundColor: borderColor }]} />

                                {/* Language Selector */}
                                <TouchableOpacity
                                    style={styles.listItem}
                                    onPress={() => setShowLangDropdown(!showLangDropdown)}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.listItemLeft}>
                                        <Ionicons name="language" size={20} color={textColor} />
                                        <Text style={[styles.listItemText, { color: textColor }]}>Language</Text>
                                    </View>
                                    <View style={styles.listItemRight}>
                                        <Text style={[styles.listItemValue, { color: subTextColor }]}>{language}</Text>
                                        <Ionicons name={showLangDropdown ? "chevron-up" : "chevron-down"} size={16} color={subTextColor} />
                                    </View>
                                </TouchableOpacity>

                                {/* Dropdown expansion */}
                                {showLangDropdown && (
                                    <View style={[styles.dropdownContainer, { backgroundColor: isDark ? '#222' : '#EEE' }]}>
                                        {LANGUAGES.map(lang => (
                                            <TouchableOpacity
                                                key={lang.code}
                                                style={styles.dropdownItem}
                                                onPress={() => handleLanguageSelect(lang)}
                                            >
                                                <Text style={[
                                                    styles.dropdownItemText,
                                                    { color: lang.available ? textColor : subTextColor },
                                                    language === lang.code && { fontFamily: 'Inter_700Bold' }
                                                ]}>
                                                    {lang.name} ({lang.code})
                                                </Text>
                                                {!lang.available && (
                                                    <View style={styles.soonBadge}>
                                                        <Text style={styles.soonBadgeText}>Soon</Text>
                                                    </View>
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* Section B: Content & Privacy */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: subTextColor }]}>Content & Privacy</Text>

                            <View style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}>
                                <TouchableOpacity style={styles.listItem} activeOpacity={0.7}>
                                    <View style={styles.listItemLeft}>
                                        <Ionicons name="bookmark" size={20} color={"#78909C"} />
                                        <Text style={[styles.listItemText, { color: textColor }]}>Saved Items</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={16} color={subTextColor} />
                                </TouchableOpacity>

                                <View style={[styles.divider, { backgroundColor: borderColor }]} />

                                <TouchableOpacity style={styles.listItem} activeOpacity={0.7}>
                                    <View style={styles.listItemLeft}>
                                        <Ionicons name="shield-checkmark" size={20} color={"#7B1FA2"} />
                                        <Text style={[styles.listItemText, { color: textColor }]}>Confidentiality</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={16} color={subTextColor} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Section C: Session Management */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: subTextColor }]}>Session Management</Text>

                            <View style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}>
                                <TouchableOpacity style={styles.listItem} onPress={confirmLogout} activeOpacity={0.7}>
                                    <View style={styles.listItemLeft}>
                                        <Ionicons name="log-out" size={20} color="#FF5252" />
                                        <Text style={[styles.listItemText, { color: '#FF5252', fontFamily: 'Inter_600SemiBold' }]}>Log Out</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Footer */}
                        <View style={styles.footer}>
                            <Text style={styles.footerText}>Version 1.0.4 | All data synced with Supabase.</Text>
                        </View>

                    </Animated.ScrollView>
                </SafeAreaView>

                {/* Toast Notification */}
                <Animated.View style={[styles.toastContainer, { transform: [{ translateY: toastAnim }] }]}>
                    <BlurView intensity={isDark ? 80 : 50} tint={isDark ? "dark" : "light"} style={styles.toastBlur}>
                        <Ionicons name="information-circle" size={20} color="#00C853" style={{ marginRight: 8 }} />
                        <Text style={[styles.toastText, { color: textColor }]}>{toastMsg}</Text>
                    </BlurView>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.6)',
        zIndex: 1,
    },
    overlayTouch: {
        flex: 1,
    },
    panel: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: width * 0.85,
        zIndex: 2,
        shadowColor: '#000',
        shadowOffset: { width: 5, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 10,
    },
    circleMask: {
        position: 'absolute',
        zIndex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 20,
    },
    closeBtn: {
        padding: 5,
        marginLeft: -5,
    },
    headerTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 20,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 10,
        marginLeft: 4,
    },
    card: {
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
    },
    themeContainer: {
        flexDirection: 'row',
        padding: 16,
        gap: 12,
    },
    themeBtn: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    themeDarkBtn: {
        backgroundColor: '#1E1E1E',
    },
    themeLightBtn: {
        backgroundColor: '#F0F0F0',
    },
    themeBtnActiveDark: {
        borderColor: '#7B1FA2',
        shadowColor: '#7B1FA2',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 5,
    },
    themeBtnActiveLight: {
        borderColor: '#333',
    },
    themeBtnText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        marginTop: 8,
    },
    lightWarning: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#FFA000',
        textAlign: 'center',
        marginTop: -4,
        marginBottom: 16,
        paddingHorizontal: 16,
    },
    divider: {
        height: 1,
        width: '100%',
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    listItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    listItemText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 15,
        marginLeft: 12,
    },
    listItemRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    listItemValue: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        marginRight: 8,
    },
    dropdownContainer: {
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.05)',
    },
    dropdownItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 20,
    },
    dropdownItemText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
    },
    soonBadge: {
        backgroundColor: 'rgba(0, 200, 83, 0.15)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    soonBadgeText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 10,
        color: '#00C853',
    },
    footer: {
        marginTop: 20,
        alignItems: 'center',
    },
    footerText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#666',
    },
    toastContainer: {
        position: 'absolute',
        top: 0,
        left: 20,
        right: 20,
        zIndex: 10,
    },
    toastBlur: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        overflow: 'hidden',
    },
    toastText: {
        flex: 1,
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
});
