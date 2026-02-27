import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Platform, ScrollView, Modal, Switch, TextInput, Animated, Easing, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import LocalLeaderboard from './LocalLeaderboard';
import SettingsHub from './SettingsHub';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../services/supabaseClient';

const { width, height } = Dimensions.get('window');

const CATEGORIES = ['Engineering', 'Design', 'Marketing', 'Analytics', 'Legal', 'Research'];
const SKILL_OPTIONS = ['#Python', '#React', '#Figma', '#Excel', '#SQL', '#NodeJS', '#SMM', '#Law', '#DataAnalysis'];

// --- TEMPLATE LIBRARY DATA ---
const TASK_TEMPLATES = [
    {
        id: 'code_refactor',
        title: 'The "Code Refactor"',
        category: 'Software Engineering',
        type: 'Standard / IDE-based',
        employerInputDesc: 'A block of "dirty" or unoptimized code and a performance target (e.g., "Reduce execution time by 30%").',
        studentTaskDesc: 'Rewrite the function to be more efficient, readable, and secure.',
        validationDesc: 'Automated unit tests + AI complexity analysis.',
        icon: 'code-slash',
        color: '#2196F3',
        defaultCategory: 'Engineering',
        autoTags: ['#Algorithms', '#Optimization', '#CleanCode']
    },
    {
        id: 'diagnostic_case',
        title: 'The "Diagnostic Case"',
        category: 'Medicine & Healthcare',
        type: 'High-Fidelity Simulation',
        employerInputDesc: 'A list of patient symptoms, medical history, and available "Lab Credits."',
        studentTaskDesc: 'Order the correct tests and provide a final diagnosis and treatment plan.',
        validationDesc: 'Accuracy of diagnosis vs. the "Gold Standard" and efficiency of resource use.',
        icon: 'medkit',
        color: '#E91E63',
        defaultCategory: 'Research',
        autoTags: ['#Anatomy', '#Diagnostics', '#ClinicalReasoning']
    },
    {
        id: 'visual_identity',
        title: 'The "Visual Identity Sprint"',
        category: 'Design & Branding',
        type: 'Creative Submission',
        employerInputDesc: 'Brand values, target audience, and three "Mood" keywords (e.g., Cyberpunk, Minimalist, Trustworthy).',
        studentTaskDesc: 'Create a logo variant, color palette, and a single social media ad mock-up.',
        validationDesc: 'P2P review by "Design Experts" + AI color-harmony check.',
        icon: 'color-palette',
        color: '#9C27B0',
        defaultCategory: 'Design',
        autoTags: ['#Branding', '#Figma', '#Illustration']
    },
    {
        id: 'stress_test',
        title: 'The "Stress-Test" Model',
        category: 'Architecture & Civil Eng',
        type: 'High-Fidelity Physics Sim',
        employerInputDesc: 'A site map, building height requirements, and environmental constraints (e.g., "High-wind coastal zone").',
        studentTaskDesc: 'Design the structural frame using the platform’s 3D builder.',
        validationDesc: 'The "Simulate Disaster" engine tests the model against digital wind/seismic loads.',
        icon: 'business',
        color: '#FF9800',
        defaultCategory: 'Engineering',
        autoTags: ['#AutoCAD', '#Physics', '#StructuralAnalysis']
    },
    {
        id: 'market_prediction',
        title: 'The "Market Prediction"',
        category: 'Finance & Data Science',
        type: 'Data Analysis',
        employerInputDesc: 'A raw dataset (CSV/JSON) of 12 months of sales or stock data.',
        studentTaskDesc: 'Identify the top 3 trends and build a visualization predicting the next 3 months.',
        validationDesc: 'AI check for statistical significance + manual review of the visualization\'s clarity.',
        icon: 'trending-up',
        color: '#4CAF50',
        defaultCategory: 'Analytics',
        autoTags: ['#DataViz', '#Python', '#MachineLearning']
    },
    {
        id: 'zero_day',
        title: 'The "Zero-Day Patch"',
        category: 'Cybersecurity',
        type: 'High-Fidelity Sandbox',
        employerInputDesc: 'A virtual machine image with a known (but undisclosed) vulnerability.',
        studentTaskDesc: 'Find the entry point, patch the hole, and write a brief "Incident Report."',
        validationDesc: 'Automated "Attack Scripts" try to break the patch; success depends on zero-breach results.',
        icon: 'shield-checkmark',
        color: '#F44336',
        defaultCategory: 'Engineering',
        autoTags: ['#Security', '#Networking', '#PenTesting']
    },
    {
        id: 'payload_specialist',
        title: 'The "Payload Specialist"',
        category: 'Aerospace & Physics',
        type: 'Mathematical / Simulation',
        employerInputDesc: 'A rocket\'s weight, fuel capacity, and a target destination (e.g., "Low Earth Orbit").',
        studentTaskDesc: 'Calculate the optimal launch window and thrust-to-weight ratio.',
        validationDesc: 'A physics-calculated launch simulation (Success/Failure).',
        icon: 'rocket',
        color: '#00BCD4',
        defaultCategory: 'Research',
        autoTags: ['#Physics', '#Calculus', '#Simulation']
    }
];

const TemplateLibraryView = ({ onSelectTemplate, onCreateCustom }) => {
    return (
        <ScrollView style={styles.manageContainer} contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={[styles.sectionTitle, { fontFamily: 'Montserrat_800ExtraBold', marginBottom: 0 }]}>Template Library</Text>
                <TouchableOpacity style={styles.customTaskBtn} onPress={onCreateCustom}>
                    <Text style={styles.customTaskText}>Custom Task</Text>
                    <Ionicons name="add" size={18} color="#9C27B0" />
                </TouchableOpacity>
            </View>
            <Text style={styles.sectionSub}>Choose a specialized template to jumpstart your task creation.</Text>

            <View style={styles.templateGrid}>
                {TASK_TEMPLATES.map(template => (
                    <TouchableOpacity
                        key={template.id}
                        style={styles.templateCard}
                        onPress={() => onSelectTemplate(template)}
                        activeOpacity={0.8}
                    >
                        <View style={[styles.templateIconBox, { backgroundColor: template.color + '20' }]}>
                            <Ionicons name={template.icon} size={24} color={template.color} />
                        </View>
                        <Text style={styles.templateTitle}>{template.title}</Text>
                        <Text style={styles.templateCategory}>{template.category}</Text>
                        <View style={styles.templateBadge}>
                            <Text style={styles.templateBadgeText}>{template.type}</Text>
                        </View>
                    </TouchableOpacity>
                ))}
            </View>
        </ScrollView>
    );
};

const SmartTemplateBuilderView = ({ template, onBack, onPublished }) => {
    const [vibe, setVibe] = useState('Detailed'); // 'Fast' or 'Detailed'
    const [form, setForm] = useState({
        title: template.title,
        description: template.studentTaskDesc,
        category: template.defaultCategory,
        difficulty: 'Medium',
        reward_cash: '25000',
        reward_jc: '500',
        skills: template.autoTags,
        work_format: 'Remote',
        deadline_hours: '72',
    });
    const [publishing, setPublishing] = useState(false);

    // Auto-price and auto-tag logic based on Vibe
    useEffect(() => {
        if (vibe === 'Fast') {
            setForm(f => ({
                ...f,
                difficulty: 'Easy',
                reward_cash: '10000',
                reward_jc: '250',
                deadline_hours: '24'
            }));
        } else {
            setForm(f => ({
                ...f,
                difficulty: 'Hard',
                reward_cash: '45000',
                reward_jc: '1000',
                deadline_hours: '168'
            }));
        }
    }, [vibe]);

    const handlePublish = async () => {
        setPublishing(true);
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from('tasks').insert({
            employer_id: user.id,
            employer_name: user.email,
            title: form.title.trim(),
            description: `[Template: ${template.title}]\n\nTASK: ${form.description}\n\nVP/VALIDATION: ${template.validationDesc}\n\nEMPLOYER INPUTS PROVIDED: ${template.employerInputDesc}`,
            category: form.category,
            difficulty: form.difficulty,
            reward_cash: parseFloat(form.reward_cash) || 0,
            reward_jc: parseInt(form.reward_jc) || 0,
            skills: form.skills,
            work_format: form.work_format,
            deadline_hours: parseInt(form.deadline_hours) || 72,
            status: 'active',
        });
        setPublishing(false);
        if (error) { alert('Failed to publish: ' + error.message); return; }
        onPublished?.();
    };

    return (
        <ScrollView style={styles.manageContainer} contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                <TouchableOpacity onPress={onBack} style={{ marginRight: 12 }}>
                    <Ionicons name="arrow-back" size={24} color="#FFF" />
                </TouchableOpacity>
                <Text style={[styles.sectionTitle, { marginBottom: 0, fontSize: 20 }]}>Smart Builder: {template.title}</Text>
            </View>

            {/* Vibe Selector */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>The "Vibe" Selector</Text>
                <View style={styles.vibeContainer}>
                    {[
                        { id: 'Fast', label: 'Hard & Fast', sub: '2 hours / Focused', icon: 'flash' },
                        { id: 'Detailed', label: 'Deep & Detailed', sub: '3 days / Thorough', icon: 'layers' }
                    ].map(v => (
                        <TouchableOpacity
                            key={v.id}
                            style={[styles.vibeCard, vibe === v.id && styles.vibeCardActive]}
                            onPress={() => setVibe(v.id)}
                        >
                            <Ionicons name={v.icon} size={20} color={vibe === v.id ? '#FFF' : '#888'} />
                            <Text style={[styles.vibeLabel, vibe === v.id && { color: '#FFF' }]}>{v.label}</Text>
                            <Text style={styles.vibeSub}>{v.sub}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Auto-filled details */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Auto-Price Suggestion</Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={styles.autoPriceItem}>
                        <Text style={styles.autoPriceLabel}>Reward (₸)</Text>
                        <Text style={styles.autoPriceValue}>₸{form.reward_cash}</Text>
                    </View>
                    <View style={styles.autoPriceItem}>
                        <Text style={styles.autoPriceLabel}>JC Reward</Text>
                        <Text style={[styles.autoPriceValue, { color: '#00C853' }]}>{form.reward_jc} JC</Text>
                    </View>
                </View>
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Skill-Tag Auto-Fill</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {form.skills.map(skill => (
                        <View key={skill} style={styles.autoTag}>
                            <Text style={styles.autoTagText}>{skill}</Text>
                        </View>
                    ))}
                </View>
            </View>

            {/* Custom inputs */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Task Description Adjustment</Text>
                <TextInput
                    style={[styles.settingsInput, { height: 100 }]}
                    placeholder="Describe specific unoptimized code or symptoms..."
                    placeholderTextColor="#666"
                    multiline
                    textAlignVertical="top"
                    value={form.description}
                    onChangeText={v => setForm(f => ({ ...f, description: v }))}
                />
            </View>

            <TouchableOpacity style={[styles.goLiveBtn, publishing && { opacity: 0.6 }]} onPress={handlePublish} disabled={publishing}>
                <Text style={styles.goLiveText}>{publishing ? 'Publishing...' : '🚀  Publish Smart Task'}</Text>
            </TouchableOpacity>
        </ScrollView>
    );
};

const PublishedTasksView = () => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => { fetchTasks(); }, []);

    const fetchTasks = async () => {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoading(false); return; }
        const { data, error } = await supabase
            .from('tasks')
            .select('*')
            .eq('employer_id', user.id)
            .order('created_at', { ascending: false });
        if (!error && data) setTasks(data);
        setLoading(false);
    };

    const closeTask = async (id) => {
        await supabase.from('tasks').update({ status: 'closed' }).eq('id', id);
        setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'closed' } : t));
    };
    const deleteTask = async (id) => {
        await supabase.from('tasks').delete().eq('id', id);
        setTasks(prev => prev.filter(t => t.id !== id));
    };

    return (
        <ScrollView style={styles.manageContainer} contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
            <Text style={[styles.sectionTitle, { fontFamily: 'Montserrat_800ExtraBold' }]}>Published Tasks</Text>

            {loading ? (
                <View style={styles.emptyState}>
                    <Ionicons name="sync" size={36} color="#7B1FA2" />
                    <Text style={styles.emptyStateText}>Loading tasks...</Text>
                </View>
            ) : tasks.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="briefcase-outline" size={56} color="#333" />
                    <Text style={styles.emptyStateTitle}>No published tasks yet</Text>
                    <Text style={styles.emptyStateText}>Create and publish a task to see it here. Students will be able to apply immediately.</Text>
                </View>
            ) : (
                <>
                    {/* Stats Bar */}
                    <View style={styles.ptStatsBar}>
                        <View style={styles.ptStatItem}>
                            <Text style={[styles.ptStatValue, { color: '#00C853' }]}>{tasks.filter(t => t.status === 'active').length}</Text>
                            <Text style={styles.ptStatLabel}>Active</Text>
                        </View>
                        <View style={styles.ptStatDivider} />
                        <View style={styles.ptStatItem}>
                            <Text style={[styles.ptStatValue, { color: '#7B1FA2' }]}>{tasks.length}</Text>
                            <Text style={styles.ptStatLabel}>Total Tasks</Text>
                        </View>
                        <View style={styles.ptStatDivider} />
                        <View style={styles.ptStatItem}>
                            <Text style={[styles.ptStatValue, { color: '#FFC107' }]}>{tasks.filter(t => t.status === 'closed').length}</Text>
                            <Text style={styles.ptStatLabel}>Closed</Text>
                        </View>
                    </View>

                    {tasks.map(task => {
                        const isExpanded = expandedId === task.id;
                        const isActive = task.status === 'active';
                        const borderCol = isActive ? '#00C853' : '#555';
                        const deadline = new Date(new Date(task.created_at).getTime() + task.deadline_hours * 3600000);
                        const hoursLeft = Math.max(0, Math.round((deadline - Date.now()) / 3600000));

                        return (
                            <View key={task.id} style={[styles.ptCard, { borderColor: borderCol }]}>
                                <TouchableOpacity onPress={() => setExpandedId(isExpanded ? null : task.id)} activeOpacity={0.8}>
                                    <View style={styles.ptCardTop}>
                                        <View style={[styles.ptStatusBadge, { backgroundColor: isActive ? 'rgba(0,200,83,0.12)' : 'rgba(100,100,100,0.15)' }]}>
                                            <View style={[styles.ptStatusDot, { backgroundColor: isActive ? '#00C853' : '#888' }]} />
                                            <Text style={[styles.ptStatusText, { color: isActive ? '#00C853' : '#888' }]}>
                                                {task.status === 'active' ? 'Active' : task.status === 'closed' ? 'Closed' : 'Draft'}
                                            </Text>
                                        </View>
                                        <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color="#888" />
                                    </View>

                                    <Text style={styles.ptCardTitle}>{task.title}</Text>

                                    <View style={styles.ptCardMeta}>
                                        <View style={styles.ptMetaChip}>
                                            <Ionicons name="time-outline" size={14} color="#888" style={{ marginRight: 4 }} />
                                            <Text style={styles.ptMetaChipText}>{hoursLeft > 0 ? `${hoursLeft}h left` : 'Expired'}</Text>
                                        </View>
                                        {task.reward_cash > 0 && (
                                            <View style={styles.ptMetaChip}>
                                                <Text style={styles.ptMetaChipText}>₸{task.reward_cash.toLocaleString()}</Text>
                                            </View>
                                        )}
                                        {task.reward_jc > 0 && (
                                            <View style={styles.ptMetaChip}>
                                                <Text style={[styles.ptMetaChipText, { color: '#00C853' }]}>{task.reward_jc} JC</Text>
                                            </View>
                                        )}
                                        <View style={styles.ptMetaChip}>
                                            <Text style={styles.ptMetaChipText}>{task.difficulty}</Text>
                                        </View>
                                    </View>
                                </TouchableOpacity>

                                {isExpanded && (
                                    <View style={styles.ptExpandedCont}>
                                        {task.description ? (
                                            <Text style={{ color: '#CCC', fontFamily: 'Inter_400Regular', fontSize: 13, marginBottom: 12 }}>{task.description}</Text>
                                        ) : null}
                                        {task.skills?.length > 0 && (
                                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                                                {task.skills.map(s => (
                                                    <View key={s} style={styles.ptMetaChip}><Text style={styles.ptMetaChipText}>{s}</Text></View>
                                                ))}
                                            </View>
                                        )}
                                        <View style={styles.ptActionRow}>
                                            {isActive && (
                                                <TouchableOpacity style={[styles.ptActionBtn, { borderColor: '#FFC107' }]} onPress={() => closeTask(task.id)}>
                                                    <Ionicons name="stop-circle-outline" size={16} color="#FFC107" style={{ marginRight: 6 }} />
                                                    <Text style={[styles.ptActionText, { color: '#FFC107' }]}>Close</Text>
                                                </TouchableOpacity>
                                            )}
                                            <TouchableOpacity style={[styles.ptActionBtn, { borderColor: '#FF5252' }]} onPress={() => deleteTask(task.id)}>
                                                <Ionicons name="trash-outline" size={16} color="#FF5252" />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </>
            )}
        </ScrollView>
    );
};

const ManageTasksView = ({ onPublished }) => {
    const [viewMode, setViewMode] = useState('LIBRARY'); // 'LIBRARY', 'SMART_BUILDER', 'MANUAL'
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [form, setForm] = useState({
        title: '',
        description: '',
        category: 'Engineering',
        difficulty: 'Medium',
        reward_cash: '',
        reward_jc: '',
        skills: [],
        work_format: 'Remote',
        deadline_hours: '72',
    });
    const [publishing, setPublishing] = useState(false);
    const [published, setPublished] = useState(false);

    const toggleSkill = (skill) => setForm(f => ({
        ...f,
        skills: f.skills.includes(skill) ? f.skills.filter(s => s !== skill) : [...f.skills, skill],
    }));

    const handlePublish = async () => {
        if (!form.title.trim()) { alert('Please enter a task title.'); return; }
        setPublishing(true);
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from('tasks').insert({
            employer_id: user.id,
            employer_name: user.email,
            title: form.title.trim(),
            description: form.description.trim(),
            category: form.category,
            difficulty: form.difficulty,
            reward_cash: parseFloat(form.reward_cash) || 0,
            reward_jc: parseInt(form.reward_jc) || 0,
            skills: form.skills,
            work_format: form.work_format,
            deadline_hours: parseInt(form.deadline_hours) || 72,
            status: 'active',
        });
        setPublishing(false);
        if (error) { alert('Failed to publish: ' + error.message); return; }
        setPublished(true);
        onPublished?.();
    };

    if (published) {
        return (
            <View style={[styles.manageContainer, { alignItems: 'center', justifyContent: 'center', flex: 1 }]}>
                <Ionicons name="checkmark-circle" size={72} color="#00C853" />
                <Text style={[styles.sectionTitle, { marginTop: 16, textAlign: 'center' }]}>Task Published!</Text>
                <Text style={[styles.sectionSub, { textAlign: 'center' }]}>Students can now see and apply to your task in the For You feed.</Text>
                <TouchableOpacity style={[styles.goLiveBtn, { marginTop: 24 }]} onPress={() => { setPublished(false); setViewMode('LIBRARY'); }}>
                    <Text style={styles.goLiveText}>Create Another Task</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (viewMode === 'LIBRARY') {
        return (
            <TemplateLibraryView
                onSelectTemplate={(t) => { setSelectedTemplate(t); setViewMode('SMART_BUILDER'); }}
                onCreateCustom={() => setViewMode('MANUAL')}
            />
        );
    }

    if (viewMode === 'SMART_BUILDER') {
        return (
            <SmartTemplateBuilderView
                template={selectedTemplate}
                onBack={() => setViewMode('LIBRARY')}
                onPublished={() => { setPublished(true); onPublished?.(); }}
            />
        );
    }

    return (
        <ScrollView style={styles.manageContainer} contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                <TouchableOpacity onPress={() => setViewMode('LIBRARY')} style={{ marginRight: 12 }}>
                    <Ionicons name="arrow-back" size={24} color="#FFF" />
                </TouchableOpacity>
                <Text style={[styles.sectionTitle, { fontFamily: 'Montserrat_800ExtraBold', marginBottom: 0 }]}>Custom Task</Text>
            </View>
            <Text style={styles.sectionSub}>Fill in the details below and publish directly to the student pool.</Text>

            {/* Title */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Task Title *</Text>
                <TextInput
                    style={styles.settingsInput}
                    placeholder="e.g. Build a REST API with Flask"
                    placeholderTextColor="#666"
                    value={form.title}
                    onChangeText={v => setForm(f => ({ ...f, title: v }))}
                />
            </View>

            {/* Description */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Description / Task Brief</Text>
                <TextInput
                    style={[styles.settingsInput, { height: 100 }]}
                    placeholder="Describe what the student needs to do..."
                    placeholderTextColor="#666"
                    multiline
                    textAlignVertical="top"
                    value={form.description}
                    onChangeText={v => setForm(f => ({ ...f, description: v }))}
                />
            </View>

            {/* Category */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {CATEGORIES.map(cat => (
                        <TouchableOpacity
                            key={cat}
                            style={[styles.ptMetaChip, form.category === cat && { backgroundColor: 'rgba(123,31,162,0.3)', borderColor: '#7B1FA2', borderWidth: 1 }]}
                            onPress={() => setForm(f => ({ ...f, category: cat }))}
                        >
                            <Text style={[styles.ptMetaChipText, form.category === cat && { color: '#E1BEE7' }]}>{cat}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Difficulty */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Difficulty</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                    {['Easy', 'Medium', 'Hard'].map(d => (
                        <TouchableOpacity
                            key={d}
                            style={[styles.ptMetaChip, form.difficulty === d && { backgroundColor: 'rgba(0,200,83,0.15)', borderColor: '#00C853', borderWidth: 1 }]}
                            onPress={() => setForm(f => ({ ...f, difficulty: d }))}
                        >
                            <Text style={[styles.ptMetaChipText, form.difficulty === d && { color: '#00C853' }]}>{d}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Reward */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Reward</Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                        <Text style={[styles.formLabel, { fontSize: 11, marginBottom: 4 }]}>Cash (₸)</Text>
                        <TextInput
                            style={styles.settingsInput}
                            placeholder="e.g. 15000"
                            placeholderTextColor="#666"
                            keyboardType="numeric"
                            value={form.reward_cash}
                            onChangeText={v => setForm(f => ({ ...f, reward_cash: v }))}
                        />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={[styles.formLabel, { fontSize: 11, marginBottom: 4 }]}>JumpCoin (JC)</Text>
                        <TextInput
                            style={styles.settingsInput}
                            placeholder="e.g. 500"
                            placeholderTextColor="#666"
                            keyboardType="numeric"
                            value={form.reward_jc}
                            onChangeText={v => setForm(f => ({ ...f, reward_jc: v }))}
                        />
                    </View>
                </View>
            </View>

            {/* Deadline */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Deadline (hours from now)</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                    {['24', '48', '72', '168'].map(h => (
                        <TouchableOpacity
                            key={h}
                            style={[styles.ptMetaChip, form.deadline_hours === h && { backgroundColor: 'rgba(0,200,83,0.15)', borderColor: '#00C853', borderWidth: 1 }]}
                            onPress={() => setForm(f => ({ ...f, deadline_hours: h }))}
                        >
                            <Text style={[styles.ptMetaChipText, form.deadline_hours === h && { color: '#00C853' }]}>{h === '168' ? '7 days' : `${h}h`}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Skills */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Required Skills</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {SKILL_OPTIONS.map(skill => (
                        <TouchableOpacity
                            key={skill}
                            style={[styles.ptMetaChip, form.skills.includes(skill) && { backgroundColor: 'rgba(123,31,162,0.2)', borderColor: '#7B1FA2', borderWidth: 1 }]}
                            onPress={() => toggleSkill(skill)}
                        >
                            <Text style={[styles.ptMetaChipText, form.skills.includes(skill) && { color: '#E1BEE7' }]}>{skill}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Work Format */}
            <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Work Format</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                    {['Remote', 'Offline', 'Hybrid'].map(fmt => (
                        <TouchableOpacity
                            key={fmt}
                            style={[styles.ptMetaChip, form.work_format === fmt && { backgroundColor: 'rgba(0,200,83,0.15)', borderColor: '#00C853', borderWidth: 1 }]}
                            onPress={() => setForm(f => ({ ...f, work_format: fmt }))}
                        >
                            <Text style={[styles.ptMetaChipText, form.work_format === fmt && { color: '#00C853' }]}>{fmt}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Publish Button */}
            <TouchableOpacity style={[styles.goLiveBtn, publishing && { opacity: 0.6 }]} onPress={handlePublish} disabled={publishing}>
                <Text style={styles.goLiveText}>{publishing ? 'Publishing...' : '🚀  Publish Task'}</Text>
            </TouchableOpacity>
        </ScrollView>
    );
};

const TalentFeedView = () => (
    <View style={[styles.manageContainer, { alignItems: 'center', justifyContent: 'center', flex: 1, paddingHorizontal: 32 }]}>
        <Ionicons name="people-outline" size={64} color="#333" />
        <Text style={[styles.sectionTitle, { textAlign: 'center', marginTop: 20 }]}>Talent Feed</Text>
        <Text style={[styles.sectionSub, { textAlign: 'center', lineHeight: 22 }]}>
            Students who complete your published tasks will appear here, ranked by AI match score and peer review performance.{'\n\n'}Publish a task first to begin filling your talent pipeline.
        </Text>
    </View>
);

const ValidationHubView = () => {
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);
    const [grading, setGrading] = useState({}); // { [id]: { grade, jc, cash } }
    const [awarding, setAwarding] = useState(null);

    useEffect(() => { fetchSubmissions(); }, []);

    const fetchSubmissions = async () => {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoading(false); return; }
        // Get all tasks for this employer, then get their submissions
        const { data: tasks } = await supabase
            .from('tasks')
            .select('id, title')
            .eq('employer_id', user.id);
        if (!tasks || tasks.length === 0) { setLoading(false); return; }
        const taskIds = tasks.map(t => t.id);
        const taskMap = Object.fromEntries(tasks.map(t => [t.id, t.title]));
        const { data: subs } = await supabase
            .from('task_submissions')
            .select('*')
            .in('task_id', taskIds)
            .order('submitted_at', { ascending: false });
        if (subs) {
            setSubmissions(subs.map(s => ({ ...s, taskTitle: taskMap[s.task_id] || 'Unknown Task' })));
        }
        setLoading(false);
    };

    const handleAward = async (sub) => {
        const g = grading[sub.id] || {};
        if (!g.grade) { Alert.alert('Select a grade first'); return; }
        setAwarding(sub.id);
        const jcAward = parseInt(g.jc || 0);
        const cashAward = parseFloat(g.cash || 0);
        // Update submission
        await supabase.from('task_submissions').update({
            status: 'graded',
            grade: g.grade,
            jc_awarded: jcAward,
            cash_awarded: cashAward,
            reviewed_at: new Date().toISOString(),
        }).eq('id', sub.id);
        // Award JC to student profile
        if (jcAward > 0) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('jumpcoins_balance')
                .eq('id', sub.student_id)
                .maybeSingle();
            if (profile) {
                await supabase.from('profiles').update({
                    jumpcoins_balance: (profile.jumpcoins_balance || 0) + jcAward
                }).eq('id', sub.student_id);
            }
        }
        setAwarding(null);
        setExpandedId(null);
        fetchSubmissions(); // Refresh
    };

    const statusColor = (s) => {
        if (s === 'submitted') return '#FF9800';
        if (s === 'graded') return '#00C853';
        if (s === 'in_progress') return '#9C27B0';
        return '#888';
    };
    const statusLabel = (s) => {
        if (s === 'submitted') return '⏳ Awaiting Review';
        if (s === 'graded') return '✓ Graded';
        if (s === 'in_progress') return '🔄 In Progress';
        return s;
    };

    if (loading) {
        return (
            <View style={[styles.manageContainer, { alignItems: 'center', justifyContent: 'center', flex: 1 }]}>
                <Text style={styles.sectionSub}>Loading submissions…</Text>
            </View>
        );
    }

    const pending = submissions.filter(s => s.status === 'submitted');
    const graded = submissions.filter(s => s.status === 'graded');

    if (submissions.length === 0) {
        return (
            <View style={[styles.manageContainer, { alignItems: 'center', justifyContent: 'center', flex: 1, paddingHorizontal: 32 }]}>
                <Ionicons name="checkmark-done-circle-outline" size={64} color="#333" />
                <Text style={[styles.sectionTitle, { textAlign: 'center', marginTop: 20 }]}>Validation Hub</Text>
                <Text style={[styles.sectionSub, { textAlign: 'center', lineHeight: 22 }]}>
                    Once students submit work for your tasks, they'll appear here for review and grading.
                </Text>
            </View>
        );
    }

    const renderCard = (sub) => {
        const isExpanded = expandedId === sub.id;
        const g = grading[sub.id] || { grade: sub.grade || '', jc: String(sub.jc_awarded || 0), cash: String(sub.cash_awarded || 0) };
        const isGraded = sub.status === 'graded';

        return (
            <View key={sub.id} style={[styles.ptCard, { borderColor: statusColor(sub.status) + '40', borderWidth: 1.5, marginBottom: 14 }]}>
                <TouchableOpacity onPress={() => setExpandedId(isExpanded ? null : sub.id)} activeOpacity={0.8}>
                    <View style={styles.ptCardTop}>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 11, color: '#888', marginBottom: 2 }}>{sub.taskTitle}</Text>
                            <Text style={[styles.ptCardTitle, { fontSize: 15, marginBottom: 4 }]}>{sub.student_name}</Text>
                        </View>
                        <View style={[styles.ptStatusBadge, { backgroundColor: statusColor(sub.status) + '20' }]}>
                            <View style={[styles.ptStatusDot, { backgroundColor: statusColor(sub.status) }]} />
                            <Text style={[styles.ptStatusText, { color: statusColor(sub.status) }]}>{statusLabel(sub.status)}</Text>
                        </View>
                    </View>
                    {sub.submitted_at && (
                        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: '#666' }}>
                            Submitted: {new Date(sub.submitted_at).toLocaleDateString()}
                        </Text>
                    )}
                </TouchableOpacity>

                {isExpanded && (
                    <View style={styles.ptExpandedCont}>
                        {/* Submission Content */}
                        <Text style={[styles.formLabel, { marginBottom: 6 }]}>Submission</Text>
                        <View style={{ backgroundColor: '#1A1A1A', borderRadius: 10, padding: 12, marginBottom: 16, borderColor: '#2A2A2A', borderWidth: 1 }}>
                            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: '#CCC', lineHeight: 22 }}>
                                {sub.submission_text || '(No text provided)'}
                            </Text>
                            {sub.file_url ? (
                                <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: '#9C27B0', marginTop: 8 }}>
                                    🔗 {sub.file_url}
                                </Text>
                            ) : null}
                        </View>

                        {!isGraded && (
                            <>
                                {/* Grade Selector */}
                                <Text style={[styles.formLabel, { marginBottom: 8 }]}>Grade</Text>
                                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                                    {['S', 'A', 'B', 'C', 'F'].map(grade => (
                                        <TouchableOpacity
                                            key={grade}
                                            style={[styles.ptMetaChip, {
                                                borderWidth: 1.5,
                                                borderColor: g.grade === grade ? (grade === 'F' ? '#F44336' : '#00C853') : '#333',
                                                backgroundColor: g.grade === grade ? (grade === 'F' ? 'rgba(244,67,54,0.15)' : 'rgba(0,200,83,0.15)') : '#1A1A1A',
                                                paddingHorizontal: 16, paddingVertical: 8,
                                            }]}
                                            onPress={() => setGrading(prev => ({ ...prev, [sub.id]: { ...g, grade } }))}
                                        >
                                            <Text style={{ fontFamily: 'Montserrat_800ExtraBold', fontSize: 16, color: g.grade === grade ? '#FFF' : '#666' }}>{grade}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                {/* JC + Cash Awards */}
                                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.formLabel, { marginBottom: 6 }]}>JC Award</Text>
                                        <TextInput
                                            style={styles.settingsInput}
                                            value={g.jc}
                                            onChangeText={v => setGrading(prev => ({ ...prev, [sub.id]: { ...g, jc: v } }))}
                                            keyboardType="numeric"
                                            placeholder="0"
                                            placeholderTextColor="#555"
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.formLabel, { marginBottom: 6 }]}>Cash Award (₸)</Text>
                                        <TextInput
                                            style={styles.settingsInput}
                                            value={g.cash}
                                            onChangeText={v => setGrading(prev => ({ ...prev, [sub.id]: { ...g, cash: v } }))}
                                            keyboardType="numeric"
                                            placeholder="0"
                                            placeholderTextColor="#555"
                                        />
                                    </View>
                                </View>

                                {/* Award Button */}
                                <TouchableOpacity
                                    style={[styles.goLiveBtn, awarding === sub.id && { opacity: 0.6 }]}
                                    onPress={() => handleAward(sub)}
                                    disabled={awarding === sub.id}
                                >
                                    <Text style={styles.goLiveText}>
                                        {awarding === sub.id ? 'Saving…' : '🏆 Award & Grade'}
                                    </Text>
                                </TouchableOpacity>
                            </>
                        )}

                        {isGraded && (
                            <View style={{ backgroundColor: 'rgba(0,200,83,0.08)', borderRadius: 10, padding: 14, borderColor: '#00C853', borderWidth: 1 }}>
                                <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: '#00C853', marginBottom: 4 }}>
                                    Graded: {sub.grade}  •  {sub.jc_awarded} JC  •  {sub.cash_awarded} ₸
                                </Text>
                                <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: '#888' }}>
                                    Reviewed {new Date(sub.reviewed_at).toLocaleDateString()}
                                </Text>
                            </View>
                        )}
                    </View>
                )}
            </View>
        );
    };

    return (
        <ScrollView style={styles.manageContainer} contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
            <Text style={[styles.sectionTitle, { fontFamily: 'Montserrat_800ExtraBold' }]}>Validation Hub</Text>

            {pending.length > 0 && (
                <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF9800', marginRight: 8 }} />
                        <Text style={[styles.formLabel, { color: '#FF9800', marginBottom: 0 }]}>
                            {pending.length} Awaiting Review
                        </Text>
                    </View>
                    {pending.map(renderCard)}
                </>
            )}

            {graded.length > 0 && (
                <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 12 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#00C853', marginRight: 8 }} />
                        <Text style={[styles.formLabel, { color: '#00C853', marginBottom: 0 }]}>
                            {graded.length} Graded
                        </Text>
                    </View>
                    {graded.map(renderCard)}
                </>
            )}
        </ScrollView>
    );
};







const CompanyProfileView = ({ initialProfile, onProfileUpdate }) => {
    const [profile, setProfile] = useState(initialProfile || {
        company_name: '', tagline: '', bio: '', industry: '', website: '', avatar_url: ''
    });
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [settingsTab, setSettingsTab] = useState('GENERAL');
    const [uploading, setUploading] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');

    useEffect(() => {
        if (initialProfile) setProfile(initialProfile);
    }, [initialProfile]);

    const handleSave = async () => {
        setSaving(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setSaving(false); return; }
        await supabase.from('employer_profiles').upsert({
            id: user.id,
            company_name: profile.company_name,
            tagline: profile.tagline,
            bio: profile.bio,
            industry: profile.industry,
            website: profile.website,
            avatar_url: profile.avatar_url,
        });
        setSaving(false);
        setSaved(true);
        onProfileUpdate?.();
        setTimeout(() => setSaved(false), 2500);
    };

    const handleAvatarUpload = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
        });

        if (!result.canceled && result.assets[0].uri) {
            setUploading(true);
            try {
                const uri = result.assets[0].uri;
                const { data: { user } } = await supabase.auth.getUser();
                const fileExt = uri.split('.').pop();
                const fileName = `logo_${Date.now()}.${fileExt}`;
                const filePath = `${user.id}/${fileName}`;

                const response = await fetch(uri);
                const blob = await response.blob();

                const { error: uploadError } = await supabase.storage
                    .from('avatars')
                    .upload(filePath, blob, { contentType: `image/${fileExt}` });

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('avatars')
                    .getPublicUrl(filePath);

                setProfile(p => ({ ...p, avatar_url: publicUrl }));

                // Auto-save the new URL
                await supabase.from('employer_profiles').update({
                    avatar_url: publicUrl
                }).eq('id', user.id);

                onProfileUpdate?.();
            } catch (err) {
                Alert.alert('Upload Error', err.message);
            } finally {
                setUploading(false);
            }
        }
    };

    const renderGeneral = () => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
            <Text style={styles.settingsModuleTitle}>Company Profile</Text>

            {/* Avatar Upload */}
            <View style={styles.avatarUploadContainer}>
                {profile.avatar_url ? (
                    <Image
                        source={{ uri: profile.avatar_url }}
                        style={{ width: 80, height: 80, borderRadius: 40, marginRight: 20, borderWidth: 2, borderColor: '#9C27B0' }}
                    />
                ) : (
                    <View style={[styles.avatarCircle, { width: 80, height: 80, borderRadius: 40, marginRight: 20 }]}>
                        <Text style={[styles.avatarInitials, { fontSize: 32 }]}>
                            {profile.company_name ? profile.company_name.charAt(0).toUpperCase() : '?'}
                        </Text>
                    </View>
                )}
                <View>
                    <TouchableOpacity style={styles.uploadBtn} onPress={handleAvatarUpload} disabled={uploading}>
                        <Ionicons name={uploading ? "sync-outline" : "cloud-upload-outline"} size={18} color="#FFF" style={{ marginRight: 8 }} />
                        <Text style={styles.uploadBtnText}>{uploading ? 'Uploading...' : 'Set Logo Image'}</Text>
                    </TouchableOpacity>
                    <Text style={{ color: '#666', fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 6 }}>
                        Paste a public image URL
                    </Text>
                </View>
            </View>

            {loading ? (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>Loading profile…</Text>
                </View>
            ) : (
                <>
                    <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Company Name</Text>
                        <TextInput
                            style={styles.settingsInput}
                            value={profile.company_name}
                            onChangeText={v => setProfile(p => ({ ...p, company_name: v }))}
                            placeholder="e.g. Acme Corp"
                            placeholderTextColor="#666"
                        />
                    </View>
                    <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Tagline</Text>
                        <TextInput
                            style={styles.settingsInput}
                            value={profile.tagline}
                            onChangeText={v => setProfile(p => ({ ...p, tagline: v }))}
                            placeholder="e.g. Building the future of fintech"
                            placeholderTextColor="#666"
                        />
                    </View>
                    <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Industry</Text>
                        <TextInput
                            style={styles.settingsInput}
                            value={profile.industry}
                            onChangeText={v => setProfile(p => ({ ...p, industry: v }))}
                            placeholder="e.g. FinTech / SaaS"
                            placeholderTextColor="#666"
                        />
                    </View>
                    <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>Website</Text>
                        <TextInput
                            style={styles.settingsInput}
                            value={profile.website}
                            onChangeText={v => setProfile(p => ({ ...p, website: v }))}
                            placeholder="https://yourcompany.com"
                            placeholderTextColor="#666"
                            autoCapitalize="none"
                            keyboardType="url"
                        />
                    </View>
                    <View style={styles.formGroup}>
                        <Text style={styles.formLabel}>About Us</Text>
                        <TextInput
                            style={[styles.settingsInput, { height: 100 }]}
                            value={profile.bio}
                            onChangeText={v => setProfile(p => ({ ...p, bio: v }))}
                            placeholder="Tell students what your company does and what kind of talent you're looking for…"
                            placeholderTextColor="#666"
                            multiline
                            textAlignVertical="top"
                        />
                    </View>

                    <View style={styles.settingsRowBetween}>
                        <View style={{ flex: 1 }} />
                        <TouchableOpacity style={styles.saveSettingsBtn} onPress={handleSave} disabled={saving}>
                            <Text style={styles.saveSettingsText}>
                                {saving ? 'Saving…' : saved ? '✓ Saved!' : 'Save Changes'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </>
            )}
        </ScrollView>
    );

    const renderVerification = () => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
            <Text style={styles.settingsModuleTitle}>Verification &amp; KYC</Text>
            <View style={styles.trustBanner}>
                <Ionicons name="shield-checkmark" size={32} color="#00C853" style={{ marginRight: 16 }} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.trustBannerTitle}>Verified Business Partner</Text>
                    <Text style={styles.trustBannerText}>Your documents are verified. You have full access to recruit Platinum Talent.</Text>
                </View>
            </View>
            {[
                { label: 'Certificate of Incorporation', sub: 'Uploaded Oct 12, 2025', verified: true },
                { label: 'Tax Identification Number', sub: 'Uploaded Oct 12, 2025', verified: true },
                { label: 'Director Identity Verification', sub: 'Awaiting submission', verified: false },
            ].map(doc => (
                <View key={doc.label} style={styles.docRow}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.docTitle}>{doc.label}</Text>
                        <Text style={styles.docSub}>{doc.sub}</Text>
                    </View>
                    {doc.verified ? (
                        <View style={styles.docStatusVerified}>
                            <Ionicons name="checkmark-circle" size={16} color="#00C853" />
                            <Text style={styles.docStatusTextVerified}>Verified</Text>
                        </View>
                    ) : (
                        <TouchableOpacity style={styles.docUploadAction}>
                            <Ionicons name="cloud-upload-outline" size={16} color="#FFF" />
                            <Text style={styles.docUploadText}>Upload</Text>
                        </TouchableOpacity>
                    )}
                </View>
            ))}
        </ScrollView>
    );

    const renderBilling = () => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
            <Text style={styles.settingsModuleTitle}>Billing &amp; Plans</Text>
            <View style={styles.walletBox}>
                <View>
                    <Text style={styles.walletLabel}>JumpCoin Balance</Text>
                    <Text style={styles.walletAmount}>120,500 <Text style={{ fontSize: 16, color: '#888' }}>JC</Text></Text>
                </View>
                <TouchableOpacity style={styles.walletRefillBtn}><Text style={styles.walletRefillText}>Refill</Text></TouchableOpacity>
            </View>
            <Text style={styles.sectionTitleSmall}>Active Plan</Text>
            <View style={[styles.planCard, { borderColor: '#00C853' }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={styles.planTitle}>Premium Tier</Text>
                    <View style={styles.planActiveBadge}><Text style={styles.planActiveText}>Active</Text></View>
                </View>
                <Text style={styles.planPrice}>$999<Text style={styles.planSub}>/month</Text></Text>
                <Text style={styles.planFeatures}>• Unlimited Job Posts{'\n'}• Access to Top 10% Leaderboard{'\n'}• 3 Admin Seats</Text>
            </View>
        </ScrollView>
    );

    const renderTeam = () => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
            <Text style={styles.settingsModuleTitle}>Team Management</Text>
            <View style={styles.inviteBox}>
                <Text style={styles.formLabel}>Invite New Member</Text>
                <View style={{ flexDirection: 'row' }}>
                    <TextInput style={[styles.settingsInput, { flex: 1, marginRight: 12, marginBottom: 0 }]} placeholder="colleague@company.com" placeholderTextColor="#666" value={inviteEmail} onChangeText={setInviteEmail} />
                    <TouchableOpacity style={styles.inviteBtn} onPress={() => { setInviteEmail(''); Alert.alert('Invite Sent'); }}><Text style={styles.inviteBtnText}>Invite</Text></TouchableOpacity>
                </View>
            </View>
        </ScrollView>
    );

    const renderSecurity = () => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
            <Text style={styles.settingsModuleTitle}>Security</Text>
            <View style={styles.emptyState}>
                <Ionicons name="lock-closed-outline" size={48} color="#555" />
                <Text style={styles.emptyStateText}>2FA and SSO settings coming soon</Text>
            </View>
        </ScrollView>
    );

    const renderContent = () => {
        switch (settingsTab) {
            case 'VERIFICATION': return renderVerification();
            case 'BILLING': return renderBilling();
            case 'TEAM': return renderTeam();
            case 'SECURITY': return renderSecurity();
            default: return renderGeneral();
        }
    };

    return (
        <View style={styles.settingsContainer}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <View>
                    <Text style={styles.sectionTitle}>Company Profile</Text>
                    <Text style={styles.sectionSub}>Edit your public employer identity.</Text>
                </View>
                <TouchableOpacity onPress={() => setIsMenuOpen(true)}>
                    <Ionicons name="settings" size={28} color="#9C27B0" />
                </TouchableOpacity>
            </View>

            <View style={{ flex: 1 }}>{renderContent()}</View>

            <Modal visible={isMenuOpen} animationType="fade" transparent={true}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', padding: 20, justifyContent: 'center' }}>
                    <View style={{ backgroundColor: '#1A1A1A', borderRadius: 16, padding: 20 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <Text style={{ color: '#FFF', fontFamily: 'Inter_700Bold', fontSize: 18 }}>Settings</Text>
                            <TouchableOpacity onPress={() => setIsMenuOpen(false)}><Ionicons name="close" size={24} color="#FFF" /></TouchableOpacity>
                        </View>
                        {[
                            { id: 'GENERAL', icon: 'person-outline', label: 'General' },
                            { id: 'VERIFICATION', icon: 'shield-checkmark-outline', label: 'Verification' },
                            { id: 'BILLING', icon: 'card-outline', label: 'Billing & Plans' },
                            { id: 'TEAM', icon: 'people-outline', label: 'Team' },
                            { id: 'SECURITY', icon: 'lock-closed-outline', label: 'Security' },
                        ].map(tab => (
                            <TouchableOpacity key={tab.id} style={[styles.sidebarTab, settingsTab === tab.id && styles.sidebarTabActive, { marginBottom: 8 }]} onPress={() => { setSettingsTab(tab.id); setIsMenuOpen(false); }}>
                                <Ionicons name={tab.icon} size={20} color={settingsTab === tab.id ? '#9C27B0' : '#888'} style={{ marginRight: 12 }} />
                                <Text style={[styles.sidebarTabText, settingsTab === tab.id && styles.sidebarTabTextActive, { fontSize: 15 }]}>{tab.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </Modal>
        </View>
    );
};





const ToastNotification = ({ visible, message }) => {
    if (!visible) return null;
    return (
        <View style={styles.toastContainer}>
            <Ionicons name="checkmark-circle" size={20} color="#00C853" style={{ marginRight: 8 }} />
            <Text style={styles.toastText}>{message}</Text>
        </View>
    );
};

const ManualTaskCreationView = ({ onBack }) => {
    const [draftSaved, setDraftSaved] = useState(false);

    // Simulate Auto-Save
    React.useEffect(() => {
        const interval = setInterval(() => {
            setDraftSaved(true);
            setTimeout(() => setDraftSaved(false), 3000); // Hide after 3s
        }, 15000); // Trigger every 15s for demo purposes (req: 30s)
        return () => clearInterval(interval);
    }, []);
    return (
        <View style={styles.manageContainer}>
            {/* Top Navigation Bar */}
            <View style={styles.creationHeader}>
                <TouchableOpacity onPress={onBack} style={styles.creationBackBtn}>
                    <Ionicons name="close" size={28} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveDraftBtn}>
                    <Text style={styles.saveDraftText}>Save Draft</Text>
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                {/* Form Fields */}
                <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Task Title</Text>
                    <TextInput
                        style={styles.titleInput}
                        placeholder="e.g. Senior Python Scripting for Data Analysis"
                        placeholderTextColor="#666"
                    />
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Industry Category</Text>
                    <View style={styles.dropdownMock}>
                        <Text style={styles.dropdownText}>Select Category...</Text>
                        <Ionicons name="chevron-down" size={20} color="#888" />
                    </View>
                </View>

                <View style={styles.formGroup}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <Text style={[styles.formLabel, { marginBottom: 0 }]}>Technical Requirements (TZ)</Text>
                        <TouchableOpacity style={styles.aiReviewBtn} onPress={() => alert('AI Scanning TZ for clarity and suggesting improvements...')}>
                            <Ionicons name="sparkles" size={14} color="#9C27B0" style={{ marginRight: 4 }} />
                            <Text style={styles.aiReviewText}>AI Review</Text>
                        </TouchableOpacity>
                    </View>
                    <TextInput
                        style={styles.textAreaInput}
                        placeholder="Outline the technical assignment limits, required APIs, and grading constraints..."
                        placeholderTextColor="#666"
                        multiline={true}
                        textAlignVertical="top"
                    />
                </View>

                <View style={styles.rowFormGroup}>
                    <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
                        <Text style={styles.formLabel}>Reward / Budget</Text>
                        <View style={styles.budgetInputCont}>
                            <Text style={styles.currencySymbol}>$</Text>
                            <TextInput
                                style={styles.budgetInput}
                                placeholder="0.00"
                                placeholderTextColor="#666"
                                keyboardType="numeric"
                            />
                        </View>
                    </View>
                    <View style={[styles.formGroup, { flex: 1, marginLeft: 10 }]}>
                        <Text style={styles.formLabel}>Deadline</Text>
                        <View style={styles.dropdownMock}>
                            <Text style={styles.dropdownText}>Select Date</Text>
                            <Ionicons name="calendar-outline" size={20} color="#888" />
                        </View>
                    </View>
                </View>

                {/* Verification Toggle */}
                <View style={styles.toggleGroup}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.toggleLabel}>Expert Review Only</Text>
                        <Text style={styles.toggleSub}>Limit applicants to the top 10% of the Leaderboard.</Text>
                    </View>
                    <Switch
                        value={true}
                        onValueChange={() => { }}
                        trackColor={{ false: "#333", true: "#00C853" }}
                        thumbColor={"#FFF"}
                    />
                </View>

            </ScrollView>

            <View style={styles.publishBottomCont}>
                <TouchableOpacity style={styles.publishMainBtn} onPress={() => alert('Summary Modal: Cost $150. Estimated Reach: 450 Students. Proceed?')}>
                    <Text style={styles.publishMainText}>Publish Task</Text>
                </TouchableOpacity>
            </View>

            <ToastNotification visible={draftSaved} message="Draft Saved" />
        </View>
    );
};

export default function EmployerDashboard({ onBack }) {
    const [activeTab, setActiveTab] = useState('MANAGE_TASKS');
    const [showManualCreation, setShowManualCreation] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [empProfile, setEmpProfile] = useState({
        company_name: 'Acme Corp.',
        avatar_url: '',
        tagline: 'Leading the future'
    });
    const sidebarAnim = useRef(new Animated.Value(-width)).current;

    useEffect(() => {
        fetchEmpProfile();
    }, []);

    const fetchEmpProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
            .from('employer_profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();
        if (data) setEmpProfile(data);
    };

    useEffect(() => {
        Animated.timing(sidebarAnim, {
            toValue: isSidebarOpen ? 0 : -width,
            duration: 320,
            easing: Easing.out(Easing.poly(3)),
            useNativeDriver: true,
        }).start();
    }, [isSidebarOpen]);

    const renderContent = () => {
        switch (activeTab) {
            case 'PUBLISHED_TASKS': return <PublishedTasksView />;
            case 'MANAGE_TASKS': return <ManageTasksView onPublished={() => setActiveTab('PUBLISHED_TASKS')} />;
            case 'TALENT_FEED': return <TalentFeedView />;
            case 'VALIDATION_HUB': return <ValidationHubView />;
            case 'COMPANY_PROFILE': return <CompanyProfileView onProfileUpdate={fetchEmpProfile} initialProfile={empProfile} />;
            case 'GLOBAL_LEADERBOARD': return <LocalLeaderboard onBack={() => setActiveTab('MANAGE_TASKS')} />;
            default: return <ManageTasksView onPublished={() => setActiveTab('PUBLISHED_TASKS')} />;
        }
    };

    // Sidebar Render
    const renderSidebar = () => (
        <>
            {/* Dim overlay */}
            {isSidebarOpen && (
                <TouchableOpacity
                    style={epStyles.sidebarOverlay}
                    activeOpacity={1}
                    onPress={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Animated Sidebar Panel */}
            <Animated.View style={[epStyles.leftSidebar, { transform: [{ translateX: sidebarAnim }] }]}>

                {/* Header: Avatar + Company */}
                <View style={epStyles.sidebarHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={epStyles.avatarGlow}>
                            <View style={epStyles.avatarInner}>
                                {empProfile.avatar_url ? (
                                    <Image source={{ uri: empProfile.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22 }} />
                                ) : (
                                    <Ionicons name="business" size={22} color="#FFF" />
                                )}
                            </View>
                        </View>
                        <View style={{ marginLeft: 16 }}>
                            <Text style={epStyles.userName}>{empProfile.company_name.split(' ')[0]}</Text>
                            <Text style={epStyles.companyName}>{empProfile.company_name}</Text>
                        </View>
                    </View>
                    <TouchableOpacity onPress={() => setIsSidebarOpen(false)}>
                        <Ionicons name="close" size={28} color="#666" />
                    </TouchableOpacity>
                </View>

                {/* JC Balance Pill */}
                <View style={epStyles.jcBillContainer}>
                    <View style={epStyles.jcBillPill}>
                        <View style={epStyles.jcCoinIcon}>
                            <Text style={epStyles.jcCoinText}>JC</Text>
                        </View>
                        <Text style={epStyles.jcBalance}>120,500 JC</Text>
                    </View>
                    <Text style={epStyles.planBadge}>Premium Tier</Text>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>

                    {/* Quick Links */}
                    <View style={epStyles.sidebarSection}>
                        <TouchableOpacity
                            style={epStyles.quickLinkBtn}
                            onPress={() => { setIsSidebarOpen(false); setActiveTab('PUBLISHED_TASKS'); }}
                        >
                            <Ionicons name="briefcase-outline" size={20}
                                color={activeTab === 'PUBLISHED_TASKS' ? '#00C853' : '#E1BEE7'}
                                style={{ marginRight: 12 }} />
                            <Text style={[epStyles.quickLinkText, activeTab === 'PUBLISHED_TASKS' && { color: '#00C853' }]}>Published Tasks</Text>
                            <View style={{ flex: 1 }} />
                            <View style={[epStyles.statusDot, { backgroundColor: '#00C853' }]} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={epStyles.quickLinkBtn}
                            onPress={() => { setIsSidebarOpen(false); setActiveTab('GLOBAL_LEADERBOARD'); }}
                        >
                            <Ionicons name="trophy-outline" size={20}
                                color={activeTab === 'GLOBAL_LEADERBOARD' ? '#FFD700' : '#E1BEE7'}
                                style={{ marginRight: 12 }} />
                            <Text style={[epStyles.quickLinkText, activeTab === 'GLOBAL_LEADERBOARD' && { color: '#FFD700' }]}>Student Leaderboard</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={epStyles.quickLinkBtn}
                            onPress={() => { setIsSidebarOpen(false); setIsSettingsOpen(true); }}
                        >
                            <Ionicons name="settings-outline" size={20} color="#78909C" style={{ marginRight: 12 }} />
                            <Text style={epStyles.quickLinkText}>Settings</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Create Task CTA */}
                    <View style={epStyles.sidebarSection}>
                        <Text style={epStyles.sidebarSectionTitle}>Quick Actions</Text>
                        <TouchableOpacity
                            style={epStyles.createTaskBtn}
                            onPress={() => { setIsSidebarOpen(false); setShowManualCreation(true); }}
                        >
                            <LinearGradient
                                colors={['#7B1FA2', '#9C27B0']}
                                style={epStyles.createTaskGradient}
                            >
                                <Ionicons name="add-circle" size={20} color="#FFF" style={{ marginRight: 10 }} />
                                <Text style={epStyles.createTaskText}>Create New Task</Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[epStyles.quickLinkBtn, { marginTop: 0 }]}
                            onPress={() => { setIsSidebarOpen(false); setActiveTab('MANAGE_TASKS'); }}
                        >
                            <Ionicons name="grid-outline" size={20} color="#E1BEE7" style={{ marginRight: 12 }} />
                            <Text style={epStyles.quickLinkText}>Template Library</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </Animated.View>
        </>
    );

    if (showManualCreation) {
        return (
            <SafeAreaView style={styles.container}>
                <ManualTaskCreationView onBack={() => setShowManualCreation(false)} />
                {renderSidebar()}
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => setIsSidebarOpen(true)} style={styles.menuAnchorBtn}>
                    <Ionicons name="menu" size={28} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Employer Portal</Text>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="log-out-outline" size={24} color="#888" />
                </TouchableOpacity>
            </View>

            {/* Main Content Area */}
            <View style={styles.contentArea}>
                {renderContent()}
            </View>

            {/* Settings Hub Overlay */}
            <SettingsHub
                visible={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                onLogout={() => { setIsSettingsOpen(false); onBack(); }}
            />

            {/* Employer Bottom Navigation */}
            <View style={styles.bottomNav}>
                <TouchableOpacity
                    style={styles.navItem}
                    onPress={() => setActiveTab('MANAGE_TASKS')}
                >
                    <Ionicons name={activeTab === 'MANAGE_TASKS' ? "add-circle" : "add-circle-outline"} size={26} color={activeTab === 'MANAGE_TASKS' ? "#9C27B0" : "#888"} />
                    <Text style={[styles.navText, { color: activeTab === 'MANAGE_TASKS' ? '#9C27B0' : '#888' }]}>Manage</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.navItem}
                    onPress={() => setActiveTab('TALENT_FEED')}
                >
                    <Ionicons name={activeTab === 'TALENT_FEED' ? "people" : "people-outline"} size={26} color={activeTab === 'TALENT_FEED' ? "#9C27B0" : "#888"} />
                    <Text style={[styles.navText, { color: activeTab === 'TALENT_FEED' ? '#9C27B0' : '#888' }]}>Talent</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.navItem}
                    onPress={() => setActiveTab('VALIDATION_HUB')}
                >
                    <Ionicons name={activeTab === 'VALIDATION_HUB' ? "shield-checkmark" : "shield-checkmark-outline"} size={26} color={activeTab === 'VALIDATION_HUB' ? "#9C27B0" : "#888"} />
                    <Text style={[styles.navText, { color: activeTab === 'VALIDATION_HUB' ? '#9C27B0' : '#888' }]}>Validate</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.navItem}
                    onPress={() => setActiveTab('COMPANY_PROFILE')}
                >
                    <Ionicons name={activeTab === 'COMPANY_PROFILE' ? "business" : "business-outline"} size={26} color={activeTab === 'COMPANY_PROFILE' ? "#9C27B0" : "#888"} />
                    <Text style={[styles.navText, { color: activeTab === 'COMPANY_PROFILE' ? '#9C27B0' : '#888' }]}>Company</Text>
                </TouchableOpacity>
            </View>

            {renderSidebar()}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    templateGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginTop: 20,
    },
    templateCard: {
        width: (width - 60) / 2,
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#333',
    },
    templateIconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    templateTitle: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        marginBottom: 4,
    },
    templateCategory: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        marginBottom: 12,
    },
    templateBadge: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 6,
        alignSelf: 'flex-start',
    },
    templateBadgeText: {
        color: '#AAA',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 9,
        textTransform: 'uppercase',
    },
    customTaskBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
    },
    customTaskText: {
        color: '#9C27B0',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        marginRight: 4,
    },
    // Smart Builder Styles
    vibeContainer: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
    },
    vibeCard: {
        flex: 1,
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#333',
        alignItems: 'center',
    },
    vibeCardActive: {
        borderColor: '#9C27B0',
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
    },
    vibeLabel: {
        color: '#888',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        marginTop: 8,
    },
    vibeSub: {
        color: '#666',
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        textAlign: 'center',
        marginTop: 2,
    },
    autoPriceItem: {
        flex: 1,
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    autoPriceLabel: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        marginBottom: 4,
    },
    autoPriceValue: {
        color: '#FFF',
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 18,
    },
    autoTag: {
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
    },
    autoTagText: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
    },
    contentArea: {
        flex: 1,
    },
    bottomNav: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 5,
        minWidth: 70,
    },
    navText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
        marginTop: 4,
    },
    centerView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
    },
    hubContainer: {
        flex: 1,
        paddingTop: 20,
        paddingLeft: 20,
        paddingBottom: 20,
    },
    kanbanCol: {
        width: 260,
        backgroundColor: '#161618',
        borderRadius: 16,
        padding: 16,
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    colTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
        marginBottom: 16,
    },
    kanbanCard: {
        backgroundColor: '#222',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    kStudent: {
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        color: '#E1BEE7', // Light purple for names
        marginBottom: 4,
    },
    kTask: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#CCC',
        marginBottom: 12,
    },
    kProgressCont: {
        marginTop: 4,
    },
    kProgressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    kProgressLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#888',
    },
    kProgressBarBg: {
        height: 6,
        backgroundColor: '#333',
        borderRadius: 3,
        overflow: 'hidden',
    },
    kProgressBarFill: {
        height: '100%',
        backgroundColor: '#9C27B0',
    },
    kApproveBtn: {
        backgroundColor: 'rgba(76, 175, 80, 0.15)',
        borderWidth: 1,
        borderColor: '#4CAF50',
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    kApproveText: {
        color: '#4CAF50',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    studentCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#333',
    },
    studentHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    avatarCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#9C27B0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    avatarInitials: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
    },
    studentInfo: {
        flex: 1,
    },
    studentName: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
    },
    studentRole: {
        color: '#CCC',
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
    },
    rankBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
    },
    rankText: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
        marginLeft: 4,
    },
    scorecardGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#121212',
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    scoreItem: {
        alignItems: 'center',
    },
    scoreValue: {
        color: '#4CAF50',
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        marginBottom: 4,
    },
    scoreLabel: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
    },
    hireBtn: {
        backgroundColor: '#00C853',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    hireBtnText: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 15,
    },
    costValueSmall: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        color: '#FFF',
    },
    // New Talent Feed Styles
    filterContainer: {
        marginBottom: 16,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#333',
        height: 48,
        marginBottom: 8,
    },
    searchInput: {
        flex: 1,
        color: '#FFF',
        fontFamily: 'Inter_400Regular',
    },
    filterBtn: {
        padding: 8,
        backgroundColor: 'rgba(123, 31, 162, 0.1)',
        borderRadius: 8,
        marginLeft: 8,
    },
    tagsScroll: {
        flexDirection: 'row',
        maxHeight: 32,
    },
    activeTagChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        paddingHorizontal: 10,
        paddingVertical: 4,
        marginRight: 8,
        borderWidth: 1,
        borderColor: 'rgba(123, 31, 162, 0.3)',
    },
    activeTagText: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    studentCardAdv: {
        backgroundColor: '#121212',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(123, 31, 162, 0.2)',
    },
    skillsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 6,
    },
    skillPill: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginRight: 6,
        marginBottom: 4,
    },
    skillText: {
        color: '#AAA',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
    },
    performanceGauge: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        borderWidth: 2,
        borderColor: '#00C853',
    },
    perfScore: {
        color: '#00C853',
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 16,
    },
    perfLabel: {
        color: '#00C853',
        fontFamily: 'Inter_400Regular',
        fontSize: 8,
    },
    offerBtnRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.05)',
        paddingTop: 16,
    },
    softOfferBtn: {
        backgroundColor: '#1E1E1E',
        borderWidth: 1,
        borderColor: '#7B1FA2',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    softOfferText: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    hireBtnAdv: {
        backgroundColor: '#00C853',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    hireBtnTextAdv: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
    },
    // Talent Detail Modal Styles
    detailContainer: {
        flex: 1,
        backgroundColor: '#121212',
    },
    detailHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        marginBottom: 10,
    },
    detailRankBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(156, 39, 176, 0.15)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.4)',
    },
    detailIntro: {
        alignItems: 'center',
        paddingHorizontal: 30,
        marginBottom: 30,
    },
    detailName: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 24,
        color: '#FFF',
        marginBottom: 4,
    },
    detailRole: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        color: '#9C27B0',
        marginBottom: 12,
    },
    detailBio: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#AAA',
        textAlign: 'center',
        lineHeight: 20,
    },
    detailSectionTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#FFF',
        paddingHorizontal: 20,
        marginBottom: 16,
        marginTop: 10,
    },
    perfGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 30,
    },
    perfGridItem: {
        flex: 1,
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginHorizontal: 4,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    perfGridValue: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 20,
        color: '#00C853',
        marginBottom: 4,
    },
    perfGridLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        color: '#888',
        textAlign: 'center',
    },
    skillsMatrix: {
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        marginHorizontal: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: '#2A2A2A',
        marginBottom: 30,
    },
    matrixRow: {
        marginBottom: 12,
    },
    matrixLabelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    matrixSkillText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#FFF',
    },
    matrixMasteryText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#00C853',
    },
    matrixBarBg: {
        height: 6,
        backgroundColor: '#333',
        borderRadius: 3,
        overflow: 'hidden',
    },
    matrixBarFill: {
        height: '100%',
        backgroundColor: '#00C853',
        borderRadius: 3,
    },
    auraBox: {
        flexDirection: 'row',
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        marginHorizontal: 20,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.4)',
        marginBottom: 30,
    },
    auraText: {
        flex: 1,
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#E1BEE7',
        lineHeight: 22,
    },
    privateNotesInput: {
        backgroundColor: '#1A1A1A',
        marginHorizontal: 20,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#333',
        minHeight: 120,
        color: '#FFF',
        fontFamily: 'Inter_400Regular',
        marginBottom: 20,
    },
    detailActionFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#1A1A1A',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    },
    footerSoftBtn: {
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#7B1FA2',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    footerSoftText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#E1BEE7',
    },
    footerOfficialBtn: {
        backgroundColor: '#00C853',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    footerOfficialText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
    },
    // Account Settings Styles
    settingsContainer: {
        flex: 1,
        padding: 20,
        paddingBottom: 0,
    },
    settingsLayout: {
        flex: 1,
        flexDirection: 'row',
        marginTop: 10,
    },
    settingsSidebar: {
        width: 140,
        borderRightWidth: 1,
        borderRightColor: '#2A2A2A',
        paddingRight: 10,
    },
    sidebarTab: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 8,
        marginBottom: 4,
    },
    sidebarTabActive: {
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
    },
    sidebarTabText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#888',
        flexShrink: 1,
    },
    sidebarTabTextActive: {
        color: '#FFF',
    },
    settingsMainContent: {
        flex: 1,
        paddingLeft: 20,
    },
    settingsModuleTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 20,
        color: '#FFF',
        marginBottom: 20,
    },
    avatarUploadContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    uploadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
    },
    uploadBtnText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    settingsInput: {
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 8,
        padding: 14,
        color: '#FFF',
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        marginBottom: 16,
    },
    settingsRowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
    },
    publicPreviewBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#9C27B0',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
    },
    publicPreviewText: {
        color: '#9C27B0',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    saveSettingsBtn: {
        backgroundColor: '#00C853',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    saveSettingsText: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
    },
    trustBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(0, 200, 83, 0.3)',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    trustBannerTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#00C853',
        marginBottom: 4,
    },
    trustBannerText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#AAA',
        lineHeight: 18,
    },
    docRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    docTitle: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#FFF',
        marginBottom: 4,
    },
    docSub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
    },
    docStatusVerified: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    docStatusTextVerified: {
        color: '#00C853',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 11,
        marginLeft: 4,
    },
    docUploadAction: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#333',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
    },
    docUploadText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        marginLeft: 6,
    },
    walletBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#121212',
        borderWidth: 1,
        borderColor: '#00C853',
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
    },
    walletLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
        marginBottom: 4,
    },
    walletAmount: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 28,
        color: '#00C853',
    },
    walletRefillBtn: {
        backgroundColor: '#00C853',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
    },
    walletRefillText: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
    },
    sectionTitleSmall: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
        marginBottom: 12,
        marginTop: 8,
    },
    planCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        padding: 20,
        borderWidth: 1,
        borderColor: '#333',
        marginBottom: 24,
    },
    planTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#FFF',
    },
    planActiveBadge: {
        backgroundColor: '#00C853',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    planActiveText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 10,
        color: '#FFF',
    },
    planPrice: {
        fontFamily: 'Inter_700Bold',
        fontSize: 24,
        color: '#FFF',
        marginTop: 8,
        marginBottom: 12,
    },
    planSub: {
        fontSize: 14,
        color: '#888',
        fontFamily: 'Inter_400Regular',
    },
    planFeatures: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#CCC',
        lineHeight: 22,
    },
    cardRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#333',
        marginBottom: 12,
    },
    cardText: {
        flex: 1,
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#FFF',
    },
    addCardBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    addCardText: {
        color: '#00C853',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    inviteBox: {
        backgroundColor: '#121212',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    inviteBtn: {
        backgroundColor: '#7B1FA2',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    inviteBtnText: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
    },
    teamMemberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        padding: 12,
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#333',
    },
    teamName: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#FFF',
    },
    teamEmail: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
    },
    rolePill: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    roleText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 11,
    },
    securityBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#333',
        marginBottom: 24,
    },
    securityBoxTitle: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 15,
        color: '#FFF',
        marginBottom: 4,
    },
    securityBoxSub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
        lineHeight: 18,
    },
    passwordResetBtn: {
        borderWidth: 1,
        borderColor: '#888',
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 24,
    },
    passwordResetText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#CCC',
    },
    sessionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#121212',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    sessionOS: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#FFF',
    },
    sessionLoc: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
        marginTop: 2,
    },
    logoutAllBtn: {
        marginTop: 20,
        paddingVertical: 14,
        alignItems: 'center',
        backgroundColor: 'rgba(244, 67, 54, 0.1)',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(244, 67, 54, 0.4)',
    },
    logoutAllText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#F44336',
    },
    manageContainer: {
        flex: 1,
        padding: 20,
    },
    sectionTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 22,
        color: '#FFF',
        marginBottom: 8,
    },
    sectionSub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        marginBottom: 24,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    templateCard: {
        width: '48%',
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#333',
        alignItems: 'center',
    },
    iconWrapper: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    templateTitle: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#FFF',
        textAlign: 'center',
        marginBottom: 8,
    },
    templateCost: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#4CAF50',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#1E1E1E',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        minHeight: 300,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 20,
        color: '#FFF',
    },
    summaryBox: {
        backgroundColor: '#121212',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#333',
        marginBottom: 24,
    },
    summaryLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        marginBottom: 4,
    },
    summaryValue: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 18,
        color: '#FFF',
        marginBottom: 16,
    },
    aiSetupBox: {
        flexDirection: 'row',
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
        marginBottom: 16,
    },
    aiText: {
        flex: 1,
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#E1BEE7',
        lineHeight: 18,
    },
    costRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingTop: 16,
    },
    costValue: {
        fontFamily: 'Inter_700Bold',
        fontSize: 24,
        color: '#00C853', // Vibrant green requested
    },
    goLiveBtn: {
        backgroundColor: '#00C853',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    goLiveText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
    },
    companyCard: {
        backgroundColor: '#1E1E1E',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#333',
    },
    companyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    companyLogo: {
        width: 60,
        height: 60,
        borderRadius: 12,
        backgroundColor: '#3F51B5',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    companyInitials: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
    },
    companyName: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 20,
    },
    companyTier: {
        color: '#E1BEE7',
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
    },
    billingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
    },
    billingLabel: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
    },
    billingValue: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
    },
    settingsBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#2A2A2A',
        borderRadius: 12,
        paddingVertical: 14,
    },
    settingsText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 15,
    },
    roiBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(0, 200, 83, 0.3)',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    roiTitle: {
        color: '#00C853',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        marginBottom: 4,
    },
    roiText: {
        color: '#CCC',
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        lineHeight: 18,
    },
    bountyBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 215, 0, 0.1)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 215, 0, 0.3)',
    },
    bountyText: {
        color: '#FFD700',
        fontFamily: 'Inter_700Bold',
        fontSize: 13,
    },
    takeStaffCont: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 12,
        backgroundColor: '#1A1A1A',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#333',
    },
    takeStaffLabel: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 200, 83, 0.15)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        marginLeft: 8,
    },
    verifiedText: {
        color: '#00C853',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
        marginLeft: 4,
    },
    menuAnchorBtn: {
        padding: 5,
    },
    sidebarOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: width,
        height: height,
        flexDirection: 'row',
        zIndex: 100,
    },
    sidebarCloseArea: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sidebarContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: width * 0.75,
        height: height,
        backgroundColor: 'rgba(18, 18, 18, 0.95)',
        borderRightWidth: 1,
        borderRightColor: '#2A2A2A',
        paddingTop: Platform.OS === 'ios' ? 50 : 30,
        paddingHorizontal: 20,
    },
    sidebarHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 40,
    },
    sidebarAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#2A2A2A',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#9C27B0',
        marginRight: 16,
        shadowColor: "#9C27B0",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 10,
    },
    sidebarUsername: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#FFF',
    },
    sidebarCompany: {
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
        color: '#888',
        marginTop: 2,
    },
    sidebarMenu: {
        flex: 1,
    },
    sidebarMenuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
    },
    sidebarMenuText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        color: '#CCC',
    },
    sidebarCreateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#9C27B0',
        paddingVertical: 16,
        borderRadius: 12,
        marginBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    sidebarCreateText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 16,
        color: '#FFF',
    },
    creationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    creationBackBtn: {
        padding: 5,
    },
    saveDraftBtn: {
        backgroundColor: '#2A2A2A',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    saveDraftText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#CCC',
    },
    formGroup: {
        marginBottom: 20,
    },
    rowFormGroup: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    formLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#888',
        marginBottom: 8,
    },
    titleInput: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#FFF',
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        padding: 16,
    },
    dropdownMock: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        padding: 16,
    },
    dropdownText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 16,
        color: '#FFF',
    },
    textAreaInput: {
        fontFamily: 'Inter_400Regular',
        fontSize: 15,
        color: '#FFF',
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        padding: 16,
        height: 120,
    },
    budgetInputCont: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        paddingHorizontal: 16,
    },
    currencySymbol: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 18,
        color: '#888',
        marginRight: 8,
    },
    budgetInput: {
        flex: 1,
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        color: '#FFF',
        paddingVertical: 16,
    },
    publishBottomCont: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 20 : 10,
        left: 20,
        right: 20,
    },
    publishMainBtn: {
        backgroundColor: '#00C853',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    publishMainText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#FFF',
    },
    aiReviewBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(156, 39, 176, 0.1)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(156, 39, 176, 0.3)',
    },
    aiReviewText: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    toastContainer: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 90 : 80, // Above publish button
        right: 20,
        backgroundColor: '#1A1A1A',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#333',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    toastText: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginLeft: 6,
    },
    toggleGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1A1A1A',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#333',
        marginTop: 10,
    },
    toggleLabel: {
        color: '#FFF',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 15,
        marginBottom: 4,
    },
    toggleSub: {
        color: '#888',
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
    },
    // --- Published Tasks Dashboard Styles ---
    ptStatsBar: {
        flexDirection: 'row',
        backgroundColor: '#1A1A1A',
        borderRadius: 14,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    ptStatItem: {
        flex: 1,
        alignItems: 'center',
    },
    ptStatValue: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 24,
    },
    ptStatLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#888',
        marginTop: 2,
        textAlign: 'center',
    },
    ptStatDivider: {
        width: 1,
        backgroundColor: '#2A2A2A',
        marginHorizontal: 8,
    },
    ptCard: {
        backgroundColor: '#1E1E1E',
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
        marginBottom: 14,
    },
    ptCardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    ptStatusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
    },
    ptStatusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        marginRight: 6,
    },
    ptStatusText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    ptCardTitle: {
        fontFamily: 'Montserrat_800ExtraBold',
        fontSize: 16,
        color: '#FFF',
        marginBottom: 10,
    },
    ptCardMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
        marginBottom: 14,
    },
    ptApplicantBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(123,31,162,0.15)',
        borderWidth: 1,
        borderColor: 'rgba(123,31,162,0.3)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
    },
    ptApplicantText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        color: '#E1BEE7',
    },
    ptMetaChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2A2A2A',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
    },
    ptMetaChipText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#CCC',
    },
    ptPipelineCont: {
        marginBottom: 10,
        gap: 6,
    },
    ptPipelineStage: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    ptPipelineBarBg: {
        flex: 1,
        height: 5,
        backgroundColor: '#2A2A2A',
        borderRadius: 3,
        overflow: 'hidden',
    },
    ptPipelineBarFill: {
        height: '100%',
        borderRadius: 3,
    },
    ptPipelineLabel: {
        fontFamily: 'Inter_400Regular',
        fontSize: 10,
        color: '#888',
        width: 90,
        textAlign: 'right',
    },
    ptCtrRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 6,
    },
    ptCtrText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#888',
        flex: 1,
    },
    ptCtrBarBg: {
        width: 50,
        height: 5,
        backgroundColor: '#2A2A2A',
        borderRadius: 3,
        overflow: 'hidden',
    },
    ptCtrBarFill: {
        height: '100%',
        backgroundColor: '#00C853',
        borderRadius: 3,
    },
    ptExpandedCont: {
        marginTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#2A2A2A',
        paddingTop: 16,
        gap: 12,
    },
    ptActionRow: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
    },
    ptActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#444',
        backgroundColor: '#1A1A1A',
    },
    ptActionText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#888',
    },
    ptTopCandidatesBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(123,31,162,0.1)',
        borderWidth: 1,
        borderColor: 'rgba(123,31,162,0.3)',
        borderRadius: 12,
        padding: 12,
    },
    ptTopCandidatesText: {
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        color: '#E1BEE7',
    },
    ptAutoPayRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    ptAutoPayLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#FFF',
        marginBottom: 2,
    },
    ptAutoPaySub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11,
        color: '#888',
    },
    ptP2PRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    ptP2PText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#E1BEE7',
    },
    ptCandidateHeader: {
        flexDirection: 'row',
        paddingHorizontal: 4,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#2A2A2A',
    },
    ptCandidateRow: {
        flexDirection: 'row',
        paddingHorizontal: 4,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#1E1E1E',
        borderRadius: 8,
    },
    ptCandidateCell: {
        flex: 1,
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#FFF',
    },
    createTemplateCTA: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1E1E',
        borderWidth: 1,
        borderColor: 'rgba(0, 200, 83, 0.3)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
    },
    createTemplateCTALeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 8,
    },
    createTemplateCTAIcon: {
        width: 46,
        height: 46,
        borderRadius: 12,
        backgroundColor: 'rgba(0, 200, 83, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    createTemplateCTATitle: {
        fontFamily: 'Inter_700Bold',
        fontSize: 15,
        color: '#FFF',
        marginBottom: 3,
    },
    createTemplateCTASub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 12,
        color: '#888',
    },
    // ── Empty state & Form styles ─────────────────────────────────────────────
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        paddingHorizontal: 20,
    },
    emptyStateTitle: {
        fontFamily: 'Montserrat_700Bold',
        fontSize: 18,
        color: '#FFF',
        marginTop: 16,
        marginBottom: 8,
        textAlign: 'center',
    },
    emptyStateText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#888',
        textAlign: 'center',
        lineHeight: 22,
    },
    formGroup: {
        marginBottom: 18,
    },
    formLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 13,
        color: '#999',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    settingsInput: {
        backgroundColor: '#1E1E1E',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontFamily: 'Inter_400Regular',
        fontSize: 14,
        color: '#FFF',
    },
    ptStatsBar: {
        flexDirection: 'row',
        backgroundColor: '#1A1A1A',
        borderRadius: 14,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#2A2A2A',
    },
    ptStatItem: { flex: 1, alignItems: 'center' },
    ptStatValue: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 22, marginBottom: 2 },
    ptStatLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#888' },
    ptStatDivider: { width: 1, backgroundColor: '#2A2A2A', marginHorizontal: 12 },
    ptCard: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        borderWidth: 1.5,
        padding: 16,
        marginBottom: 14,
    },
    ptCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    ptStatusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    ptStatusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
    ptStatusText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    ptCardTitle: { fontFamily: 'Montserrat_700Bold', fontSize: 16, color: '#FFF', marginBottom: 10 },
    ptCardMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
    ptMetaChip: {
        backgroundColor: '#262626',
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 4,
        flexDirection: 'row',
        alignItems: 'center',
    },
    ptMetaChipText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#AAA' },
    ptExpandedCont: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#2A2A2A' },
    ptActionRow: { flexDirection: 'row', gap: 10, marginBottom: 12, flexWrap: 'wrap' },
    ptActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#444',
    },
    ptActionText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: '#888' },
});


// ─── Employer Sidebar Styles (matches Student Gamification Hub) ──────────────
const epStyles = StyleSheet.create({
    sidebarOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 100,
    },
    leftSidebar: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: width * 0.85,
        backgroundColor: 'rgba(20,20,22,0.97)',
        zIndex: 101,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 20,
        borderRightWidth: 1,
        borderRightColor: 'rgba(255,255,255,0.08)',
    },
    sidebarHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    avatarGlow: {
        width: 52,
        height: 52,
        borderRadius: 26,
        borderWidth: 2,
        borderColor: '#9C27B0',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#9C27B0',
        shadowOpacity: 0.6,
        shadowRadius: 10,
        elevation: 8,
    },
    avatarInner: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
    },
    userName: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        marginBottom: 2,
    },
    companyName: {
        color: '#A0A0A0',
        fontFamily: 'Inter_400Regular',
        fontSize: 13,
    },
    jcBillContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 28,
    },
    jcBillPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,200,83,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(0,200,83,0.25)',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 7,
    },
    jcCoinIcon: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#00C853',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    jcCoinText: {
        color: '#000',
        fontFamily: 'Inter_700Bold',
        fontSize: 9,
    },
    jcBalance: {
        color: '#00C853',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
    },
    planBadge: {
        color: '#E1BEE7',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        backgroundColor: 'rgba(123,31,162,0.15)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(123,31,162,0.3)',
    },
    sidebarSection: {
        marginBottom: 28,
    },
    sidebarSectionTitle: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 14,
        marginBottom: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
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
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    createTaskBtn: {
        borderRadius: 14,
        overflow: 'hidden',
        marginBottom: 10,
    },
    createTaskGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 20,
    },
    createTaskText: {
        color: '#FFF',
        fontFamily: 'Inter_700Bold',
        fontSize: 15,
    },
});
