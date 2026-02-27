import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Animated, Keyboard, Platform, Dimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabaseClient';

const { width } = Dimensions.get('window');

// --- Static Data (for non-DB categories) ---
const CATEGORIES = [
    { id: 'c1', title: 'Engineering', icon: 'code-slash' },
    { id: 'c2', title: 'Design', icon: 'color-palette' },
    { id: 'c3', title: 'Marketing', icon: 'megaphone' },
    { id: 'c4', title: 'Analytics', icon: 'pie-chart' },
    { id: 'c5', title: 'Product', icon: 'cube' },
    { id: 'c6', title: 'Legal', icon: 'document-text' }
];

const TRENDING = [
    'React Native Internships',
    'Python Data Scraping',
    'Figma Landing Pages',
    'SMM Strategy',
    'Legal Research'
];

const FILTER_TYPES = ['All', 'Talent', 'Tasks', 'Internships'];

export default function Search({ onNavigateToHome, onNavigateToPractice, onNavigateToNotifications, onNavigateToProfile }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [isFocused, setIsFocused] = useState(false);
    const [recentSearches, setRecentSearches] = useState([]);
    const [talentResults, setTalentResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    // Active State
    const [activeFilter, setActiveFilter] = useState('All');

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const focusAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        loadHistory();
        Animated.stagger(100, [
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
            })
        ]).start();
    }, []);

    useEffect(() => {
        Animated.timing(focusAnim, {
            toValue: isFocused ? 1 : 0,
            duration: 150,
            useNativeDriver: false,
        }).start();
    }, [isFocused]);

    // Search whenever query or filter changes
    useEffect(() => {
        if (searchQuery.trim().length > 0) {
            const debounce = setTimeout(() => {
                performSearch(searchQuery.trim());
            }, 300);
            return () => clearTimeout(debounce);
        } else {
            setTalentResults([]);
        }
    }, [searchQuery, activeFilter]);

    // ── Supabase: Load search history ──
    const loadHistory = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase
                .from('search_history')
                .select('id, query, created_at')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(10);

            if (!error && data) {
                setRecentSearches(data.map(d => ({ id: d.id, text: d.query, isPinned: false })));
            }
        } catch (e) {
            console.warn("Failed to load search history", e);
        }
    };

    // ── Supabase: Save a search ──
    const saveSearch = async (query) => {
        if (!query.trim()) return;
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            await supabase.from('search_history').insert({
                user_id: user.id,
                query: query.trim(),
            });

            // Append to local state immediately
            setRecentSearches((prev) => {
                const exists = prev.find(s => s.text.toLowerCase() === query.toLowerCase());
                if (exists) return prev;
                return [{ id: Date.now().toString(), text: query.trim(), isPinned: false }, ...prev].slice(0, 10);
            });
        } catch (e) {
            console.warn("Failed to save search", e);
        }
    };

    // ── Supabase: Clear search history via RPC ──
    const clearHistory = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            await supabase.rpc('clear_search_history', { target_user_id: user.id });
            setRecentSearches([]);
        } catch (e) {
            console.warn("Failed to clear history", e);
        }
    };

    // ── Supabase: Search talent from student_full_view ──
    const performSearch = async (query) => {
        if (activeFilter !== 'All' && activeFilter !== 'Talent') {
            setTalentResults([]);
            return;
        }

        setIsSearching(true);
        try {
            // Search by username, full_name, university, or location_tag
            const { data, error } = await supabase
                .from('student_full_view')
                .select('id, username, full_name, avatar_url, university, location_tag, jumpcoins_balance, current_rank, strengths, market_relevance_score')
                .or(`username.ilike.%${query}%,full_name.ilike.%${query}%,university.ilike.%${query}%,location_tag.ilike.%${query}%`)
                .order('jumpcoins_balance', { ascending: false })
                .limit(20);

            if (!error && data) {
                setTalentResults(data);
            }
        } catch (err) {
            console.error('Search error:', err);
        } finally {
            setIsSearching(false);
        }
    };

    const handleSearchSubmit = () => {
        saveSearch(searchQuery);
        Keyboard.dismiss();
    };

    const renderHighlight = (text, query) => {
        if (!query || !text) return <Text style={styles.resultTitle}>{text || ''}</Text>;
        const parts = text.split(new RegExp(`(${query})`, 'gi'));
        return (
            <Text style={styles.resultTitle}>
                {parts.map((part, i) =>
                    part.toLowerCase() === query.toLowerCase()
                        ? <Text key={i} style={{ color: '#00C853', fontFamily: 'Inter_700Bold' }}>{part}</Text>
                        : part
                )}
            </Text>
        );
    };

    const borderColor = focusAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#2A2A2A', '#7B1FA2']
    });

    const hasQuery = searchQuery.trim().length > 0;

    // Render a talent card from student_full_view data
    const renderTalentCard = (student) => (
        <TouchableOpacity key={student.id} style={styles.resultCard}>
            <View style={styles.resultHeader}>
                <View style={styles.talentAvatar}>
                    <Ionicons name="person" size={16} color="#FFF" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                    {renderHighlight(student.full_name || student.username || 'Student', searchQuery)}
                    <Text style={styles.resultCompany}>
                        {student.university || 'University not set'} · {student.location_tag || 'No location'}
                    </Text>
                </View>
                <View style={styles.matchBadge}>
                    <Text style={styles.matchText}>{student.market_relevance_score || 0}% MR</Text>
                </View>
            </View>

            {/* Strengths chips */}
            {student.strengths?.length > 0 && (
                <View style={styles.resultFooter}>
                    <View style={styles.skillList}>
                        {student.strengths.slice(0, 4).map((s, i) => (
                            <View key={i} style={styles.skillChip}>
                                <Text style={styles.skillChipText}>{s}</Text>
                            </View>
                        ))}
                    </View>
                    <Text style={styles.resultReward}>
                        {(student.jumpcoins_balance || 0).toLocaleString()} JC
                    </Text>
                </View>
            )}

            <View style={styles.rankBadge}>
                <Text style={styles.rankText}>
                    {student.current_rank ? student.current_rank.charAt(0).toUpperCase() + student.current_rank.slice(1) : 'Newcomer'}
                </Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
                <Animated.View style={[styles.searchContainer, { borderColor }]}>
                    <Ionicons
                        name="search"
                        size={20}
                        color={isFocused ? '#7B1FA2' : '#888'}
                        style={styles.searchIcon}
                    />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search talent, skills, or companies..."
                        placeholderTextColor="#666"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                        onSubmitEditing={handleSearchSubmit}
                        returnKeyType="search"
                        autoCorrect={false}
                    />
                    {searchQuery.length > 0 ? (
                        <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Ionicons name="close-circle" size={20} color="#888" style={styles.actionIcon} />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity>
                            <Ionicons name="mic-outline" size={20} color="#888" style={styles.actionIcon} />
                        </TouchableOpacity>
                    )}
                </Animated.View>
            </Animated.View>

            <ScrollView
                style={styles.mainContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
            >
                {!hasQuery ? (
                    <Animated.View style={{ opacity: fadeAnim }}>
                        {/* Recent Searches from Supabase */}
                        {recentSearches.length > 0 && (
                            <View style={styles.section}>
                                <View style={styles.sectionHeader}>
                                    <Text style={styles.sectionTitle}>Recent Searches</Text>
                                    <TouchableOpacity onPress={clearHistory}>
                                        <Text style={styles.clearBtnText}>Clear All</Text>
                                    </TouchableOpacity>
                                </View>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
                                    {recentSearches.map((item, index) => (
                                        <TouchableOpacity
                                            key={item.id || index}
                                            style={styles.recentChip}
                                            onPress={() => setSearchQuery(item.text)}
                                        >
                                            <Text style={styles.recentChipText}>{item.text}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { marginLeft: 20 }]}>Popular Categories</Text>
                            <View style={styles.categoriesGrid}>
                                {CATEGORIES.map(cat => (
                                    <TouchableOpacity key={cat.id} style={styles.categoryCard} onPress={() => setSearchQuery(cat.title)}>
                                        <View style={styles.categoryIconBg}>
                                            <Ionicons name={cat.icon} size={20} color="#CE93D8" />
                                        </View>
                                        <Text style={styles.categoryText}>{cat.title}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <View style={[styles.section, { paddingHorizontal: 20 }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                                <Text style={styles.sectionTitle}>Trending Now</Text>
                                <Text style={{ marginLeft: 6, fontSize: 16 }}>🔥</Text>
                            </View>
                            {TRENDING.map((trend, index) => (
                                <TouchableOpacity key={index} style={styles.trendingRow} onPress={() => setSearchQuery(trend)}>
                                    <View style={styles.trendingLeft}>
                                        <Text style={styles.trendingNumber}>{(index + 1).toString().padStart(2, '0')}</Text>
                                        <Text style={styles.trendingText}>{trend}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={16} color="#555" />
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Animated.View>
                ) : (
                    <View style={styles.resultsContainer}>
                        {/* Filter chips */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20, marginBottom: 20 }}>
                            {FILTER_TYPES.map(filter => (
                                <TouchableOpacity
                                    key={filter}
                                    style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}
                                    onPress={() => setActiveFilter(filter)}
                                >
                                    <Text style={[styles.filterChipText, activeFilter === filter && { color: '#FFF' }]}>{filter}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        {isSearching ? (
                            <View style={styles.emptyState}>
                                <ActivityIndicator size="large" color="#9C27B0" />
                                <Text style={styles.emptyStateSub}>Searching...</Text>
                            </View>
                        ) : talentResults.length > 0 ? (
                            <View style={{ paddingHorizontal: 20, gap: 16 }}>
                                <Text style={styles.resultsCount}>
                                    {talentResults.length} talent{talentResults.length !== 1 ? 's' : ''} found
                                </Text>
                                {talentResults.map(student => renderTalentCard(student))}
                            </View>
                        ) : (
                            <View style={styles.emptyState}>
                                <Ionicons name="planet-outline" size={60} color="#333" />
                                <Text style={styles.emptyStateTitle}>No signals detected</Text>
                                <Text style={styles.emptyStateSub}>Try adjusting your radar or searching for different keywords.</Text>
                                <TouchableOpacity style={styles.emptyStateBtn} onPress={() => setSearchQuery('')}>
                                    <Text style={styles.emptyStateBtnText}>Clear Search</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                )}
            </ScrollView>

            {/* Bottom Navigation */}
            <View style={styles.bottomNav}>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToHome}>
                    <Ionicons name="home-outline" size={26} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem}>
                    <Ionicons name="search" size={26} color="#9C27B0" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToNotifications}>
                    <Ionicons name="notifications-outline" size={26} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToProfile}>
                    <View style={styles.profileAvatar}>
                        <Ionicons name="person" size={16} color="#A0A0A0" />
                    </View>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 16,
        backgroundColor: '#121212',
        zIndex: 10,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1E1E',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 50,
        borderWidth: 1,
    },
    searchIcon: {
        marginRight: 10,
    },
    actionIcon: {
        marginLeft: 10,
    },
    searchInput: {
        flex: 1,
        color: '#FFF',
        fontFamily: 'Inter_400Regular',
        fontSize: 15,
        height: '100%',
    },
    mainContent: {
        flex: 1,
    },
    section: {
        marginBottom: 30,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingHorizontal: 20,
    },
    sectionTitle: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
    },
    clearBtnText: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
    },
    recentChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#333',
    },
    recentChipText: {
        color: '#A0A0A0',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 15,
        gap: 10,
        justifyContent: 'space-between',
    },
    categoryCard: {
        width: (width - 50) / 2,
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#2A2A2A',
        flexDirection: 'row',
        alignItems: 'center',
    },
    categoryIconBg: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    categoryText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        flex: 1,
    },
    trendingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
    },
    trendingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    trendingNumber: {
        color: '#555',
        fontFamily: 'Syne_700Bold',
        fontSize: 16,
        width: 30,
    },
    trendingText: {
        color: '#E0E0E0',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    resultsContainer: {
        paddingTop: 10,
    },
    resultsCount: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#888',
        marginBottom: 8,
    },
    filterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#1E1E1E',
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    filterChipActive: {
        backgroundColor: '#7B1FA2',
        borderColor: '#7B1FA2',
    },
    filterChipText: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    resultCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    talentAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#2A2A2A',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#9C27B0',
    },
    resultCompany: {
        color: '#A0A0A0',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        marginTop: 2,
    },
    matchBadge: {
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    matchText: {
        color: '#CE93D8',
        fontFamily: 'Inter_700Bold',
        fontSize: 10,
    },
    resultTitle: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 15,
        lineHeight: 22,
    },
    resultFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginBottom: 8,
    },
    skillList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        flex: 1,
    },
    skillChip: {
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(0, 200, 83, 0.3)',
    },
    skillChipText: {
        color: '#00C853',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
    },
    resultReward: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
        marginLeft: 10,
    },
    rankBadge: {
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(0, 188, 212, 0.1)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(0, 188, 212, 0.3)',
    },
    rankText: {
        color: '#00BCD4',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 11,
    },
    emptyState: {
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyStateTitle: {
        color: '#FFF',
        fontFamily: 'Syne_700Bold',
        fontSize: 18,
        marginTop: 20,
        marginBottom: 8,
    },
    emptyStateSub: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        textAlign: 'center',
        maxWidth: '80%',
        lineHeight: 20,
        marginTop: 8,
    },
    emptyStateBtn: {
        marginTop: 24,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#7B1FA2',
        backgroundColor: 'rgba(123, 31, 162, 0.1)',
    },
    emptyStateBtnText: {
        color: '#CE93D8',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    bottomNav: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        backgroundColor: 'rgba(18, 18, 18, 0.95)',
        paddingVertical: 15,
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingBottom: Platform.OS === 'ios' ? 25 : 15,
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 50,
        height: 50,
    },
    profileAvatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#2A2A2A',
        justifyContent: 'center',
        alignItems: 'center',
    }
});
