import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions, Animated as RNAnimated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SwipeListView } from 'react-native-swipe-list-view';

const { width } = Dimensions.get('window');

// --- Mock Data ---
const INITIAL_NOTIFICATIONS = [
    {
        id: '1',
        type: 'employer',
        title: 'Solution Approved!',
        body: 'Acme Corp has approved your submission for the Python scraper task. The reward has been added to your balance.',
        timestamp: '2m ago',
        isRead: false,
        icon: 'briefcase',
        iconBg: 'rgba(0, 188, 212, 0.15)',
        iconColor: '#00BCD4'
    },
    {
        id: '2',
        type: 'task',
        title: 'New High-Match Task',
        body: 'A new 98% match task "Design Landing Page Mockup" was just posted by CreativeHub.',
        timestamp: '1h ago',
        isRead: false,
        icon: 'checkmark-circle',
        iconBg: 'rgba(76, 175, 80, 0.15)',
        iconColor: '#4CAF50'
    },
    {
        id: '3',
        type: 'employer',
        title: 'Interview Invitation',
        body: 'TechPulse invited you to an interview for the Backend Dev role next Tuesday.',
        timestamp: '3h ago',
        isRead: true,
        icon: 'briefcase',
        iconBg: 'rgba(0, 188, 212, 0.15)',
        iconColor: '#00BCD4'
    },
    {
        id: '4',
        type: 'system',
        title: 'System Update v1.2',
        body: 'Jump has been updated with new search features and a dedicated employer dashboard.',
        timestamp: 'Yesterday',
        isRead: true,
        icon: 'megaphone',
        iconBg: 'rgba(156, 39, 176, 0.15)',
        iconColor: '#E1BEE7'
    },
    {
        id: '5',
        type: 'task',
        title: 'Task Deadline Approaching',
        body: 'Your active task "Compile registry of 50 KZ legal acts" is due in 12 hours.',
        timestamp: 'Oct 14',
        isRead: true,
        icon: 'time',
        iconBg: 'rgba(255, 152, 0, 0.15)',
        iconColor: '#FF9800'
    }
];

const FILTERS = ['All', 'Tasks', 'Employers', 'System'];

export default function Notifications({ onNavigateToHome, onNavigateToSearch, onNavigateToProfile }) {
    const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
    const [activeFilter, setActiveFilter] = useState('All');

    // Filter logic
    const getFilteredNotifications = () => {
        if (activeFilter === 'All') return notifications;
        if (activeFilter === 'Tasks') return notifications.filter(n => n.type === 'task');
        if (activeFilter === 'Employers') return notifications.filter(n => n.type === 'employer');
        if (activeFilter === 'System') return notifications.filter(n => n.type === 'system');
        return notifications;
    };

    const markAllAsRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    };

    const handleNotificationPress = (id) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
        // Deep linking would happen here based on notification type
    };

    const deleteNotification = (id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const renderItem = (data, rowMap) => {
        const item = data.item;
        return (
            <TouchableOpacity
                style={styles.notificationCard}
                activeOpacity={1}
                onPress={() => handleNotificationPress(item.id)}
            >
                {/* Status Dot */}
                <View style={styles.statusDotContainer}>
                    {!item.isRead && <View style={styles.unreadDot} />}
                </View>

                {/* Category Icon */}
                <View style={[styles.iconContainer, { backgroundColor: item.iconBg }]}>
                    <Ionicons name={item.icon} size={22} color={item.iconColor} />
                </View>

                {/* Content */}
                <View style={styles.contentContainer}>
                    <View style={styles.contentHeader}>
                        <Text style={[styles.title, !item.isRead && styles.titleUnread]} numberOfLines={1}>
                            {item.title}
                        </Text>
                        <Text style={styles.timestamp}>{item.timestamp}</Text>
                    </View>
                    <Text style={[styles.body, !item.isRead && styles.bodyUnread]} numberOfLines={2}>
                        {item.body}
                    </Text>
                </View>

                {/* Action Menu (Visual only for now) */}
                <TouchableOpacity style={styles.actionMenuBtn}>
                    <Ionicons name="ellipsis-vertical" size={16} color="#666" />
                </TouchableOpacity>
            </TouchableOpacity>
        );
    };

    const renderHiddenItem = (data, rowMap) => (
        <View style={styles.rowBack}>
            <TouchableOpacity
                style={[styles.backRightBtn, styles.backRightBtnRight]}
                onPress={() => deleteNotification(data.item.id)}
            >
                <Ionicons name="trash" size={24} color="#FFF" />
                <Text style={styles.backTextWhite}>Delete</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Notifications</Text>
                <TouchableOpacity onPress={markAllAsRead}>
                    <Text style={styles.markReadText}>Mark All as Read</Text>
                </TouchableOpacity>
            </View>

            {/* Filters */}
            <View style={styles.filterWrapper}>
                <Ionicons name="filter" size={18} color="#888" style={{ marginRight: 10 }} />
                <View style={styles.filterContainer}>
                    {FILTERS.map(filter => (
                        <TouchableOpacity
                            key={filter}
                            style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}
                            onPress={() => setActiveFilter(filter)}
                        >
                            <Text style={[styles.filterChipText, activeFilter === filter && styles.filterChipTextActive]}>
                                {filter}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* List */}
            <View style={styles.listContainer}>
                {getFilteredNotifications().length > 0 ? (
                    <SwipeListView
                        data={getFilteredNotifications()}
                        keyExtractor={item => item.id}
                        renderItem={renderItem}
                        renderHiddenItem={renderHiddenItem}
                        rightOpenValue={-80}
                        disableRightSwipe
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 100 }}
                        useNativeDriver={false}
                    />
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="notifications-off-outline" size={60} color="#333" />
                        <Text style={styles.emptyStateTitle}>All caught up!</Text>
                        <Text style={styles.emptyStateSub}>You have no new notifications in this category.</Text>
                    </View>
                )}
            </View>

            {/* Bottom Navigation */}
            <View style={styles.bottomNav}>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToHome}>
                    <Ionicons name="home-outline" size={26} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToSearch}>
                    <Ionicons name="search-outline" size={26} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem}>
                    <Ionicons name="notifications" size={26} color="#9C27B0" />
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#1E1E1E',
    },
    headerTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 24,
        color: '#FFF',
    },
    markReadText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#CE93D8',
    },
    filterWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#1A1A1A',
    },
    filterContainer: {
        flexDirection: 'row',
        flex: 1,
        justifyContent: 'space-between',
    },
    filterChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    filterChipActive: {
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
    },
    filterChipText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#888',
    },
    filterChipTextActive: {
        fontFamily: 'Inter_600SemiBold',
        color: '#E1BEE7',
    },
    listContainer: {
        flex: 1,
        backgroundColor: '#121212',
    },
    notificationCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#161618',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#222',
        width: width, // Important for swipe layout
    },
    statusDotContainer: {
        width: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#00C853',
        shadowColor: '#00C853',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 4,
        elevation: 3,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 10,
    },
    contentContainer: {
        flex: 1,
        marginRight: 10,
    },
    contentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    title: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 15,
        color: '#CCC',
        flex: 1,
        marginRight: 8,
    },
    titleUnread: {
        fontFamily: 'Inter_700Bold',
        color: '#FFF',
    },
    timestamp: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
    },
    body: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        lineHeight: 20,
    },
    bodyUnread: {
        color: '#A0A0A0',
    },
    actionMenuBtn: {
        padding: 5,
        marginTop: 5,
    },
    rowBack: {
        alignItems: 'center',
        backgroundColor: '#F44336',
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingRight: 15,
    },
    backRightBtn: {
        alignItems: 'center',
        bottom: 0,
        justifyContent: 'center',
        position: 'absolute',
        top: 0,
        width: 80,
    },
    backRightBtnRight: {
        right: 0,
    },
    backTextWhite: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        marginTop: 4,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
        marginTop: 60,
    },
    emptyStateTitle: {
        fontFamily: 'Syne_700Bold',
        fontSize: 20,
        color: '#FFF',
        marginTop: 16,
        marginBottom: 8,
    },
    emptyStateSub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        textAlign: 'center',
        lineHeight: 22,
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
