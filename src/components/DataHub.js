import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Dimensions, Animated, TextInput, ScrollView, Platform, Alert, ActivityIndicator,  } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabaseClient';
import * as DocumentPicker from 'expo-document-picker';

const { width } = Dimensions.get('window');

export default function DataHub({ onBack, onFinish }) {
    // --- States for each module ---
    const [resumeFileName, setResumeFileName] = useState(null);
    const [resumeUrl, setResumeUrl] = useState(null);
    const [uploadingResume, setUploadingResume] = useState(false);
    const [cvText, setCvText] = useState('');
    const [showCvTextInput, setShowCvTextInput] = useState(false);

    const [githubUrl, setGithubUrl] = useState('');
    const [githubData, setGithubData] = useState(null);
    const [githubRepos, setGithubRepos] = useState([]);
    const [fetchingGithub, setFetchingGithub] = useState(false);

    const [portfolioUrl, setPortfolioUrl] = useState('');
    const [linkedInUrl, setLinkedInUrl] = useState('');
    const [personalWebUrl, setPersonalWebUrl] = useState('');
    const [socialPresenceUrl, setSocialPresenceUrl] = useState('');
    const [detectedPlatform, setDetectedPlatform] = useState(null);

    const [isLoading, setIsLoading] = useState(false);
    const [analysisStep, setAnalysisStep] = useState('');
    const [initialLoading, setInitialLoading] = useState(true);

    // Load existing data on mount
    useEffect(() => {
        const fetchIntegrations = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data, error } = await supabase
                    .from('user_data_integrations')
                    .select('*')
                    .eq('user_id', user.id)
                    .maybeSingle();

                if (data) {
                    if (data.resume_url) {
                        setResumeUrl(data.resume_url);
                        // Extract filename from URL
                        const parts = data.resume_url.split('/');
                        const name = parts[parts.length - 1]?.split('?')[0] || 'resume';
                        setResumeFileName(name);
                    }
                    if (data.github_url) setGithubUrl(data.github_url);
                    if (data.github_data && Object.keys(data.github_data).length > 0) setGithubData(data.github_data);
                    if (data.portfolio_url) setPortfolioUrl(data.portfolio_url);
                    if (data.linkedin_url) setLinkedInUrl(data.linkedin_url);
                    if (data.website_url) setPersonalWebUrl(data.website_url);
                    if (data.social_url) {
                        setSocialPresenceUrl(data.social_url);
                        detectSocialPlatform(data.social_url);
                    }
                }
            } catch (err) {
                console.error('[DataHub] Error fetching integrations:', err);
            } finally {
                setInitialLoading(false);
            }
        };
        fetchIntegrations();
    }, []);

    // --- Progress Bar Logic ---
    const totalModules = 6;
    const completedModules = [
        !!resumeUrl || cvText.length > 50,
        githubUrl.length > 5,
        portfolioUrl.length > 5,
        linkedInUrl.length > 5,
        personalWebUrl.length > 5,
        socialPresenceUrl.length > 3
    ].filter(Boolean).length;

    const profileStrength = Math.round((completedModules / totalModules) * 100);

    const [progressAnim] = useState(new Animated.Value(0));

    useEffect(() => {
        Animated.timing(progressAnim, {
            toValue: profileStrength,
            duration: 500,
            useNativeDriver: false,
        }).start();
    }, [profileStrength]);

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%'],
    });

    // ── Resume/CV Upload ──────────────────────────────────────────
    const pickResume = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: [
                    'application/pdf',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                ],
                copyToCacheDirectory: true,
            });

            if (result.canceled || !result.assets?.[0]) return;

            setUploadingResume(true);
            const asset = result.assets[0];
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            const fileExt = asset.name?.split('.').pop() || 'pdf';
            const fileName = `${user.id}/resume.${fileExt}`;

            // Read the file as blob
            const response = await fetch(asset.uri);
            const blob = await response.blob();
            const arrayBuffer = await new Response(blob).arrayBuffer();

            const { error: uploadError } = await supabase.storage
                .from('resumes')
                .upload(fileName, arrayBuffer, {
                    contentType: asset.mimeType || 'application/pdf',
                    upsert: true,
                });

            if (uploadError) {
                console.error('[DataHub] Resume upload error:', uploadError);
                Alert.alert('Upload failed', uploadError.message || 'Could not upload your resume.');
                return;
            }

            const { data: urlData } = supabase.storage
                .from('resumes')
                .getPublicUrl(fileName);

            const publicUrl = urlData.publicUrl + '?t=' + Date.now();
            setResumeUrl(publicUrl);
            setResumeFileName(asset.name || `resume.${fileExt}`);
            Alert.alert('Uploaded', `"${asset.name}" uploaded successfully!`);
        } catch (err) {
            console.error('[DataHub] Resume pick error:', err);
            Alert.alert('Error', 'Something went wrong while uploading your resume.');
        } finally {
            setUploadingResume(false);
        }
    };

    // ── GitHub Profile + Repos Fetch ──────────────────────────────
    const extractGithubUsername = (input) => {
        let username = input.trim();
        const match = username.match(/github\.com\/([A-Za-z0-9_-]+)/);
        if (match) username = match[1];
        username = username.split('/')[0].split('?')[0];
        return username;
    };

    const fetchGithubProfile = useCallback(async () => {
        if (!githubUrl || githubUrl.length < 3) return;
        const username = extractGithubUsername(githubUrl);
        if (!username || username.length < 1) return;

        setFetchingGithub(true);
        try {
            // Fetch profile
            const profileRes = await fetch(`https://api.github.com/users/${username}`);
            if (!profileRes.ok) {
                setGithubData({ error: profileRes.status === 404 ? 'User not found' : `API error (${profileRes.status})` });
                return;
            }

            const data = await profileRes.json();
            const profile = {
                login: data.login,
                name: data.name,
                bio: data.bio,
                public_repos: data.public_repos,
                followers: data.followers,
                following: data.following,
                avatar_url: data.avatar_url,
                html_url: data.html_url,
                created_at: data.created_at,
            };
            setGithubData(profile);

            // Fetch top repos (sorted by stars)
            const reposRes = await fetch(`https://api.github.com/users/${username}/repos?sort=stars&per_page=5`);
            if (reposRes.ok) {
                const repos = await reposRes.json();
                setGithubRepos(repos.map(r => ({
                    name: r.name,
                    description: r.description,
                    language: r.language,
                    stars: r.stargazers_count,
                    forks: r.forks_count,
                    html_url: r.html_url,
                })));
            }

            console.log('[DataHub] GitHub profile + repos fetched:', profile.login);
        } catch (err) {
            console.error('[DataHub] GitHub fetch error:', err);
            setGithubData({ error: 'Network error' });
        } finally {
            setFetchingGithub(false);
        }
    }, [githubUrl]);

    // ── Social Platform Detection ────────────────────────────────
    const detectSocialPlatform = (url) => {
        const lower = (url || '').toLowerCase();
        if (lower.includes('instagram') || lower.includes('instagr.am')) {
            setDetectedPlatform({ name: 'Instagram', icon: 'logo-instagram', color: '#E4405F' });
        } else if (lower.includes('twitter') || lower.includes('x.com')) {
            setDetectedPlatform({ name: 'X (Twitter)', icon: 'logo-twitter', color: '#1DA1F2' });
        } else if (lower.includes('tiktok')) {
            setDetectedPlatform({ name: 'TikTok', icon: 'musical-notes', color: '#FF0050' });
        } else if (lower.includes('facebook') || lower.includes('fb.com')) {
            setDetectedPlatform({ name: 'Facebook', icon: 'logo-facebook', color: '#1877F2' });
        } else if (lower.includes('youtube')) {
            setDetectedPlatform({ name: 'YouTube', icon: 'logo-youtube', color: '#FF0000' });
        } else if (lower.startsWith('@')) {
            setDetectedPlatform({ name: 'Social', icon: 'at', color: '#888' });
        } else {
            setDetectedPlatform(null);
        }
    };

    // ── URL Validation ──────────────────────────────────────────
    const isValidUrl = (url) => {
        if (!url || url.length < 5) return false;
        return /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(url) || url.includes('.');
    };

    const isValidLinkedIn = (url) => {
        if (!url || url.length < 10) return false;
        return /linkedin\.com\/in\/[\w-]+/i.test(url) || /linkedin\.com\/company\/[\w-]+/i.test(url);
    };

    // Language color mapping for GitHub
    const LANG_COLORS = {
        JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
        Java: '#b07219', 'C++': '#f34b7d', Go: '#00ADD8', Rust: '#dea584',
        Ruby: '#701516', PHP: '#4F5D95', Swift: '#F05138', Kotlin: '#A97BFF',
        Dart: '#00B4AB', HTML: '#e34c26', CSS: '#563d7c', null: '#888',
    };

    // ── Complete Integration ──────────────────────────────────────
    const handleCompleteIntegration = async () => {
        setIsLoading(true);
        setAnalysisStep('Saving integrations...');
        try {
            // Refresh session
            const { data: { session } } = await supabase.auth.refreshSession();
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('User session not found.');

            // 1. Save all integrations to DB
            const githubDataClean = githubData && !githubData.error ? {
                ...githubData,
                repos: githubRepos,
            } : {};

            const updates = {
                user_id: user.id,
                resume_url: resumeUrl || null,
                github_url: githubUrl || null,
                github_data: githubDataClean,
                portfolio_url: portfolioUrl || null,
                linkedin_url: linkedInUrl || null,
                website_url: personalWebUrl || null,
                social_url: socialPresenceUrl || null,
                updated_at: new Date().toISOString(),
            };

            const { error } = await supabase
                .from('user_data_integrations')
                .upsert(updates, { onConflict: 'user_id' });

            if (error) throw error;

            // 2. Always trigger AI analysis with ALL collected data
            setAnalysisStep('Analyzing your professional profile...');

            // Build comprehensive data summary from all modules
            const dataSummary = [];

            if (cvText.length > 10) {
                dataSummary.push(`=== CV / RESUME TEXT ===\n${cvText}`);
            }
            if (resumeUrl) {
                dataSummary.push(`Resume file uploaded: ${resumeFileName || 'resume'}`);
            }
            if (githubData && !githubData.error) {
                dataSummary.push(`=== GITHUB PROFILE ===\nUsername: ${githubData.login}\nName: ${githubData.name || 'N/A'}\nBio: ${githubData.bio || 'N/A'}\nPublic Repos: ${githubData.public_repos}\nFollowers: ${githubData.followers}`);
                if (githubRepos.length > 0) {
                    const reposSummary = githubRepos.map(r =>
                        `- ${r.name} (${r.language || 'Unknown'}) ⭐${r.stars} — ${r.description || 'No description'}`
                    ).join('\n');
                    dataSummary.push(`Top Repositories:\n${reposSummary}`);
                }
            }
            if (portfolioUrl) dataSummary.push(`Portfolio: ${portfolioUrl}`);
            if (linkedInUrl) dataSummary.push(`LinkedIn: ${linkedInUrl}`);
            if (personalWebUrl) dataSummary.push(`Personal Website: ${personalWebUrl}`);
            if (socialPresenceUrl) dataSummary.push(`Social: ${socialPresenceUrl}${detectedPlatform ? ` (${detectedPlatform.name})` : ''}`);

            const fullDataText = dataSummary.join('\n\n');

            if (fullDataText.length > 20) {
                try {
                    const { data: analysisResult, error: analysisError } = await supabase.functions.invoke('analyze-user', {
                        body: {
                            student_id: user.id,
                            cv_text: fullDataText,
                            github_links: githubData && !githubData.error ? [githubData.html_url] : [],
                            interview_transcript: '',
                        }
                    });

                    if (analysisError) {
                        console.error('[DataHub] Analysis error:', analysisError);
                    } else {
                        console.log('[DataHub] AI analysis completed successfully');
                    }
                } catch (analysisErr) {
                    console.error('[DataHub] Analysis error (non-fatal):', analysisErr);
                }
            }

            setAnalysisStep('');
            Alert.alert(
                'Integration Complete! ✓',
                `Profile Strength: ${profileStrength}%\n${completedModules} of ${totalModules} modules connected.\n\nYour AI profile analysis has been updated!`,
                [{ text: 'Continue', onPress: () => { if (onFinish) onFinish(); } }]
            );
        } catch (err) {
            console.error('[DataHub] Save error:', err);
            Alert.alert('Error saving data', err.message);
        } finally {
            setIsLoading(false);
            setAnalysisStep('');
        }
    };

    // ── Render Helpers ──────────────────────────────────────────
    const renderUrlInput = (value, setValue, placeholder, icon) => (
        <View style={styles.inputWrapper}>
            <TextInput
                style={[styles.textInput, isValidUrl(value) && styles.textInputValid]}
                placeholder={placeholder}
                placeholderTextColor="#555"
                value={value}
                onChangeText={setValue}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
            />
            {isValidUrl(value) && (
                <View style={styles.validationBadge}>
                    <Ionicons name="checkmark-circle" size={18} color="#4CAF50" />
                </View>
            )}
        </View>
    );

    if (initialLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#9C27B0" />
                    <Text style={{ color: '#888', marginTop: 12, fontFamily: 'Inter_400Regular' }}>Loading your integrations...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>

            {/* HEADER */}
            <View style={styles.header}>
                <View style={styles.headerTopRow}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#FFF" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Data Hub</Text>
                    <View style={{ width: 40 }} />
                </View>

                <View style={styles.progressContainer}>
                    <View style={styles.progressTextRow}>
                        <Text style={styles.progressLabel}>Profile Strength</Text>
                        <Text style={[
                            styles.progressValue,
                            profileStrength >= 80 && { color: '#00C853' },
                            profileStrength >= 50 && profileStrength < 80 && { color: '#FF9800' },
                            profileStrength < 50 && { color: '#F44336' },
                        ]}>{profileStrength}%</Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                        <Animated.View style={[styles.progressBarFill, { width: progressWidth }]}>
                            <LinearGradient
                                colors={profileStrength >= 60 ? ['#4CAF50', '#00C853'] : ['#FF9800', '#F44336']}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                style={{ flex: 1, borderRadius: 4 }}
                            />
                        </Animated.View>
                    </View>
                </View>
            </View>

            {/* SCROLLABLE MODULES */}
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <Text style={styles.sectionDescription}>
                    Connect your professional data sources. Each module strengthens your profile for better matching.
                </Text>

                {/* ── 1. Resume / CV ────────────────────────────────────── */}
                <View style={[styles.card, (resumeUrl || cvText.length > 50) && styles.cardComplete]}>
                    <View style={styles.cardInfo}>
                        <View style={[styles.cardIconBox, { backgroundColor: 'rgba(156, 39, 176, 0.15)' }]}>
                            <Ionicons name="document-text" size={22} color="#CE93D8" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>Resume / CV</Text>
                            <Text style={styles.cardDesc}>Upload a file or paste your CV text below.</Text>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={[styles.uploadButton, resumeUrl && styles.uploadButtonSuccess]}
                        onPress={pickResume}
                        disabled={uploadingResume}
                    >
                        {uploadingResume ? (
                            <ActivityIndicator size="small" color="#9C27B0" />
                        ) : (
                            <View style={styles.uploadInner}>
                                <Ionicons name={resumeUrl ? 'checkmark-circle' : 'cloud-upload-outline'} size={18} color={resumeUrl ? '#4CAF50' : '#9C27B0'} />
                                <Text style={[styles.uploadButtonText, resumeUrl && { color: '#4CAF50' }]}>
                                    {resumeFileName ? `${resumeFileName} ✓` : 'Upload PDF / DOCX'}
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Paste CV Text Toggle */}
                    <TouchableOpacity
                        style={styles.cvToggleBtn}
                        onPress={() => setShowCvTextInput(!showCvTextInput)}
                    >
                        <Ionicons name={showCvTextInput ? 'chevron-up' : 'create-outline'} size={16} color="#888" />
                        <Text style={styles.cvToggleText}>
                            {showCvTextInput ? 'Hide text input' : 'Or paste your CV / resume text'}
                        </Text>
                    </TouchableOpacity>

                    {showCvTextInput && (
                        <View style={styles.cvTextContainer}>
                            <TextInput
                                style={styles.cvTextInput}
                                placeholder="Paste your CV / resume content here...\n\nExample:\nJohn Doe — Software Engineer\nEducation: BS Computer Science, SDU 2024\nSkills: Python, JavaScript, React, Django\nExperience: Intern at TechCorp (6 months)..."
                                placeholderTextColor="#444"
                                value={cvText}
                                onChangeText={setCvText}
                                multiline
                                numberOfLines={8}
                                textAlignVertical="top"
                            />
                            {cvText.length > 0 && (
                                <Text style={styles.cvCharCount}>
                                    {cvText.length} chars {cvText.length > 50 ? '✓' : '(min 50)'}
                                </Text>
                            )}
                        </View>
                    )}
                </View>

                {/* ── 2. GitHub ────────────────────────────────────────── */}
                <View style={[styles.card, githubData && !githubData.error && styles.cardComplete]}>
                    <View style={styles.cardInfo}>
                        <View style={[styles.cardIconBox, { backgroundColor: 'rgba(255, 255, 255, 0.08)' }]}>
                            <Ionicons name="logo-github" size={22} color="#FFF" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>Professional Code</Text>
                            <Text style={styles.cardDesc}>Link your GitHub to showcase your work.</Text>
                        </View>
                    </View>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={[styles.textInput, githubData && !githubData.error && styles.textInputValid]}
                            placeholder="github.com/username"
                            placeholderTextColor="#555"
                            value={githubUrl}
                            onChangeText={setGithubUrl}
                            autoCapitalize="none"
                            autoCorrect={false}
                            onEndEditing={fetchGithubProfile}
                            returnKeyType="go"
                            onSubmitEditing={fetchGithubProfile}
                        />
                        <TouchableOpacity style={styles.fetchButton} onPress={fetchGithubProfile} disabled={fetchingGithub}>
                            {fetchingGithub ? (
                                <ActivityIndicator size={14} color="#9C27B0" />
                            ) : (
                                <Ionicons name="search" size={16} color="#9C27B0" />
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* GitHub Profile Card */}
                    {githubData && !githubData.error && (
                        <View style={styles.githubCard}>
                            <View style={styles.githubHeader}>
                                <View style={styles.githubAvatar}>
                                    <Ionicons name="person-circle" size={36} color="#888" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.githubName}>{githubData.name || githubData.login}</Text>
                                    {githubData.bio && <Text style={styles.githubBio} numberOfLines={2}>{githubData.bio}</Text>}
                                </View>
                            </View>
                            <View style={styles.githubStats}>
                                <View style={styles.githubStat}>
                                    <Text style={styles.githubStatValue}>{githubData.public_repos}</Text>
                                    <Text style={styles.githubStatLabel}>Repos</Text>
                                </View>
                                <View style={styles.githubStat}>
                                    <Text style={styles.githubStatValue}>{githubData.followers}</Text>
                                    <Text style={styles.githubStatLabel}>Followers</Text>
                                </View>
                                <View style={styles.githubStat}>
                                    <Text style={styles.githubStatValue}>{githubData.following}</Text>
                                    <Text style={styles.githubStatLabel}>Following</Text>
                                </View>
                            </View>

                            {/* Top Repositories */}
                            {githubRepos.length > 0 && (
                                <View style={styles.reposContainer}>
                                    <Text style={styles.reposTitle}>Top Repositories</Text>
                                    {githubRepos.map((repo, i) => (
                                        <View key={i} style={styles.repoItem}>
                                            <View style={styles.repoHeader}>
                                                <Ionicons name="git-branch" size={14} color="#888" />
                                                <Text style={styles.repoName} numberOfLines={1}>{repo.name}</Text>
                                            </View>
                                            {repo.description && (
                                                <Text style={styles.repoDesc} numberOfLines={1}>{repo.description}</Text>
                                            )}
                                            <View style={styles.repoMeta}>
                                                {repo.language && (
                                                    <View style={styles.repoLang}>
                                                        <View style={[styles.langDot, { backgroundColor: LANG_COLORS[repo.language] || '#888' }]} />
                                                        <Text style={styles.repoLangText}>{repo.language}</Text>
                                                    </View>
                                                )}
                                                <View style={styles.repoStar}>
                                                    <Ionicons name="star" size={12} color="#FFD700" />
                                                    <Text style={styles.repoStarText}>{repo.stars}</Text>
                                                </View>
                                                <View style={styles.repoStar}>
                                                    <Ionicons name="git-network" size={12} color="#888" />
                                                    <Text style={styles.repoStarText}>{repo.forks}</Text>
                                                </View>
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>
                    )}
                    {githubData?.error && (
                        <Text style={styles.errorText}>⚠️ {githubData.error}</Text>
                    )}
                </View>

                {/* ── 3. Creative Portfolio ────────────────────────────── */}
                <View style={[styles.card, isValidUrl(portfolioUrl) && styles.cardComplete]}>
                    <View style={styles.cardInfo}>
                        <View style={[styles.cardIconBox, { backgroundColor: 'rgba(0, 188, 212, 0.15)' }]}>
                            <Ionicons name="color-palette" size={22} color="#00BCD4" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>Creative Portfolio</Text>
                            <Text style={styles.cardDesc}>Behance, Dribbble, or your design portfolio.</Text>
                        </View>
                    </View>
                    {renderUrlInput(portfolioUrl, setPortfolioUrl, 'behance.net/username')}
                </View>

                {/* ── 4. Professional Network (LinkedIn) ──────────────── */}
                <View style={[styles.card, isValidLinkedIn(linkedInUrl) && styles.cardComplete]}>
                    <View style={styles.cardInfo}>
                        <View style={[styles.cardIconBox, { backgroundColor: 'rgba(0, 119, 181, 0.15)' }]}>
                            <Ionicons name="logo-linkedin" size={22} color="#0077B5" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>Professional Network</Text>
                            <Text style={styles.cardDesc}>Your LinkedIn profile URL.</Text>
                        </View>
                    </View>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={[styles.textInput, isValidLinkedIn(linkedInUrl) && styles.textInputValid]}
                            placeholder="linkedin.com/in/your-name"
                            placeholderTextColor="#555"
                            value={linkedInUrl}
                            onChangeText={setLinkedInUrl}
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType="url"
                        />
                        {linkedInUrl.length > 5 && (
                            <View style={styles.validationBadge}>
                                <Ionicons
                                    name={isValidLinkedIn(linkedInUrl) ? 'checkmark-circle' : 'alert-circle'}
                                    size={18}
                                    color={isValidLinkedIn(linkedInUrl) ? '#4CAF50' : '#FF9800'}
                                />
                            </View>
                        )}
                    </View>
                    {linkedInUrl.length > 5 && !isValidLinkedIn(linkedInUrl) && (
                        <Text style={styles.hintText}>Format: linkedin.com/in/your-name</Text>
                    )}
                </View>

                {/* ── 5. Personal Website ──────────────────────────────── */}
                <View style={[styles.card, isValidUrl(personalWebUrl) && styles.cardComplete]}>
                    <View style={styles.cardInfo}>
                        <View style={[styles.cardIconBox, { backgroundColor: 'rgba(0, 200, 83, 0.15)' }]}>
                            <Ionicons name="globe-outline" size={22} color="#00C853" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>Personal Website</Text>
                            <Text style={styles.cardDesc}>Blog, personal site, or online presence.</Text>
                        </View>
                    </View>
                    {renderUrlInput(personalWebUrl, setPersonalWebUrl, 'https://yoursite.com')}
                </View>

                {/* ── 6. Social Presence ──────────────────────────────── */}
                <View style={[styles.card, socialPresenceUrl.length > 3 && styles.cardComplete]}>
                    <View style={styles.cardInfo}>
                        <View style={[styles.cardIconBox, { backgroundColor: 'rgba(233, 30, 99, 0.15)' }]}>
                            <Ionicons name={detectedPlatform?.icon || 'heart-outline'} size={22} color={detectedPlatform?.color || '#E91E63'} />
                        </View>
                        <View style={{ flex: 1, flexShrink: 1 }}>
                            <Text style={styles.cardTitle}>Social Presence</Text>
                            <Text style={styles.cardDesc}>
                                {detectedPlatform ? `${detectedPlatform.name} detected` : 'Instagram, X, TikTok, or YouTube.'}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={[styles.textInput, socialPresenceUrl.length > 3 && styles.textInputValid]}
                            placeholder="@username or profile URL"
                            placeholderTextColor="#555"
                            value={socialPresenceUrl}
                            onChangeText={(text) => {
                                setSocialPresenceUrl(text);
                                detectSocialPlatform(text);
                            }}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                        {socialPresenceUrl.length > 3 && (
                            <View style={styles.validationBadge}>
                                <Ionicons name="checkmark-circle" size={18} color="#4CAF50" />
                            </View>
                        )}
                    </View>
                    {detectedPlatform && (
                        <View style={[styles.platformBadge, { borderColor: detectedPlatform.color + '40' }]}>
                            <Ionicons name={detectedPlatform.icon} size={14} color={detectedPlatform.color} />
                            <Text style={[styles.platformBadgeText, { color: detectedPlatform.color }]}>{detectedPlatform.name}</Text>
                        </View>
                    )}
                </View>

                {/* ── Complete Integration Button ─────────────────────── */}
                <TouchableOpacity
                    style={[styles.submitButton, isLoading && { opacity: 0.7 }]}
                    disabled={isLoading}
                    onPress={handleCompleteIntegration}
                >
                    <LinearGradient
                        colors={completedModules >= 2 ? ['#9C27B0', '#7B1FA2'] : ['#444', '#333']}
                        style={styles.submitGradient}
                    >
                        {isLoading ? (
                            <View style={{ alignItems: 'center' }}>
                                <ActivityIndicator size="small" color="#FFF" />
                                {analysisStep ? <Text style={styles.analysisStepText}>{analysisStep}</Text> : null}
                            </View>
                        ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name="checkmark-done" size={20} color="#FFF" style={{ marginRight: 8 }} />
                                <Text style={styles.submitButtonText}>Complete Integration</Text>
                            </View>
                        )}
                    </LinearGradient>
                </TouchableOpacity>

                <Text style={styles.footerNote}>
                    {completedModules === 0
                        ? 'Fill in at least one module to get started.'
                        : `${completedModules}/${totalModules} modules connected. More data = better matches.`}
                </Text>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    header: {
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        backgroundColor: 'rgba(18, 18, 18, 0.95)',
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
        paddingBottom: 20,
        zIndex: 10,
    },
    headerTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.08)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 20,
        color: '#FFF',
    },
    progressContainer: {
        paddingHorizontal: 24,
    },
    progressTextRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    progressLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#D0D0D0',
    },
    progressValue: {
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        color: '#4CAF50',
    },
    progressBarTrack: {
        height: 6,
        backgroundColor: '#2A2A2A',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 50,
    },
    sectionDescription: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        marginBottom: 24,
        lineHeight: 22,
    },

    // --- Card ---
    card: {
        backgroundColor: 'rgba(30, 30, 30, 0.5)',
        borderWidth: 1,
        borderColor: '#2A2A2A',
        borderRadius: 16,
        padding: 18,
        marginBottom: 16,
    },
    cardComplete: {
        borderColor: 'rgba(76, 175, 80, 0.3)',
        backgroundColor: 'rgba(76, 175, 80, 0.04)',
    },
    cardInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
    },
    cardIconBox: {
        width: 42,
        height: 42,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    cardTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 15,
        color: '#FFF',
        marginBottom: 2,
    },
    cardDesc: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
    },

    // --- Inputs ---
    inputWrapper: {
        position: 'relative',
        justifyContent: 'center',
    },
    textInput: {
        fontFamily: 'Inter_400Regular',
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        color: '#FFF',
        height: 48,
        paddingHorizontal: 16,
        paddingRight: 44,
        fontSize: 14,
    },
    textInputValid: {
        borderColor: 'rgba(76, 175, 80, 0.5)',
    },
    validationBadge: {
        position: 'absolute',
        right: 14,
    },
    fetchButton: {
        position: 'absolute',
        right: 10,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },

    // --- Upload ---
    uploadButton: {
        borderWidth: 1.5,
        borderColor: 'rgba(156, 39, 176, 0.5)',
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
        backgroundColor: 'rgba(156, 39, 176, 0.04)',
    },
    uploadButtonSuccess: {
        borderStyle: 'solid',
        borderColor: 'rgba(76, 175, 80, 0.4)',
        backgroundColor: 'rgba(76, 175, 80, 0.06)',
    },
    uploadInner: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    uploadButtonText: {
        fontFamily: 'Inter_600SemiBold',
        color: '#9C27B0',
        fontSize: 14,
        marginLeft: 8,
    },

    // --- GitHub Card ---
    githubCard: {
        marginTop: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    githubHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    githubAvatar: {
        marginRight: 12,
    },
    githubName: {
        fontFamily: 'Inter_700Bold',
        fontSize: 15,
        color: '#FFF',
    },
    githubBio: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
        marginTop: 2,
    },
    githubStats: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingTop: 10,
    },
    githubStat: {
        alignItems: 'center',
    },
    githubStatValue: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
    },
    githubStatLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#888',
        marginTop: 2,
    },
    errorText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#F44336',
        marginTop: 8,
    },

    // --- Submit ---
    submitButton: {
        borderRadius: 14,
        overflow: 'hidden',
        marginTop: 20,
    },
    submitGradient: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitButtonText: {
        fontFamily: 'Inter_700Bold',
        color: '#FFF',
        fontSize: 16,
    },
    analysisStepText: {
        fontFamily: 'Inter_400Regular',
        color: 'rgba(255,255,255,0.7)',
        fontSize: 12,
        marginTop: 6,
    },
    footerNote: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginTop: 16,
        marginBottom: 30,
    },

    // --- CV Text Paste ---
    cvToggleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        paddingVertical: 8,
    },
    cvToggleText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#888',
        marginLeft: 6,
    },
    cvTextContainer: {
        marginTop: 8,
    },
    cvTextInput: {
        fontFamily: 'Inter_400Regular',
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        color: '#FFF',
        minHeight: 160,
        padding: 14,
        fontSize: 13,
        lineHeight: 20,
    },
    cvCharCount: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#666',
        textAlign: 'right',
        marginTop: 6,
    },

    // --- GitHub Repos ---
    reposContainer: {
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingTop: 10,
    },
    reposTitle: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        color: '#888',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 8,
    },
    repoItem: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 8,
        padding: 10,
        marginBottom: 6,
    },
    repoHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    repoName: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#FFF',
        marginLeft: 6,
        flex: 1,
    },
    repoDesc: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#666',
        marginTop: 3,
        marginLeft: 20,
    },
    repoMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        marginLeft: 20,
    },
    repoLang: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 14,
    },
    langDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 4,
    },
    repoLangText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#AAA',
    },
    repoStar: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 12,
    },
    repoStarText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#AAA',
        marginLeft: 3,
    },

    // --- Platform Badge ---
    platformBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        marginTop: 10,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
        backgroundColor: 'rgba(255,255,255,0.03)',
    },
    platformBadgeText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        marginLeft: 5,
    },

    // --- Hint Text ---
    hintText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#FF9800',
        marginTop: 6,
        marginLeft: 4,
    },
});
