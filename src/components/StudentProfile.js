import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Switch, Platform, ActivityIndicator, Modal, TextInput, Alert, Image, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../services/supabaseClient';
import * as ImagePicker from 'expo-image-picker';

export default function StudentProfile({ onNavigateToHome, onNavigateToSearch, onNavigateToNotifications, onOpenDataHub, onStartInterview, onViewAnalysis }) {
    const [isPublic, setIsPublic] = useState(true);
    const [loading, setLoading] = useState(true);
    const [profileData, setProfileData] = useState(null);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    // Edit form state
    const [editForm, setEditForm] = useState({
        full_name: '',
        username: '',
        university: '',
        bio: '',
    });

    useEffect(() => {
        fetchProfileData();
    }, []);

    const fetchProfileData = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase
                .from('student_full_view')
                .select('*')
                .eq('id', user.id)
                .maybeSingle();

            if (error) {
                console.error('Error fetching profile:', error);
                return;
            }
            if (data) setProfileData(data);
        } catch (err) {
            console.error('Profile fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    // ── Avatar Picker ──────────────────────────────────────────────
    const pickAvatar = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission needed', 'Please allow access to your photo library to set a profile picture.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
            });

            if (result.canceled || !result.assets?.[0]) return;

            setUploadingAvatar(true);
            const asset = result.assets[0];
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Create form data for upload
            const fileExt = asset.uri.split('.').pop() || 'jpg';
            const fileName = `${user.id}/avatar.${fileExt}`;

            // Read the image as blob
            const response = await fetch(asset.uri);
            const blob = await response.blob();

            // Convert blob to ArrayBuffer for Supabase upload
            const arrayBuffer = await new Response(blob).arrayBuffer();

            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(fileName, arrayBuffer, {
                    contentType: `image/${fileExt}`,
                    upsert: true,
                });

            if (uploadError) {
                console.error('Avatar upload error:', uploadError);
                Alert.alert('Upload failed', 'Could not upload your avatar. Please try again.');
                return;
            }

            // Get public URL
            const { data: urlData } = supabase.storage
                .from('avatars')
                .getPublicUrl(fileName);

            const publicUrl = urlData.publicUrl + '?t=' + Date.now(); // cache bust

            // Update profiles table
            const { error: updateError } = await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
                .eq('id', user.id);

            if (updateError) {
                console.error('Avatar URL save error:', updateError);
                Alert.alert('Error', 'Avatar uploaded but could not save URL.');
                return;
            }

            // Refresh profile
            await fetchProfileData();
            Alert.alert('Success', 'Profile picture updated!');
        } catch (err) {
            console.error('Avatar pick error:', err);
            Alert.alert('Error', 'Something went wrong while updating your avatar.');
        } finally {
            setUploadingAvatar(false);
        }
    };

    // ── Edit Profile ──────────────────────────────────────────────
    const openEditModal = () => {
        setEditForm({
            full_name: profileData?.full_name || '',
            username: profileData?.username || '',
            university: profileData?.university || '',
            bio: profileData?.bio || '',
        });
        setEditModalVisible(true);
    };

    const saveProfile = async () => {
        try {
            setSaving(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Update profiles table (full_name, username)
            const { error: profileError } = await supabase
                .from('profiles')
                .update({
                    full_name: editForm.full_name.trim() || null,
                    username: editForm.username.trim() || null,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', user.id);

            if (profileError) {
                console.error('Profile update error:', profileError);
                if (profileError.code === '23505') {
                    Alert.alert('Username taken', 'This username is already in use. Please choose another.');
                } else {
                    Alert.alert('Error', 'Could not update profile. Please try again.');
                }
                return;
            }

            // Update student_profiles table (university, bio)
            const { error: studentError } = await supabase
                .from('student_profiles')
                .update({
                    university: editForm.university.trim() || null,
                    bio: editForm.bio.trim() || null,
                    updated_at: new Date().toISOString(),
                })
                .eq('profile_id', user.id);

            if (studentError) {
                console.error('Student profile update error:', studentError);
            }

            setEditModalVisible(false);
            await fetchProfileData();
            Alert.alert('Saved', 'Your profile has been updated.');
        } catch (err) {
            console.error('Save profile error:', err);
            Alert.alert('Error', 'Something went wrong.');
        } finally {
            setSaving(false);
        }
    };

    // ── Derived Data ──────────────────────────────────────────────
    const identity = {
        name: profileData?.full_name || profileData?.username || 'Student',
        role: profileData?.current_rank
            ? `${profileData.current_rank.charAt(0).toUpperCase() + profileData.current_rank.slice(1)} Rank`
            : 'Newcomer',
        university: profileData?.university || 'University not set',
        isVerified: true,
        avatarUrl: profileData?.avatar_url || null,
    };

    const analytics = {
        strengths: profileData?.strengths || [],
        weaknesses: profileData?.weaknesses || [],
        projections: profileData?.future_projections || { status: 'Pending Analysis' },
        marketScore: profileData?.market_relevance_score || 0,
        lastUpdate: profileData?.last_ai_update,
    };

    const performance = {
        jumpcoins: profileData?.jumpcoins_balance || 0,
        roadmapProgress: profileData?.roadmap_progress_pct || 0,
        isPeer: profileData?.is_p2p_reviewer || false,
    };

    // Loading skeleton
    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.topBar}>
                    <Text style={styles.topBarTitle}>Hub</Text>
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#9C27B0" />
                    <Text style={styles.loadingText}>Loading your profile...</Text>
                </View>
            </SafeAreaView>
        );
    }

    const renderIdentitySection = () => (
        <View style={styles.sectionContainer}>
            <View style={styles.identityHeader}>
                <View style={styles.avatarWrapper}>
                    <LinearGradient
                        colors={['#9C27B0', '#4A00E0']}
                        style={styles.avatarGradientBorder}
                    >
                        <View style={styles.avatarInner}>
                            {identity.avatarUrl ? (
                                <Image
                                    source={{ uri: identity.avatarUrl }}
                                    style={styles.avatarImage}
                                />
                            ) : (
                                <Ionicons name="person" size={40} color="#FFF" />
                            )}
                        </View>
                    </LinearGradient>
                    <TouchableOpacity style={styles.editAvatarBtn} onPress={pickAvatar} disabled={uploadingAvatar}>
                        {uploadingAvatar ? (
                            <ActivityIndicator size={12} color="#FFF" />
                        ) : (
                            <Ionicons name="camera" size={14} color="#FFF" />
                        )}
                    </TouchableOpacity>
                </View>

                <View style={styles.infoWrapper}>
                    <View style={styles.nameRow}>
                        <Text style={styles.userName}>{identity.name}</Text>
                        {identity.isVerified && (
                            <Ionicons name="checkmark-circle" size={18} color="#00C853" style={{ marginLeft: 6 }} />
                        )}
                    </View>
                    <Text style={styles.userRole}>{identity.role}</Text>
                    <Text style={styles.userEmail}>{identity.university}</Text>
                </View>
            </View>

            <View style={styles.identityControls}>
                <TouchableOpacity style={styles.editProfileBtn} onPress={openEditModal}>
                    <Text style={styles.editProfileText}>Edit Profile</Text>
                </TouchableOpacity>

                <View style={styles.visibilityToggle}>
                    <Text style={styles.visibilityLabel}>Public Profile</Text>
                    <Switch
                        value={isPublic}
                        onValueChange={setIsPublic}
                        trackColor={{ false: "#333", true: "#00C853" }}
                        thumbColor={"#FFF"}
                    />
                </View>
            </View>
        </View>
    );

    const renderEditModal = () => (
        <Modal
            visible={editModalVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setEditModalVisible(false)}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalOverlay}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Edit Profile</Text>
                        <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                            <Ionicons name="close" size={24} color="#888" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
                        <Text style={styles.inputLabel}>Full Name</Text>
                        <TextInput
                            style={styles.textInput}
                            value={editForm.full_name}
                            onChangeText={(text) => setEditForm(prev => ({ ...prev, full_name: text }))}
                            placeholder="Enter your full name"
                            placeholderTextColor="#555"
                            autoCapitalize="words"
                        />

                        <Text style={styles.inputLabel}>Username</Text>
                        <TextInput
                            style={styles.textInput}
                            value={editForm.username}
                            onChangeText={(text) => setEditForm(prev => ({ ...prev, username: text }))}
                            placeholder="Choose a username"
                            placeholderTextColor="#555"
                            autoCapitalize="none"
                        />

                        <Text style={styles.inputLabel}>University</Text>
                        <TextInput
                            style={styles.textInput}
                            value={editForm.university}
                            onChangeText={(text) => setEditForm(prev => ({ ...prev, university: text }))}
                            placeholder="Your university or institution"
                            placeholderTextColor="#555"
                        />

                        <Text style={styles.inputLabel}>Bio</Text>
                        <TextInput
                            style={[styles.textInput, styles.textArea]}
                            value={editForm.bio}
                            onChangeText={(text) => setEditForm(prev => ({ ...prev, bio: text }))}
                            placeholder="Tell us about yourself..."
                            placeholderTextColor="#555"
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                        />
                    </ScrollView>

                    <TouchableOpacity
                        style={[styles.saveButton, saving && { opacity: 0.6 }]}
                        onPress={saveProfile}
                        disabled={saving}
                    >
                        <LinearGradient
                            colors={['#9C27B0', '#7B1FA2']}
                            style={styles.saveButtonGradient}
                        >
                            {saving ? (
                                <ActivityIndicator size="small" color="#FFF" />
                            ) : (
                                <Text style={styles.saveButtonText}>Save Changes</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );

    const renderAnalyticsSection = () => {
        const isPending = analytics.projections?.status === 'Pending Analysis';

        return (
            <View style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>AI-Generated Analytics</Text>
                    <Ionicons name="lock-closed" size={16} color="#888" style={{ marginLeft: 8 }} />
                </View>
                <Text style={styles.sectionSub}>Immutable assessment based on platform activity.</Text>

                {/* Market Relevance Score Gauge */}
                <View style={[styles.card, styles.analyticsCard]}>
                    <View style={styles.analyticsHeader}>
                        <Ionicons name="pulse" size={18} color="#00BCD4" />
                        <Text style={styles.cardTitle}>Market Relevance</Text>
                    </View>
                    <View style={styles.scoreGauge}>
                        <Text style={styles.scoreValue}>{analytics.marketScore}</Text>
                        <Text style={styles.scoreLabel}>/100</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                        <LinearGradient
                            colors={analytics.marketScore > 60 ? ['#00C853', '#00E676'] : ['#FF9800', '#F44336']}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                            style={[styles.progressBarFill, { width: `${analytics.marketScore}%` }]}
                        />
                    </View>
                    {analytics.lastUpdate && (
                        <Text style={styles.lastUpdateText}>
                            Last updated: {new Date(analytics.lastUpdate).toLocaleDateString()}
                        </Text>
                    )}
                </View>

                {/* Strengths */}
                <View style={[styles.card, styles.analyticsCard]}>
                    <View style={styles.analyticsHeader}>
                        <Ionicons name="bar-chart" size={18} color="#9C27B0" />
                        <Text style={styles.cardTitle}>Verified Strengths</Text>
                    </View>
                    {analytics.strengths.length > 0 ? (
                        <View style={styles.wordCloud}>
                            {analytics.strengths.map((skill, index) => (
                                <View key={index} style={styles.skillChip}>
                                    <Text style={styles.skillText}>{skill}</Text>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.pendingText}>
                            {isPending ? '🔬 Complete an AI Interview to unlock' : 'No strengths identified yet'}
                        </Text>
                    )}
                </View>

                {/* Growth Areas */}
                <View style={[styles.card, styles.analyticsCard]}>
                    <View style={styles.analyticsHeader}>
                        <Ionicons name="trending-down" size={18} color="#F44336" />
                        <Text style={styles.cardTitle}>Growth Areas</Text>
                    </View>
                    {analytics.weaknesses.length > 0 ? (
                        <View style={styles.wordCloud}>
                            {analytics.weaknesses.map((skill, index) => (
                                <View key={index} style={[styles.skillChip, styles.skillChipWeak]}>
                                    <Text style={[styles.skillText, styles.skillTextWeak]}>{skill}</Text>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.pendingText}>
                            {isPending ? '🔬 Complete an AI Interview to unlock' : 'No growth areas identified yet'}
                        </Text>
                    )}
                </View>

                {/* Future Projections */}
                <View style={[styles.card, styles.analyticsCard]}>
                    <View style={styles.analyticsHeader}>
                        <Ionicons name="compass" size={18} color="#00BCD4" />
                        <Text style={styles.cardTitle}>Future Projections</Text>
                    </View>
                    {isPending ? (
                        <Text style={styles.pendingText}>🔬 Complete an AI Interview to unlock career projections</Text>
                    ) : (
                        <View>
                            {analytics.projections.roles?.length > 0 ? (
                                <View>
                                    <Text style={styles.projectionLabel}>💼 Matched Roles</Text>
                                    <View style={styles.wordCloud}>
                                        {analytics.projections.roles.map((role, i) => (
                                            <View key={i} style={styles.roleChip}>
                                                <Text style={styles.roleChipText}>{role.icon} {role.title} ({role.score}%)</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            ) : (
                                <View>
                                    {analytics.projections.short_term && (
                                        <View style={styles.projectionRow}>
                                            <Text style={styles.projectionLabel}>📅 6 months</Text>
                                            <Text style={styles.projectionText}>{analytics.projections.short_term}</Text>
                                        </View>
                                    )}
                                    {analytics.projections.mid_term && (
                                        <View style={styles.projectionRow}>
                                            <Text style={styles.projectionLabel}>📆 1-2 years</Text>
                                            <Text style={styles.projectionText}>{analytics.projections.mid_term}</Text>
                                        </View>
                                    )}
                                    {analytics.projections.long_term && (
                                        <View style={styles.projectionRow}>
                                            <Text style={styles.projectionLabel}>🎯 3-5 years</Text>
                                            <Text style={styles.projectionText}>{analytics.projections.long_term}</Text>
                                        </View>
                                    )}
                                </View>
                            )}
                        </View>
                    )}
                </View>
            </View>
        );
    };

    const renderPerformanceSection = () => (
        <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Performance & Tracking</Text>

            {/* JumpCoins & Stats */}
            <View style={styles.card}>
                <Text style={styles.cardTitle}>Trophy Case</Text>
                <View style={styles.metricsGrid}>
                    <View style={styles.metricItem}>
                        <Text style={[styles.metricValue, { color: '#9C27B0' }]}>
                            {performance.jumpcoins.toLocaleString()}
                        </Text>
                        <Text style={styles.metricLabel}>JumpCoins</Text>
                    </View>
                    <View style={styles.metricItem}>
                        <Text style={[styles.metricValue, { color: '#00BCD4' }]}>
                            {analytics.marketScore}
                        </Text>
                        <Text style={styles.metricLabel}>Market Score</Text>
                    </View>
                    <View style={styles.metricItem}>
                        <Text style={[styles.metricValue, { color: performance.isPeer ? '#00C853' : '#888' }]}>
                            {performance.isPeer ? '✓' : '✗'}
                        </Text>
                        <Text style={styles.metricLabel}>P2P Reviewer</Text>
                    </View>
                </View>
                <View style={styles.badgesContainer}>
                    <View style={styles.badgePlaceholder}><Ionicons name="star" size={24} color="#FFD700" /></View>
                    <View style={styles.badgePlaceholder}><Ionicons name="rocket" size={24} color="#FF5722" /></View>
                    <View style={styles.badgePlaceholder}><Ionicons name="shield-checkmark" size={24} color="#4CAF50" /></View>
                </View>
            </View>

            {/* Active Path */}
            <View style={[styles.card, { marginBottom: 30 }]}>
                <Text style={styles.cardTitle}>Active Path</Text>
                <View style={styles.roadmapProgressCont}>
                    <View style={styles.roadmapHeader}>
                        <Text style={styles.roadmapLabel}>Career Roadmap</Text>
                        <Text style={styles.roadmapPercentage}>{performance.roadmapProgress}%</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFillSolid, { width: `${performance.roadmapProgress}%` }]} />
                    </View>
                </View>
            </View>
        </View>
    );

    // ── Quick Actions ──────────────────────────────────────────────
    const renderQuickActions = () => (
        <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <Text style={styles.sectionSubtitle}>Strengthen your profile</Text>

            <View style={styles.quickActionsGrid}>
                <TouchableOpacity
                    style={styles.quickAction}
                    onPress={onOpenDataHub}
                >
                    <View style={[styles.quickActionIcon, { backgroundColor: 'rgba(156, 39, 176, 0.15)' }]}>
                        <Ionicons name="cloud-upload-outline" size={22} color="#CE93D8" />
                    </View>
                    <Text style={styles.quickActionTitle}>Data Hub</Text>
                    <Text style={styles.quickActionDesc}>CV, URLs, Social</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.quickAction}
                    onPress={onStartInterview}
                >
                    <View style={[styles.quickActionIcon, { backgroundColor: 'rgba(0, 200, 83, 0.12)' }]}>
                        <Ionicons name="mic-outline" size={22} color="#00C853" />
                    </View>
                    <Text style={styles.quickActionTitle}>Interview</Text>
                    <Text style={styles.quickActionDesc}>AI Assessment</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.quickAction}
                    onPress={onViewAnalysis}
                >
                    <View style={[styles.quickActionIcon, { backgroundColor: 'rgba(0, 188, 212, 0.12)' }]}>
                        <Ionicons name="analytics-outline" size={22} color="#00BCD4" />
                    </View>
                    <Text style={styles.quickActionTitle}>Analysis</Text>
                    <Text style={styles.quickActionDesc}>View Results</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.topBar}>
                <Text style={styles.topBarTitle}>Hub</Text>
                <TouchableOpacity onPress={fetchProfileData}>
                    <Ionicons name="refresh-outline" size={24} color="#FFF" />
                </TouchableOpacity>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {renderIdentitySection()}
                {renderQuickActions()}
                {renderAnalyticsSection()}
                {renderPerformanceSection()}
            </ScrollView>

            {renderEditModal()}

            {/* Bottom Navigation */}
            <View style={styles.bottomNav}>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToHome}>
                    <Ionicons name="home-outline" size={26} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToSearch}>
                    <Ionicons name="search-outline" size={26} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={onNavigateToNotifications}>
                    <Ionicons name="notifications-outline" size={26} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem}>
                    <View style={[styles.profileAvatar, styles.profileAvatarActive]}>
                        {identity.avatarUrl ? (
                            <Image source={{ uri: identity.avatarUrl }} style={styles.navAvatarImage} />
                        ) : (
                            <Ionicons name="person" size={16} color="#FFF" />
                        )}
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
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 10,
    },
    topBarTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 24,
        color: '#FFF',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontFamily: 'Inter_400Regular',
        color: '#888',
        marginTop: 12,
        fontSize: 14,
    },
    scrollContent: {
        paddingBottom: 100,
    },
    sectionContainer: {
        paddingHorizontal: 20,
        marginTop: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    sectionTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 20,
        color: '#FFF',
        marginBottom: 4,
    },
    sectionSub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#888',
        marginBottom: 16,
    },
    // --- Identity ---
    identityHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    avatarWrapper: {
        marginRight: 20,
        position: 'relative',
    },
    avatarGradientBorder: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 3,
    },
    avatarInner: {
        width: '100%',
        height: '100%',
        backgroundColor: '#2A2A2A',
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#121212',
    },
    editAvatarBtn: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#00C853',
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#121212',
    },
    infoWrapper: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 18,
        color: '#FFF',
    },
    userRole: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#CE93D8',
        marginBottom: 2,
    },
    userEmail: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#888',
    },
    identityControls: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    editProfileBtn: {
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        borderWidth: 1,
        borderColor: '#9C27B0',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    editProfileText: {
        fontFamily: 'Inter_600SemiBold',
        color: '#E1BEE7',
        fontSize: 14,
    },
    visibilityToggle: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    visibilityLabel: {
        fontFamily: 'Inter_400Regular',
        color: '#888',
        fontSize: 13,
        marginRight: 8,
    },
    // --- Analytics ---
    card: {
        backgroundColor: '#1E1E1E',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    analyticsCard: {
        backgroundColor: '#161618',
        borderColor: 'rgba(156, 39, 176, 0.2)',
    },
    analyticsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
        marginLeft: 8,
    },
    scoreGauge: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: 12,
    },
    scoreValue: {
        fontFamily: 'Syne_800ExtraBold',
        fontSize: 48,
        color: '#FFF',
    },
    scoreLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 18,
        color: '#888',
        marginLeft: 4,
    },
    lastUpdateText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#555',
        marginTop: 8,
    },
    wordCloud: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    skillChip: {
        backgroundColor: 'rgba(0, 200, 83, 0.15)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        marginRight: 8,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: 'rgba(0, 200, 83, 0.3)',
    },
    skillText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        color: '#00C853',
    },
    skillChipWeak: {
        backgroundColor: 'rgba(244, 67, 54, 0.1)',
        borderColor: 'rgba(244, 67, 54, 0.3)',
    },
    skillTextWeak: {
        color: '#F44336',
    },
    pendingText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        fontStyle: 'italic',
    },
    projectionRow: {
        marginBottom: 16,
    },
    projectionLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#CE93D8',
        marginBottom: 4,
    },
    projectionText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#CCC',
        lineHeight: 22,
    },
    roleChip: {
        backgroundColor: 'rgba(0, 188, 212, 0.15)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        marginRight: 8,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: 'rgba(0, 188, 212, 0.3)',
    },
    roleChipText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        color: '#00BCD4',
    },
    // --- Performance ---
    metricsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 12,
        marginBottom: 20,
    },
    metricItem: {
        alignItems: 'center',
    },
    metricValue: {
        fontFamily: 'Syne_800ExtraBold',
        fontSize: 22,
        color: '#FFF',
        marginBottom: 4,
    },
    metricLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
    },
    badgesContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingTop: 16,
    },
    badgePlaceholder: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#2A2A2A',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    roadmapProgressCont: {
        marginTop: 12,
        marginBottom: 20,
    },
    roadmapHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    roadmapLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#CCC',
    },
    roadmapPercentage: {
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        color: '#00C853',
    },
    progressBarBg: {
        height: 8,
        backgroundColor: '#333',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    progressBarFillSolid: {
        height: '100%',
        backgroundColor: '#00C853',
    },
    // --- Bottom Nav ---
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
    },
    profileAvatarActive: {
        backgroundColor: '#9C27B0',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        borderRadius: 40,
    },
    navAvatarImage: {
        width: 28,
        height: 28,
        borderRadius: 14,
    },
    // --- Edit Profile Modal ---
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#1A1A1A',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '85%',
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.2)',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 24,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
    },
    modalTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 20,
        color: '#FFF',
    },
    modalBody: {
        paddingHorizontal: 24,
        paddingTop: 20,
    },
    inputLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#CE93D8',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    textInput: {
        backgroundColor: '#252525',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        color: '#FFF',
        fontFamily: 'Inter_400Regular',
        borderWidth: 1,
        borderColor: '#333',
        marginBottom: 20,
    },
    textArea: {
        minHeight: 100,
        paddingTop: 14,
    },
    saveButton: {
        margin: 24,
        borderRadius: 12,
        overflow: 'hidden',
    },
    saveButtonGradient: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    saveButtonText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
    },

    // --- Quick Actions ---
    sectionSubtitle: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#888',
        marginBottom: 16,
    },
    quickActionsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    quickAction: {
        flex: 1,
        backgroundColor: 'rgba(30, 30, 30, 0.6)',
        borderWidth: 1,
        borderColor: '#2A2A2A',
        borderRadius: 14,
        padding: 14,
        marginHorizontal: 4,
        alignItems: 'center',
    },
    quickActionIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    quickActionTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
        color: '#FFF',
        textAlign: 'center',
    },
    quickActionDesc: {
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        color: '#888',
        textAlign: 'center',
        marginTop: 3,
    },
});
