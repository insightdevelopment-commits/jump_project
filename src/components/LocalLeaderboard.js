import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList, Animated, TextInput, Image, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabaseClient';

const { width } = Dimensions.get('window');

// --- Mock Data ---
const TOP_3 = [
    { id: 'u1', username: 'AlexTheDev', rank: 1, jc: 12500, tag: 'Fullstack Expert', tier: 'Verified Expert', avatar: null },
    { id: 'u2', username: 'UI_Queen', rank: 2, jc: 9800, tag: 'UX Design', tier: 'Gold', avatar: null },
    { id: 'u3', username: 'Rinat', rank: 3, jc: 9200, tag: 'Python', tier: 'Gold', avatar: null },
];

const LEADERBOARD_LIST = Array.from({ length: 47 }, (_, i) => ({
    id: `u${i + 4}`,
    username: `Student_${i + 4}`,
    rank: i + 4,
    jc: 9000 - (i * 150),
    tag: i % 3 === 0 ? 'Backend' : i % 2 === 0 ? 'FinTech' : 'Data Science',
    tier: i < 7 ? 'Verified Expert' : i < 15 ? 'Gold' : i < 30 ? 'Silver' : 'Bronze',
    isTarget: i === 1 || i === 5, // Mock rivals for Target icon
}));

const ALL_USERS = [...TOP_3, ...LEADERBOARD_LIST];

const SORT_OPTIONS = ['Highest JC', 'Most Tasks'];
const TAG_FILTERS = ['#Python', '#UX Design', '#FinTech', '#Backend', '#Data Science'];
const TIER_FILTERS = ['Verified Expert', 'Gold', 'Silver'];
const TIME_FILTERS = ['All-Time', 'This Month', 'Weekly Sprint'];

export default function LocalLeaderboard({ onBack }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeSort, setActiveSort] = useState('Highest JC');
    const [activeTag, setActiveTag] = useState(null);
    const [activeTier, setActiveTier] = useState(null);
    const [activeTime, setActiveTime] = useState('All-Time');

    // Animations
    const listAnim = useRef(new Animated.Value(0)).current;

    // Trigger "Climb" animation on mount or filter change
    useEffect(() => {
        listAnim.setValue(50);
        Animated.spring(listAnim, {
            toValue: 0,
            friction: 6,
            tension: 40,
            useNativeDriver: true,
        }).start();
    }, [activeSort, activeTag, activeTier, activeTime]);

    // Current User Mock State (Rank 1,540)
    const currentUser = { rank: 1540, jc: 2100, nextRankJcCap: 2500 };

    const renderEliteThree = () => (
        <View style={styles.podiumContainer}>
            {/* Rank 2 - Silver/Slate */}
            <View style={[styles.podiumItem, styles.podiumRank2]}>
                <View style={[styles.podiumAvatarCont, { borderColor: '#78909C' }]}>
                    <Ionicons name="person" size={24} color="#78909C" />
                    <View style={[styles.podiumBadge, { backgroundColor: '#78909C' }]}>
                        <Text style={styles.podiumBadgeText}>2</Text>
                    </View>
                </View>
                <Text style={styles.podiumName} numberOfLines={1}>{TOP_3[1].username}</Text>
                <Text style={styles.podiumJC}>{TOP_3[1].jc.toLocaleString()}</Text>
                <Text style={styles.podiumTag}>{TOP_3[1].tag}</Text>
            </View>

            {/* Rank 1 - Green/Gold Crown */}
            <View style={[styles.podiumItem, styles.podiumRank1]}>
                <Ionicons name="flash" size={20} color="#00C853" style={styles.crownIcon} />
                <View style={[styles.podiumAvatarCont, styles.podiumAvatarRank1, { borderColor: '#00C853', shadowColor: '#00C853' }]}>
                    <Ionicons name="person" size={36} color="#00C853" />
                    <View style={[styles.podiumBadge, { backgroundColor: '#00C853' }]}>
                        <Text style={styles.podiumBadgeText}>1</Text>
                    </View>
                </View>
                <Text style={[styles.podiumName, { fontSize: 16 }]} numberOfLines={1}>{TOP_3[0].username}</Text>
                <View style={styles.level1Badge}>
                    <Text style={styles.level1Text}>Level 1</Text>
                </View>
                <Text style={[styles.podiumJC, { color: '#00C853', fontSize: 18 }]}>{TOP_3[0].jc.toLocaleString()}</Text>
                <Text style={styles.podiumTag}>{TOP_3[0].tag}</Text>
            </View>

            {/* Rank 3 - Deep Purple */}
            <View style={[styles.podiumItem, styles.podiumRank3]}>
                <View style={[styles.podiumAvatarCont, { borderColor: '#7B1FA2' }]}>
                    <Ionicons name="person" size={24} color="#7B1FA2" />
                    <View style={[styles.podiumBadge, { backgroundColor: '#7B1FA2' }]}>
                        <Text style={styles.podiumBadgeText}>3</Text>
                    </View>
                </View>
                <Text style={styles.podiumName} numberOfLines={1}>{TOP_3[2].username}</Text>
                <Text style={styles.podiumJC}>{TOP_3[2].jc.toLocaleString()}</Text>
                <Text style={styles.podiumTag}>{TOP_3[2].tag}</Text>
            </View>
        </View>
    );

    const renderLeaderboardItem = ({ item }) => {
        const isExpert = item.tier === 'Verified Expert';
        return (
            <View style={[styles.listItem, isExpert && styles.listItemExpert]}>
                <Text style={styles.listRank}>#{item.rank}</Text>

                <View style={styles.listAvatarCont}>
                    <Ionicons name="person" size={18} color="#A0A0A0" />
                </View>

                <View style={styles.listInfoCont}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={[styles.listName, isExpert && { color: '#E1BEE7' }]} numberOfLines={1}>{item.username}</Text>
                        {item.isTarget && (
                            <Ionicons name="locate" size={14} color="#FF5252" style={{ marginLeft: 6 }} />
                        )}
                    </View>
                    <Text style={styles.listTag}>{item.tag} • {item.tier}</Text>
                </View>

                <View style={styles.listScoreCont}>
                    <Text style={[styles.listJC, activeTag && { color: '#00C853' }]}>
                        {item.jc.toLocaleString()} {activeTag ? 'JC (Tag)' : 'JC'}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header / Command Center */}
            <View style={styles.headerRow}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={28} color="#FFF" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Local Leaderboard</Text>
                    <Text style={styles.headerSubtitle}>Astana, Kazakhstan | 12,400 Students</Text>
                </View>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#888" style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Find friends or rivals..."
                    placeholderTextColor="#666"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Smart Filter Bar */}
            <View style={styles.filterTrayContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTray}>
                    {/* Timeframe */}
                    {TIME_FILTERS.map(f => (
                        <TouchableOpacity key={f}
                            style={[styles.filterChip, activeTime === f && styles.filterChipActive]}
                            onPress={() => setActiveTime(f)}>
                            <Text style={[styles.filterChipText, activeTime === f && styles.filterChipTextActive]}>{f}</Text>
                        </TouchableOpacity>
                    ))}
                    <View style={styles.filterDivider} />
                    {/* Sort */}
                    {SORT_OPTIONS.map(f => (
                        <TouchableOpacity key={f}
                            style={[styles.filterChip, activeSort === f && styles.filterChipActive]}
                            onPress={() => setActiveSort(f)}>
                            <Ionicons name={f === 'Highest JC' ? 'flash' : 'list'} size={12} color={activeSort === f ? '#00C853' : '#888'} style={{ marginRight: 4 }} />
                            <Text style={[styles.filterChipText, activeSort === f && styles.filterChipTextActive]}>{f}</Text>
                        </TouchableOpacity>
                    ))}
                    <View style={styles.filterDivider} />
                    {/* Tier */}
                    {TIER_FILTERS.map(f => (
                        <TouchableOpacity key={f}
                            style={[styles.filterChip, activeTier === f && styles.filterChipActive]}
                            onPress={() => setActiveTier(activeTier === f ? null : f)}>
                            <Ionicons name={f === 'Verified Expert' ? 'star' : 'medal'} size={12} color={activeTier === f ? '#00C853' : '#888'} style={{ marginRight: 4 }} />
                            <Text style={[styles.filterChipText, activeTier === f && styles.filterChipTextActive]}>{f}</Text>
                        </TouchableOpacity>
                    ))}
                    <View style={styles.filterDivider} />
                    {/* Tags */}
                    {TAG_FILTERS.map(f => (
                        <TouchableOpacity key={f}
                            style={[styles.filterChip, activeTag === f && styles.filterChipActive]}
                            onPress={() => setActiveTag(activeTag === f ? null : f)}>
                            <Text style={[styles.filterChipText, activeTag === f && styles.filterChipTextActive]}>{f}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* List & Podium Container */}
            <Animated.ScrollView
                style={{ flex: 1, transform: [{ translateY: listAnim }] }}
                contentContainerStyle={{ paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
            >
                {(!searchQuery && !activeTag && !activeTier) && renderEliteThree()}

                <View style={styles.listContainer}>
                    {LEADERBOARD_LIST.map(item => (
                        <View key={item.id}>
                            {renderLeaderboardItem({ item })}
                        </View>
                    ))}
                </View>
            </Animated.ScrollView>

            {/* Pinned Self Bar */}
            <View style={styles.pinnedBar}>
                <LinearGradient
                    colors={['rgba(26,26,26,0.95)', 'rgba(26,26,26,1)']}
                    style={styles.pinnedGradient}
                >
                    <View style={styles.pinnedLeft}>
                        <Text style={styles.pinnedRank}>Your Rank: #{currentUser.rank.toLocaleString()}</Text>
                        <Text style={styles.pinnedJC}>{currentUser.jc.toLocaleString()} JC</Text>
                    </View>
                    <View style={styles.pinnedRight}>
                        <Text style={styles.pinnedProgressText}>
                            {(currentUser.nextRankJcCap - currentUser.jc).toLocaleString()} JC to next rank
                        </Text>
                        <View style={styles.progressBarBg}>
                            <View style={[styles.progressBarFill, { width: `${(currentUser.jc / currentUser.nextRankJcCap) * 100}%` }]} />
                        </View>
                    </View>
                </LinearGradient>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        marginBottom: 16,
    },
    backButton: {
        marginRight: 12,
        padding: 4,
    },
    headerTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 24,
        color: '#FFF',
    },
    headerSubtitle: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
        marginTop: 2,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        marginHorizontal: 20,
        paddingHorizontal: 16,
        height: 44,
        borderWidth: 1,
        borderColor: '#2A2A2A',
        marginBottom: 16,
    },
    searchIcon: {
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        color: '#FFF',
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
    },
    filterTrayContainer: {
        marginBottom: 20,
    },
    filterTray: {
        paddingHorizontal: 20,
        gap: 8,
        alignItems: 'center',
    },
    filterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    filterChipActive: {
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        borderColor: '#00C853',
    },
    filterChipText: {
        fontFamily: 'Inter_600SemiBold',
        color: '#888',
        fontSize: 12,
    },
    filterChipTextActive: {
        color: '#00C853',
    },
    filterDivider: {
        width: 1,
        height: 20,
        backgroundColor: '#333',
        marginHorizontal: 4,
    },
    // Podium Styles
    podiumContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingHorizontal: 20,
        height: 220,
        marginBottom: 30,
    },
    podiumItem: {
        alignItems: 'center',
        paddingHorizontal: 8,
        width: width * 0.28,
    },
    podiumRank1: {
        zIndex: 2,
        paddingBottom: 20,
        width: width * 0.35,
    },
    podiumRank2: {
        paddingBottom: 10,
    },
    podiumRank3: {
        paddingBottom: 0,
    },
    crownIcon: {
        marginBottom: -10,
        zIndex: 3,
        textShadowColor: 'rgba(0, 200, 83, 0.8)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 10,
    },
    podiumAvatarCont: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#1A1A1A',
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    podiumAvatarRank1: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 3,
        shadowOpacity: 0.6,
        shadowRadius: 15,
        elevation: 10,
    },
    podiumBadge: {
        position: 'absolute',
        bottom: -8,
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    podiumBadgeText: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 10,
        color: '#FFF',
    },
    podiumName: {
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
        color: '#FFF',
        marginBottom: 4,
        textAlign: 'center',
    },
    level1Badge: {
        backgroundColor: 'rgba(0, 200, 83, 0.15)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        marginBottom: 4,
    },
    level1Text: {
        fontFamily: 'Inter_700Bold',
        fontSize: 9,
        color: '#00C853',
    },
    podiumJC: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 14,
        color: '#FFF',
        marginBottom: 2,
    },
    podiumTag: {
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        color: '#888',
        textAlign: 'center',
    },
    // Top 200 List Styles
    listContainer: {
        paddingHorizontal: 16,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#222',
    },
    listItemExpert: {
        borderColor: '#7B1FA2',
        backgroundColor: 'rgba(123, 31, 162, 0.08)',
        shadowColor: '#7B1FA2',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 5,
        elevation: 3,
    },
    listRank: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 14,
        color: '#888',
        width: 40,
    },
    listAvatarCont: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#2A2A2A',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    listInfoCont: {
        flex: 1,
    },
    listName: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#FFF',
    },
    listTag: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#888',
        marginTop: 2,
    },
    listScoreCont: {
        alignItems: 'flex-end',
    },
    listJC: {
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
        color: '#FFF',
    },
    // Pinned Self Bar
    pinnedBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 16,
        paddingBottom: Platform.OS === 'ios' ? 34 : 20,
        paddingTop: 10,
        backgroundColor: '#121212',
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
    },
    pinnedGradient: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#333',
    },
    pinnedLeft: {
        flex: 1,
    },
    pinnedRank: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 14,
        color: '#888',
        marginBottom: 2,
    },
    pinnedJC: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 18,
        color: '#00C853',
    },
    pinnedRight: {
        flex: 1,
        alignItems: 'flex-end',
    },
    pinnedProgressText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        color: '#888',
        marginBottom: 6,
    },
    progressBarBg: {
        width: '100%',
        height: 6,
        backgroundColor: '#2A2A2A',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#00C853',
        borderRadius: 3,
    },
});
