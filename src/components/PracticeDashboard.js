import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList, Animated, Dimensions, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabaseClient';
import SettingsHub from './SettingsHub';

const { width, height } = Dimensions.get('window');

// --- Mock Data ---

const MOCK_TASKS = []; // Replaced by live Supabase fetch — see fetchTasks() below


const LOCAL_GEMS = [
    { id: 'l1', company: 'Astana IT Hub', role: 'Frontend Intern', match: 95, duration: '3 Months', stipend: '150,000 ₸/mo', location: 'Local', type: 'Hybrid' },
    { id: 'l2', company: 'Pulse Health', role: 'UX Research Intern', match: 88, duration: '2 Months', stipend: '100,000 ₸/mo', location: 'Local', type: 'On-site' }
];

const GLOBAL_LEADERS = [
    { id: 'g1', company: 'Google', role: 'SWE Intern', match: 99, duration: '6 Months', stipend: '$2,500/mo', location: 'Global', type: 'Remote' },
    { id: 'g2', company: 'Nexus AI', role: 'Data Science Intern', match: 94, duration: '3 Months', stipend: '$1,200/mo', location: 'Global', type: 'Remote' }
];

// --- Filter Options ---
const TIME_FILTERS = ['Quick Jump', 'Deep Dive', 'Weekend Sprint'];
const REWARD_FILTERS = ['Cash', 'Experience', 'Combo', 'Fast Track'];
const SKILL_FILTERS = ['#Python', '#Figma', '#SMM', '#ConversationAnalysis', '#Excel'];
const FORMAT_FILTERS = ['Remote', 'Offline'];

// --- Career Quest Trees ---
const CAREER_QUESTS = {
    Marketer: [
        { id: 'mkt1', title: 'Pair 100 competitor contacts from 2GIS', status: 'available', tier: 'Level 1', branch: '→ Opens Analytics' },
        { id: 'mkt2', title: 'Write 3 posts for Telegram channel of clothing brand', status: 'locked', tier: 'Level 2', branch: '→ Opens Copywriting' },
        { id: 'mkt3', title: 'Assemble a landing page on Tilda from finished text', status: 'locked', tier: 'Level 3', branch: '→ Opens Web Production' },
        { id: 'mkt4', title: 'Set up test Instagram target campaign with 5,000 ₸ budget', status: 'locked', tier: 'Level 4', branch: '→ Opens Paid Ads' },
    ],
    Lawyer: [
        { id: 'law1', title: 'Compile registry of 50 KZ legal acts on labor law', status: 'available', tier: 'Level 1', branch: '→ Opens Research' },
        { id: 'law2', title: 'Draft a standard NDA template for a startup', status: 'locked', tier: 'Level 2', branch: '→ Opens Contract Drafting' },
        { id: 'law3', title: 'Conduct a mock client consultation (recorded)', status: 'locked', tier: 'Level 3', branch: '→ Opens Client Relations' },
        { id: 'law4', title: 'Prepare a legal opinion memo on IP for a tech company', status: 'locked', tier: 'Level 4', branch: '→ Opens Advisory' },
    ],
    'IT Developer': [
        { id: 'dev1', title: 'Write a Python scraper for public job listings', status: 'available', tier: 'Level 1', branch: '→ Opens Backend' },
        { id: 'dev2', title: 'Build a responsive portfolio page in HTML/CSS', status: 'locked', tier: 'Level 2', branch: '→ Opens Frontend' },
        { id: 'dev3', title: 'Create a REST API with Flask + SQLite', status: 'locked', tier: 'Level 3', branch: '→ Opens Full-Stack' },
        { id: 'dev4', title: 'Deploy a microservice to staging with Docker', status: 'locked', tier: 'Level 4', branch: '→ Opens DevOps' },
    ],
};

// --- JumpCoin (JC) Rewards ---
const JC_REWARDS = [
    { id: 'r1', title: 'Shadowing Day', desc: 'Spend a day observing a professional in your field', cost: 2000, icon: 'eye-outline' },
    { id: 'r2', title: 'Closed Doors Networking', desc: 'Exclusive event with industry leaders', cost: 5000, icon: 'people-outline' },
    { id: 'r3', title: 'CV Roasting', desc: 'Brutal CV review by HR experts', cost: 1500, icon: 'flame-outline' },
    { id: 'r4', title: 'Mock Interview Pro', desc: '1-on-1 mock interview with a hiring manager', cost: 3000, icon: 'mic-outline' },
    { id: 'r5', title: 'Mentorship Hour', desc: 'Private session with a senior professional', cost: 4000, icon: 'school-outline' },
];

// --- Gamification Mock Data ---
const JUMPCOIN_HISTORY = [
    { id: 'h1', action: 'CV Analysis Completed', amount: '+50', date: 'Today' },
    { id: 'h2', action: 'Daily Login', amount: '+10', date: 'Today' },
    { id: 'h3', action: 'Task: Vertex Bank Design', amount: '+150', date: 'Yesterday' },
];

const LOCAL_LEADERBOARD = [
    { id: 'user1', name: 'AlexTheDev', tier: 'Verified Expert', score: 12500, rank: 1, isMe: false, isTop: true },
    { id: 'user2', name: 'UI_Queen', tier: 'Platinum', score: 9800, rank: 2, isMe: false },
    { id: 'user3', name: 'Rinat', tier: 'Gold', score: 7200, rank: 3, isMe: true },
    { id: 'user4', name: 'CodeNinja', tier: 'Silver', score: 4500, rank: 4, isMe: false },
];

export default function PracticeDashboard({ onBack, onNavigateToSearch, onNavigateToNotifications, onNavigateToProfile, onNavigateToLogicQuest, onNavigateToLeaderboard, onLogout, onTaskSelect, onInternshipSelect, initialTab = 'For You' }) {
    const [activeTab, setActiveTab] = useState(initialTab);
    const tabAnim = useRef(new Animated.Value(0)).current;

    // Internship Hub Toggle State
    const [isLocalInternship, setIsLocalInternship] = useState(true);

    // Multi-category Filter State
    const [activeTimeFilter, setActiveTimeFilter] = useState(null);
    const [activeRewardFilter, setActiveRewardFilter] = useState(null);
    const [activeSkillFilters, setActiveSkillFilters] = useState([]);
    const [activeFormatFilter, setActiveFormatFilter] = useState(null);
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const advFilterAnim = useRef(new Animated.Value(0)).current;

    // Career Quest Track
    const [activeCareerTrack, setActiveCareerTrack] = useState('Marketer');

    // Gamification Sidebar State
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const sidebarAnim = useRef(new Animated.Value(-width)).current;

    // Settings Hub State
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    // Real user profile from Supabase
    const [userProfile, setUserProfile] = useState({ name: 'Student', university: 'University', jc: 0 });

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data, error } = await supabase
                    .from('student_full_view')
                    .select('username, full_name, university, jumpcoins_balance')
                    .eq('id', user.id)
                    .maybeSingle();

                if (data) {
                    setUserProfile({
                        name: data.full_name || data.username || 'Student',
                        university: data.university || 'University',
                        jc: data.jumpcoins_balance || 0,
                    });
                }
            } catch (err) {
                console.error('[PracticeDashboard] Profile fetch error:', err);
            }
        };
        fetchProfile();

        // Fetch real tasks from Supabase
        const fetchTasks = async () => {
            setTasksLoading(true);
            const { data: { user } } = await supabase.auth.getUser();

            const { data, error } = await supabase
                .from('tasks')
                .select('*')
                .eq('status', 'active')
                .order('created_at', { ascending: false });

            if (!error && data) {
                let userSubs = {};
                let employerMap = {};

                if (user) {
                    const { data: subs } = await supabase
                        .from('task_submissions')
                        .select('task_id, status')
                        .eq('student_id', user.id);
                    if (subs) {
                        subs.forEach(s => userSubs[s.task_id] = s.status);
                    }
                }

                const employerIds = [...new Set(data.filter(t => t.employer_id).map(t => t.employer_id))];
                if (employerIds.length > 0) {
                    const { data: eps } = await supabase
                        .from('employer_profiles')
                        .select('id, company_name, avatar_url')
                        .in('id', employerIds);
                    if (eps) {
                        eps.forEach(ep => employerMap[ep.id] = ep);
                    }
                }

                // Normalise to the shape expected by the existing card renderer
                setTasks(data.map(t => {
                    const ep = employerMap[t.employer_id] || {};
                    return {
                        id: t.id,
                        employer_id: t.employer_id, // keep for TaskDetail
                        company: ep.company_name || 'Company',
                        avatar_url: ep.avatar_url || null,
                        logoColor: '#7B1FA2',
                        title: t.title,
                        match: Math.floor(Math.random() * 20) + 80, // placeholder until AI matching
                        submissionStatus: userSubs[t.id] || null, // attached submission state
                        difficulty: t.difficulty || 'Medium',
                        reward: [
                            t.reward_cash > 0 ? `₸${Number(t.reward_cash).toLocaleString()}` : null,
                            t.reward_jc > 0 ? `${t.reward_jc} JC` : null,
                        ].filter(Boolean).join(' + ') || 'Experience',
                        deadline: `${t.deadline_hours}h`,
                        type: t.category || 'General',
                        timeCategory: t.deadline_hours <= 24 ? 'Quick Jump' : t.deadline_hours <= 72 ? 'Deep Dive' : 'Weekend Sprint',
                        rewardFormat: t.reward_cash > 0 && t.reward_jc > 0 ? 'Combo' : t.reward_cash > 0 ? 'Cash' : 'Experience',
                        skills: Array.isArray(t.skills) ? t.skills : [t.skills].filter(Boolean),
                        workFormat: t.work_format || 'Remote',
                        description: t.description || '',
                    };
                }));
            }
            setTasksLoading(false);
        };
        fetchTasks();
    }, []);

    const [tasks, setTasks] = useState([]);
    const [tasksLoading, setTasksLoading] = useState(true);

    const userJC = userProfile.jc;

    // Rank name based on JC
    const getRankName = (jc) => {
        if (jc >= 10000) return 'Verified Expert';
        if (jc >= 8000) return 'Platinum Tier';
        if (jc >= 5000) return 'Gold Tier';
        if (jc >= 2000) return 'Silver Tier';
        return 'Rising Star';
    };
    const userRankName = getRankName(userJC);

    const handleLogout = async () => {
        try {
            await supabase.auth.signOut();
            onLogout?.(); // Navigate to ROLE_SELECTION in App.js
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    // Regional Toggle State
    const [isLocalRegion, setIsLocalRegion] = useState(true);

    // Unlocked high-tier tasks state
    const [hasMasteryUnlocked, setHasMasteryUnlocked] = useState(false);

    // Filter toggle animation
    useEffect(() => {
        Animated.timing(advFilterAnim, {
            toValue: showAdvancedFilters ? 1 : 0,
            duration: 300,
            useNativeDriver: false,
        }).start();
    }, [showAdvancedFilters]);

    // Filter logic
    const toggleSkillFilter = (skill) => {
        setActiveSkillFilters(prev =>
            prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
        );
    };

    const getFilteredTasks = () => {

        let filteredTasks = tasksLoading ? [] : [...tasks];
        if (activeTimeFilter) filteredTasks = filteredTasks.filter(t => t.timeCategory === activeTimeFilter);
        if (activeRewardFilter) filteredTasks = filteredTasks.filter(t => t.rewardFormat === activeRewardFilter);
        if (activeSkillFilters.length > 0) filteredTasks = filteredTasks.filter(t => activeSkillFilters.some(s => t.skills.includes(s)));
        if (activeFormatFilter) filteredTasks = filteredTasks.filter(t => t.workFormat === activeFormatFilter);
        return filteredTasks;
    };

    const advFilterHeight = advFilterAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 180] });

    // Loading State
    const [isLoading, setIsLoading] = useState(false);
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        setIsLoading(true);
        const timer = setTimeout(() => setIsLoading(false), 800);
        return () => clearTimeout(timer);
    }, [activeTab]);

    useEffect(() => {
        Animated.timing(tabAnim, {
            toValue: activeTab === 'For You' ? 0 : 1,
            duration: 250,
            useNativeDriver: false,
        }).start();
    }, [activeTab]);

    const forYouBg = tabAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#9C27B0', 'transparent']
    });

    const internshipsBg = tabAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['transparent', '#4CAF50']
    });

    const forYouText = tabAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#FFF', '#888']
    });

    const internshipsText = tabAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#888', '#FFF']
    });

    useEffect(() => {
        Animated.timing(sidebarAnim, {
            toValue: isMenuOpen ? 0 : -width,
            duration: 350,
            useNativeDriver: true,
        }).start();
    }, [isMenuOpen]);

    useEffect(() => {
        if (isLoading) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(shimmerAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                    Animated.timing(shimmerAnim, { toValue: 0, duration: 800, useNativeDriver: true })
                ])
            ).start();
        } else {
            shimmerAnim.setValue(0);
        }
    }, [isLoading]);

    const renderShimmer = () => {
        const shimmerOpacity = shimmerAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.3, 0.7]
        });
        return (
            <View style={{ gap: 16 }}>
                {[1, 2, 3].map(i => (
                    <Animated.View key={i} style={[styles.shimmerCard, { opacity: shimmerOpacity }]} />
                ))}
            </View>
        );
    };

    const renderDifficultySignal = (diff) => {
        let color = '#4CAF50'; // Easy
        let bars = 1;
        if (diff === 'Medium') { color = '#FFC107'; bars = 2; }
        if (diff === 'Hard') { color = '#9C27B0'; bars = 3; }

        return (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 16, gap: 2 }}>
                <View style={[styles.signalBar, { height: '40%', backgroundColor: bars >= 1 ? color : '#333' }]} />
                <View style={[styles.signalBar, { height: '70%', backgroundColor: bars >= 2 ? color : '#333' }]} />
                <View style={[styles.signalBar, { height: '100%', backgroundColor: bars >= 3 ? color : '#333' }]} />
            </View>
        );
    };

    const getRewardColor = (format) => {
        if (format === 'Cash') return '#4CAF50';
        if (format === 'Experience') return '#9C27B0';
        if (format === 'Combo') return '#FF9800';
        if (format === 'Fast Track') return '#00BCD4';
        return '#888';
    };

    const getTimeLabel = (cat) => {
        if (cat === 'Quick Jump') return '⚡ ≤1hr';
        if (cat === 'Deep Dive') return '🔍 3-5hr';
        if (cat === 'Weekend Sprint') return '🚀 ≤48hr';
        return cat;
    };

    const getStatusColor = (status) => {
        if (status === 'submitted') return '#FF9800';
        if (status === 'graded') return '#00C853';
        if (status === 'in_progress') return '#9C27B0';
        return '#888';
    };

    const getStatusLabel = (status) => {
        if (status === 'submitted') return '⏳ Review';
        if (status === 'graded') return '✓ Graded';
        if (status === 'in_progress') return '🔄 In Prog';
        return status;
    };

    const renderTaskCard = ({ item }) => (
        <TouchableOpacity style={styles.taskCard} onPress={() => onTaskSelect && onTaskSelect(item)} activeOpacity={0.8}>
            <View style={styles.taskCardHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={[styles.companyLogo, { backgroundColor: item.logoColor }]} />
                    <Text style={styles.companyName}>{item.company}</Text>
                </View>
                {item.submissionStatus ? (
                    <View style={[styles.matchBadge, { backgroundColor: getStatusColor(item.submissionStatus) + '15', borderColor: getStatusColor(item.submissionStatus) + '50' }]}>
                        <Text style={[styles.matchText, { color: getStatusColor(item.submissionStatus) }]}>{getStatusLabel(item.submissionStatus)}</Text>
                    </View>
                ) : (
                    <View style={styles.matchBadge}>
                        <Text style={styles.matchText}>{item.match}% Match</Text>
                    </View>
                )}
            </View>
            <Text style={styles.taskTitle}>{item.title}</Text>

            {/* Skill Tags */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {item.skills && item.skills.map(skill => (
                    <View key={skill} style={styles.skillChip}>
                        <Text style={styles.skillChipText}>{skill}</Text>
                    </View>
                ))}
                <View style={[styles.formatBadge, { backgroundColor: item.workFormat === 'Remote' ? 'rgba(0,188,212,0.15)' : 'rgba(255,87,34,0.15)' }]}>
                    <Ionicons name={item.workFormat === 'Remote' ? 'laptop-outline' : 'location-outline'} size={11} color={item.workFormat === 'Remote' ? '#00BCD4' : '#FF5722'} />
                    <Text style={[styles.formatBadgeText, { color: item.workFormat === 'Remote' ? '#00BCD4' : '#FF5722' }]}>{item.workFormat}</Text>
                </View>
            </View>

            <View style={styles.taskFooter}>
                <View style={styles.footerItem}>
                    {renderDifficultySignal(item.difficulty)}
                    <Text style={styles.footerLabel}>{item.difficulty}</Text>
                </View>
                <View style={[styles.rewardBadge, { backgroundColor: getRewardColor(item.rewardFormat) + '20', borderColor: getRewardColor(item.rewardFormat) + '50' }]}>
                    <Text style={[styles.rewardText, { color: getRewardColor(item.rewardFormat) }]}>{item.reward}</Text>
                </View>
                <View style={styles.footerItem}>
                    <Text style={styles.timeLabel}>{getTimeLabel(item.timeCategory)}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    const renderInternshipCard = (item, theme) => {
        const isGlobal = theme === 'global';
        const cardBg = '#1A1A1A';
        const accentCol = isGlobal ? '#9C27B0' : '#4CAF50';
        const iconName = isGlobal ? 'globe-outline' : 'location';

        return (
            <TouchableOpacity
                key={item.id}
                style={[styles.internCard, { borderColor: accentCol + '40' }]}
                activeOpacity={0.8}
                onPress={() => onInternshipSelect && onInternshipSelect(item)}
            >
                <View style={styles.internCardHeader}>
                    <View style={styles.internLocationWrapper}>
                        <Ionicons name={iconName} size={16} color={accentCol} />
                        <Text style={styles.internCompanyName}>{item.company}</Text>
                    </View>
                    <View style={[styles.hubMatchBadge, { backgroundColor: accentCol + '15', borderColor: accentCol + '50' }]}>
                        <Ionicons name="flash" size={10} color={accentCol} />
                        <Text style={[styles.hubMatchText, { color: accentCol }]}>{item.match}% Match</Text>
                    </View>
                </View>

                <Text style={styles.internRoleTitle}>{item.role}</Text>

                <View style={styles.internTagsRow}>
                    <View style={styles.internDetailTag}>
                        <Ionicons name="time-outline" size={12} color="#AAA" />
                        <Text style={styles.internDetailText}>{item.duration}</Text>
                    </View>
                    <View style={styles.internDetailTag}>
                        <Ionicons name="cash-outline" size={12} color="#AAA" />
                        <Text style={styles.internDetailText}>{item.stipend}</Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const renderQuestNode = (node, index) => {
        let bgColor = '#333';
        let borderColor = '#555';
        let iconName = 'lock-closed';

        if (node.status === 'completed') {
            bgColor = 'rgba(76, 175, 80, 0.2)';
            borderColor = '#4CAF50';
            iconName = 'checkmark';
        } else if (node.status === 'active') {
            bgColor = 'rgba(156, 39, 176, 0.2)';
            borderColor = '#9C27B0';
            iconName = 'play';
        }

        const currentNodes = CAREER_QUESTS[activeCareerTrack];

        return (
            <TouchableOpacity
                key={node.id}
                style={[styles.questNode, { backgroundColor: bgColor, borderColor }]}
                onPress={() => {
                    if (node.status === 'active') {
                        setHasMasteryUnlocked(true);
                        alert('Quest completed! Next level unlocked.');
                    }
                }}
            >
                <View style={styles.questIconCont}>
                    <Ionicons name={iconName} size={16} color={borderColor} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.questTitle}>{node.title}</Text>
                    <Text style={styles.questTier}>{node.tier}</Text>
                    {node.branch && <Text style={styles.questBranch}>{node.branch}</Text>}
                </View>
                {index < currentNodes.length - 1 && (
                    <View style={styles.questConnector} />
                )}
            </TouchableOpacity>
        );
    };

    const renderLeaderboardItem = (user) => {
        let badgeColor = '#888';
        let icon = 'medal-outline';

        if (user.rank === 1) { badgeColor = '#FFD700'; icon = 'trophy'; } // Gold
        else if (user.rank === 2) { badgeColor = '#C0C0C0'; icon = 'medal'; } // Silver
        else if (user.rank === 3) { badgeColor = '#CD7F32'; icon = 'medal'; } // Bronze
        else if (user.tier === 'Verified Expert') { badgeColor = '#9C27B0'; icon = 'star'; } // Purple for Verified

        return (
            <View key={user.id} style={[styles.lbItem, user.isMe && styles.lbItemActive, user.tier === 'Verified Expert' && { borderColor: '#9C27B0', borderWidth: 1 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={[styles.lbRank, { color: badgeColor }]}>#{user.rank}</Text>
                    {user.isTop ? (
                        <View style={styles.topRegionHalo}>
                            <Ionicons name="flash" size={12} color="#00C853" />
                        </View>
                    ) : (
                        <Ionicons name={icon} size={18} color={badgeColor} style={{ marginLeft: 8 }} />
                    )}
                    <View style={{ marginLeft: 12 }}>
                        <Text style={[styles.lbName, user.tier === 'Verified Expert' && { color: '#E1BEE7' }]}>{user.name}</Text>
                        <Text style={styles.lbTier}>{user.tier}</Text>
                    </View>
                </View>
                <Text style={styles.lbScore}>{user.score} JC</Text>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header Area */}
            <View style={styles.topNav}>
                <TouchableOpacity onPress={() => setIsMenuOpen(true)} style={styles.menuButton} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Ionicons name="menu" size={28} color="#FFF" />
                </TouchableOpacity>
                <View style={{ flex: 1, alignItems: 'center', marginLeft: -24 }}>
                    <View style={styles.tabContainer}>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            style={styles.tabTouch}
                            onPress={() => setActiveTab('For You')}
                        >
                            <Animated.View style={[styles.tab, { backgroundColor: forYouBg }]}>
                                <Animated.Text style={[styles.tabText, { color: forYouText }]}>For You</Animated.Text>
                            </Animated.View>
                        </TouchableOpacity>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            style={styles.tabTouch}
                            onPress={() => setActiveTab('Internships')}
                        >
                            <Animated.View style={[styles.tab, { backgroundColor: internshipsBg }]}>
                                <Animated.Text style={[styles.tabText, { color: internshipsText }]}>Internships</Animated.Text>
                            </Animated.View>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* Time Filter Row (always visible) */}
            <View style={styles.filterContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
                    {TIME_FILTERS.map(filter => (
                        <TouchableOpacity
                            key={filter}
                            style={[styles.filterChip, activeTimeFilter === filter && styles.filterChipActive]}
                            onPress={() => setActiveTimeFilter(activeTimeFilter === filter ? null : filter)}
                        >
                            <Text style={[styles.filterChipText, activeTimeFilter === filter && styles.filterChipTextActive]}>
                                {filter === 'Quick Jump' ? '⚡ ≤1hr' : filter === 'Deep Dive' ? '🔍 3-5hr' : '🚀 ≤48hr'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                        style={[styles.filterChip, showAdvancedFilters && { borderColor: '#9C27B0', backgroundColor: 'rgba(156,39,176,0.1)' }]}
                        onPress={() => setShowAdvancedFilters(!showAdvancedFilters)}
                    >
                        <Ionicons name={showAdvancedFilters ? 'options' : 'options-outline'} size={14} color={showAdvancedFilters ? '#E1BEE7' : '#888'} />
                        <Text style={[styles.filterChipText, { marginLeft: 4 }, showAdvancedFilters && styles.filterChipTextActive]}>Filters</Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>

            {/* Advanced Filters (collapsible) */}
            <Animated.View style={[styles.advancedFilterPanel, { maxHeight: advFilterHeight, opacity: advFilterAnim }]}>
                {/* Reward Format */}
                <View style={styles.filterRow}>
                    <Text style={styles.filterLabel}>Reward</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {REWARD_FILTERS.map(r => (
                            <TouchableOpacity key={r} style={[styles.filterChipSmall, activeRewardFilter === r && styles.filterChipSmallActive]}
                                onPress={() => setActiveRewardFilter(activeRewardFilter === r ? null : r)}>
                                <Text style={[styles.filterChipSmallText, activeRewardFilter === r && { color: '#E1BEE7' }]}>
                                    {r === 'Cash' ? '₸ Cash' : r === 'Experience' ? '⭐ XP' : r === 'Combo' ? '🔥 Combo' : '⚡ Fast Track'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
                {/* Skills */}
                <View style={styles.filterRow}>
                    <Text style={styles.filterLabel}>Skills</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {SKILL_FILTERS.map(s => (
                            <TouchableOpacity key={s} style={[styles.filterChipSmall, activeSkillFilters.includes(s) && styles.filterChipSmallActive]}
                                onPress={() => toggleSkillFilter(s)}>
                                <Text style={[styles.filterChipSmallText, activeSkillFilters.includes(s) && { color: '#E1BEE7' }]}>{s}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
                {/* Work Format */}
                <View style={styles.filterRow}>
                    <Text style={styles.filterLabel}>Format</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        {FORMAT_FILTERS.map(f => (
                            <TouchableOpacity key={f} style={[styles.filterChipSmall, activeFormatFilter === f && styles.filterChipSmallActive]}
                                onPress={() => setActiveFormatFilter(activeFormatFilter === f ? null : f)}>
                                <Ionicons name={f === 'Remote' ? 'laptop-outline' : 'location-outline'} size={12} color={activeFormatFilter === f ? '#E1BEE7' : '#888'} style={{ marginRight: 4 }} />
                                <Text style={[styles.filterChipSmallText, activeFormatFilter === f && { color: '#E1BEE7' }]}>{f}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </Animated.View>

            {/* Main Content Area */}
            <ScrollView style={styles.mainScroll} contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
                {activeTab === 'For You' ? (
                    <View>
                        <Text style={styles.sectionTitle}>Curated Tasks</Text>
                        {isLoading || tasksLoading ? renderShimmer() : (
                            getFilteredTasks().length > 0 ? (
                                <FlatList
                                    data={getFilteredTasks()}
                                    keyExtractor={item => item.id}
                                    renderItem={renderTaskCard}
                                    scrollEnabled={false}
                                    contentContainerStyle={{ gap: 16 }}
                                />
                            ) : (
                                <View style={styles.emptyState}>
                                    <Ionicons name={tasks.length === 0 ? 'briefcase-outline' : 'search-outline'} size={48} color="#555" />
                                    <Text style={styles.emptyStateText}>
                                        {tasks.length === 0
                                            ? 'No tasks published yet — check back soon!'
                                            : 'No tasks match your filters'}
                                    </Text>
                                    {tasks.length > 0 && (
                                        <Text style={styles.emptyStateSub}>Try adjusting your criteria</Text>
                                    )}
                                </View>
                            )
                        )}
                    </View>
                ) : (
                    <View>
                        {/* Internship Hub Layout */}
                        <Text style={[styles.sectionTitle, { fontFamily: 'Montserrat_800ExtraBold' }]}>Internship Hub</Text>

                        <View style={styles.internshipToggleContainer}>
                            <TouchableOpacity
                                style={[styles.internToggleBtn, isLocalInternship && { backgroundColor: '#4CAF50' }]}
                                onPress={() => setIsLocalInternship(true)}
                                activeOpacity={0.8}
                            >
                                <Text style={[styles.internToggleText, isLocalInternship && { color: '#121212', fontFamily: 'Inter_700Bold' }]}>Local</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.internToggleBtn, !isLocalInternship && { backgroundColor: '#9C27B0' }]}
                                onPress={() => setIsLocalInternship(false)}
                                activeOpacity={0.8}
                            >
                                <Text style={[styles.internToggleText, !isLocalInternship && { color: '#121212', fontFamily: 'Inter_700Bold' }]}>Global</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.internContextSubtext}>
                            {isLocalInternship ? 'Showing opportunities near Astana Hub' : 'Top international remote openings'}
                        </Text>

                        <View style={{ gap: 16 }}>
                            {isLocalInternship
                                ? LOCAL_GEMS.map(item => renderInternshipCard(item, 'local'))
                                : GLOBAL_LEADERS.map(item => renderInternshipCard(item, 'global'))
                            }
                        </View>
                    </View>
                )}
            </ScrollView>

            {/* Bottom Navigation */}
            <View style={styles.bottomNav}>
                <TouchableOpacity style={styles.navItem} onPress={onBack}>
                    <Ionicons name="home" size={26} color="#9C27B0" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToSearch}>
                    <Ionicons name="search-outline" size={26} color="#888" />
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

            {/* Sidebar Overlay */}
            {isMenuOpen && (
                <TouchableOpacity
                    style={styles.sidebarOverlay}
                    activeOpacity={1}
                    onPress={() => setIsMenuOpen(false)}
                />
            )}

            {/* Left Sidebar (Gamification Hub) */}
            <Animated.View
                style={[
                    styles.leftSidebar,
                    { transform: [{ translateX: sidebarAnim }] }
                ]}
            >
                {/* Unified Balance Header */}
                <View style={styles.sidebarHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {/* Avatar with Top Region Halo or Purple Glow */}
                        <View style={[styles.avatarGlow, { shadowColor: '#9C27B0' }]}>
                            <View style={styles.avatarInner}>
                                <Ionicons name="person" size={24} color="#FFF" />
                            </View>
                        </View>
                        <View style={{ marginLeft: 16 }}>
                            <Text style={styles.userName}>{userProfile.name}</Text>
                            <Text style={styles.universityName}>{userProfile.university}</Text>
                        </View>
                    </View>
                    <TouchableOpacity onPress={() => setIsMenuOpen(false)}>
                        <Ionicons name="close" size={28} color="#666" />
                    </TouchableOpacity>
                </View>

                {/* JC Bill Header Part 2 */}
                <View style={styles.jcBillContainer}>
                    <View style={styles.jcBillPill}>
                        <View style={styles.jcCoinIcon}>
                            <Text style={styles.jcCoinText}>JC</Text>
                        </View>
                        <Text style={styles.jcBalance}>{userJC.toLocaleString()} JC</Text>
                    </View>
                    <Text style={styles.rankNameText}>{userRankName}</Text>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>

                    {/* Quick Links Menu */}
                    <View style={styles.sidebarSection}>
                        <TouchableOpacity style={styles.quickLinkBtn} onPress={() => { setIsMenuOpen(false); onNavigateToLogicQuest?.(); }}>
                            <Ionicons name="git-network-outline" size={20} color="#E1BEE7" style={{ marginRight: 12 }} />
                            <Text style={styles.quickLinkText}>LogicQuest Tree</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.quickLinkBtn} onPress={() => { setIsMenuOpen(false); onNavigateToLeaderboard?.(); }}>
                            <Ionicons name="flame" size={20} color="#00C853" style={{ marginRight: 12 }} />
                            <Text style={styles.quickLinkText}>Local Leaderboard</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.quickLinkBtn} onPress={() => { setIsMenuOpen(false); setIsSettingsOpen(true); }}>
                            <Ionicons name="settings-outline" size={20} color="#78909C" style={{ marginRight: 12 }} />
                            <Text style={styles.quickLinkText}>Settings</Text>
                        </TouchableOpacity>
                    </View>


                    {/* JumpCoin (JC) Rewards */}
                    <View style={styles.sidebarSection}>
                        <Text style={styles.sidebarSectionTitle}>JumpCoin Rewards</Text>
                        <Text style={{ color: '#888', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: -12, marginBottom: 12 }}>Redeem your JC for premium experiences</Text>
                        <View style={{ gap: 10 }}>
                            {JC_REWARDS.map(reward => (
                                <View key={reward.id} style={styles.rewardCard}>
                                    <View style={styles.rewardCardLeft}>
                                        <View style={styles.rewardIconCircle}>
                                            <Ionicons name={reward.icon} size={20} color="#E1BEE7" />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 12 }}>
                                            <Text style={styles.rewardCardTitle}>{reward.title}</Text>
                                            <Text style={styles.rewardCardDesc}>{reward.desc}</Text>
                                        </View>
                                    </View>
                                    <View style={styles.rewardCardRight}>
                                        <Text style={styles.rewardCost}>{reward.cost.toLocaleString()} JC</Text>
                                        <TouchableOpacity
                                            style={[styles.redeemBtn, userJC < reward.cost && { opacity: 0.4 }]}
                                            disabled={userJC < reward.cost}
                                        >
                                            <Text style={styles.redeemBtnText}>Redeem</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>


                </ScrollView>
            </Animated.View>

            {/* Settings Hub Overlay */}
            <SettingsHub
                visible={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                onLogout={handleLogout}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    topNav: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        marginBottom: 10,
    },
    backButton: {
        padding: 5,
        marginRight: 10,
    },
    menuButton: {
        padding: 5,
        marginLeft: 10,
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#1E1E1E',
        borderRadius: 20,
        padding: 4,
        width: 220,
    },
    tabTouch: {
        flex: 1,
    },
    tab: {
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 16,
    },
    tabText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    filterContainer: {
        paddingHorizontal: 20,
        marginTop: 5,
        marginBottom: 10,
    },
    filterScroll: {
        gap: 10,
        paddingRight: 20,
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
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        borderColor: '#9C27B0',
    },
    filterChipText: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
    },
    filterChipTextActive: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
    },
    mainScroll: {
        flex: 1,
    },
    sectionTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 20,
        color: '#FFF',
        marginBottom: 16,
    },
    sectionSub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        marginTop: -12,
        marginBottom: 16,
    },
    taskCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    taskCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    companyLogo: {
        width: 24,
        height: 24,
        borderRadius: 12,
        marginRight: 10,
    },
    companyName: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#A0A0A0',
    },
    matchBadge: {
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.4)',
    },
    matchText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        color: '#E1BEE7',
    },
    taskTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#FFF',
        marginBottom: 16,
        lineHeight: 24,
    },
    taskFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
    },
    footerItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    signalBar: {
        width: 4,
        borderRadius: 2,
    },
    footerLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
        marginLeft: 6,
    },
    rewardText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 15,
        color: '#4CAF50',
    },
    deadlineText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
    },
    internshipCard: {
        width: width * 0.65,
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
    },
    internshipHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    matchBadgeSmall: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    matchTextSmall: {
        fontFamily: 'Inter_700Bold',
        fontSize: 10,
    },
    internCompany: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#A0A0A0',
        marginBottom: 4,
    },
    internRole: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#FFF',
        marginBottom: 16,
    },
    internTags: {
        flexDirection: 'row',
        gap: 8,
    },
    internTag: {
        backgroundColor: '#2A2A2A',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    internTagText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#CCC',
    },
    shimmerCard: {
        height: 140,
        backgroundColor: '#2A2A2A',
        borderRadius: 16,
    },
    bottomNav: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 5,
    },
    profileAvatar: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#2A2A2A',
        borderWidth: 1.5,
        borderColor: '#888',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sidebarOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 100,
    },
    rightSidebar: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: width * 0.85,
        backgroundColor: 'rgba(25, 25, 25, 0.95)',
        zIndex: 101,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: 5, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 20,
        borderRightWidth: 1,
        borderRightColor: '#333',
    },
    leftSidebar: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: width * 0.85,
        backgroundColor: 'rgba(20, 20, 22, 0.95)',
        zIndex: 101,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 20,
        borderRightWidth: 1,
        borderRightColor: 'rgba(255,255,255,0.1)',
    },
    sidebarHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 30,
    },
    levelRing: {
        width: 50,
        height: 50,
        borderRadius: 25,
        borderWidth: 2,
        borderColor: '#9C27B0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInner: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
    },
    levelBadge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        backgroundColor: '#111',
        borderRadius: 10,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#9C27B0',
    },
    levelText: {
        color: '#FFF',
        fontSize: 10,
        fontFamily: 'Inter_700Bold',
    },
    userName: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        marginBottom: 4,
    },
    walletBtn: {
        borderRadius: 12,
        overflow: 'hidden',
        alignSelf: 'flex-start',
    },
    jcGradient: {
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    jcBalance: {
        color: '#111',
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
    },
    sidebarSection: {
        marginBottom: 30,
    },
    sidebarSectionTitle: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        marginBottom: 16,
    },
    quickLinkBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    quickLinkText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 15,
    },
    treeContainer: {
        paddingLeft: 10,
    },
    questNode: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 16,
        position: 'relative',
    },
    questIconCont: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    questTitle: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    questTier: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        marginTop: 2,
    },
    questConnector: {
        position: 'absolute',
        bottom: -16,
        left: 28,
        width: 2,
        height: 16,
        backgroundColor: '#444',
    },
    historyBox: {
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    historyRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
    },
    historyAction: {
        color: '#CCC',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
    },
    historyDate: {
        color: '#666',
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        marginTop: 2,
    },
    historyAmt: {
        color: '#4CAF50',
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
    },
    lbContainer: {
        gap: 10,
    },
    lbItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        padding: 12,
        borderRadius: 12,
    },
    lbItemActive: {
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
    },
    lbRank: {
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
    },
    lbName: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    lbTier: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        marginTop: 2,
    },
    lbScore: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
    },
    seeMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 16,
        paddingVertical: 10,
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
    },
    seeMoreText: {
        color: '#9C27B0',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        marginRight: 4,
    },
    // --- New Styles ---
    advancedFilterPanel: {
        paddingHorizontal: 20,
        overflow: 'hidden',
    },
    filterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    filterLabel: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 11,
        width: 55,
        marginRight: 8,
    },
    filterChipSmall: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
        backgroundColor: '#1E1E1E',
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    filterChipSmallActive: {
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        borderColor: '#9C27B0',
    },
    filterChipSmallText: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
    },
    skillChip: {
        backgroundColor: 'rgba(156, 39, 176, 0.12)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.25)',
    },
    skillChipText: {
        color: '#CE93D8',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
    },
    formatBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    formatBadgeText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
        marginLeft: 3,
    },
    rewardBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
    },
    rewardText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 12,
    },
    timeLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#888',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyStateText: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        marginTop: 16,
    },
    emptyStateSub: {
        color: '#555',
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        marginTop: 4,
    },
    questBranch: {
        color: '#9C27B0',
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        marginTop: 2,
    },
    trackPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
    },
    trackPillActive: {
        backgroundColor: 'rgba(156, 39, 176, 0.3)',
        borderColor: '#9C27B0',
    },
    trackPillText: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    rewardCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    rewardCardLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    rewardIconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    rewardCardTitle: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
    },
    rewardCardDesc: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        marginTop: 2,
    },
    rewardCardRight: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    // --- New Styles for Refined Gamification Sidebar ---
    avatarGlow: {
        padding: 4,
        borderRadius: 40,
        backgroundColor: '#1E1E1E',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 10,
    },
    universityName: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        marginTop: 2,
    },
    jcBillContainer: {
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        borderRadius: 12,
        padding: 16,
        marginHorizontal: 20,
        marginBottom: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(0, 200, 83, 0.3)',
    },
    jcBillPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginBottom: 8,
    },
    jcCoinIcon: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#00C853',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
        shadowColor: '#00C853',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 5,
        elevation: 5,
    },
    jcCoinText: {
        color: '#121212',
        fontFamily: 'Inter_700Bold',
        fontSize: 10,
    },
    jcBalance: {
        color: '#00C853',
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
    },
    rankNameText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    topRegionHalo: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(0, 200, 83, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
        borderWidth: 1,
        borderColor: '#00C853',
    },
    regionToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    regionToggleActive: {
        backgroundColor: 'rgba(0, 200, 83, 0.2)',
        borderColor: '#00C853',
    },
    regionToggleText: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
        marginLeft: 4,
    },
    // --- Styles for Internship Hub ---
    internshipToggleContainer: {
        flexDirection: 'row',
        backgroundColor: '#1E1E1E',
        borderRadius: 24,
        padding: 4,
        marginBottom: 12,
        width: '100%',
    },
    internToggleBtn: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 10,
        borderRadius: 20,
    },
    internToggleText: {
        color: '#888',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    internContextSubtext: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        marginBottom: 20,
    },
    internCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        marginBottom: 16,
    },
    internCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    internLocationWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    internCompanyName: {
        color: '#CCC',
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 14,
        marginLeft: 8,
    },
    hubMatchBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
    },
    hubMatchText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 10,
        marginLeft: 4,
    },
    internRoleTitle: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 18,
        marginBottom: 16,
    },
    internTagsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    internDetailTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2A2A2A',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
    },
    internDetailText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        marginLeft: 6,
    },
    rewardCost: {
        color: '#CE93D8',
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
    },
    redeemBtn: {
        backgroundColor: '#9C27B0',
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 12,
    },
    redeemBtnText: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 12,
    },
});
