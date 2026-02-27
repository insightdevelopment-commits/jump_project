import React, { useState } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
    useFonts,
    Syne_700Bold,
    Syne_800ExtraBold,
} from '@expo-google-fonts/syne';
import {
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
} from '@expo-google-fonts/inter';
import { Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';

import RoleSelection from './src/components/RoleSelection';
import SignInForm from './src/components/SignInForm';
import AIConsultation from './src/components/AIConsultation';
import DataHub from './src/components/DataHub';
import AIInterview from './src/components/AIInterview';
import CompatibilityScreen from './src/components/CompatibilityScreen';
import DecisionHub from './src/components/DecisionHub';
import PracticeDashboard from './src/components/PracticeDashboard';
import VisualDevelopmentPlan from './src/components/VisualDevelopmentPlan';
import EmployerDashboard from './src/components/EmployerDashboard';
import Search from './src/components/Search';
import Notifications from './src/components/Notifications';
import StudentProfile from './src/components/StudentProfile';
import TaskDetail from './src/components/TaskDetail';
import InternshipDetail from './src/components/InternshipDetail';
import LocalLeaderboard from './src/components/LocalLeaderboard';
import PracticeView from './src/components/PracticeView';

export default function App() {
    const [fontsLoaded] = useFonts({
        Syne_700Bold,
        Syne_800ExtraBold,
        Inter_400Regular,
        Inter_600SemiBold,
        Inter_700Bold,
        Montserrat_800ExtraBold,
    });

    // 'ROLE_SELECTION' -> 'FORM' -> 'AI_CONSULTATION' (for students)
    const [currentScreen, setCurrentScreen] = useState('ROLE_SELECTION');
    const [selectedRole, setSelectedRole] = useState(null);
    const [interviewResults, setInterviewResults] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null);
    const [selectedInternship, setSelectedInternship] = useState(null);
    const [practiceTab, setPracticeTab] = useState('For You');
    const [previousScreen, setPreviousScreen] = useState('AI_CONSULTATION');

    if (!fontsLoaded) {
        // Ideally this could be an AppLoading component or SplashScreen from expo-splash-screen
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading Jump...</Text>
            </View>
        );
    }

    const handleRoleSelection = (role) => {
        setSelectedRole(role);
        setCurrentScreen('FORM');
    };

    const handleBackToRoles = () => {
        setCurrentScreen('ROLE_SELECTION');
        setSelectedRole(null);
    };

    const handleAuthSuccess = (isLogin) => {
        if (isLogin) {
            if (selectedRole === 'Student') setCurrentScreen('DECISION_HUB');
            else setCurrentScreen('EMPLOYER_DASHBOARD');
        } else {
            if (selectedRole === 'Student') setCurrentScreen('AI_CONSULTATION');
            else setCurrentScreen('EMPLOYER_DASHBOARD');
        }
    };

    return (
        <SafeAreaProvider>
            <View style={styles.container}>
                {currentScreen === 'ROLE_SELECTION' && (
                    <RoleSelection onSelectRole={handleRoleSelection} />
                )}

                {currentScreen === 'FORM' && (
                    <SignInForm
                        role={selectedRole}
                        onBack={handleBackToRoles}
                        onSuccess={handleAuthSuccess}
                    />
                )}

                {currentScreen === 'AI_CONSULTATION' && (
                    <AIConsultation
                        onAnalyzePress={() => setCurrentScreen('DATA_HUB')}
                        onStartInterview={() => setCurrentScreen('AI_INTERVIEW')}
                    />
                )}

                {currentScreen === 'DATA_HUB' && (
                    <DataHub
                        onBack={() => setCurrentScreen('AI_CONSULTATION')}
                        onFinish={() => {
                            setPreviousScreen('AI_CONSULTATION');
                            setCurrentScreen('COMPATIBILITY');
                        }}
                    />
                )}

                {currentScreen === 'AI_INTERVIEW' && (
                    <AIInterview
                        onBack={() => setCurrentScreen('AI_CONSULTATION')}
                        onFinish={(results) => {
                            setInterviewResults(results);
                            setCurrentScreen('COMPATIBILITY');
                        }}
                    />
                )}

                {currentScreen === 'COMPATIBILITY' && (
                    <CompatibilityScreen
                        results={interviewResults}
                        onBack={() => setCurrentScreen(previousScreen)}
                        onContinue={() => {
                            setInterviewResults(null);
                            setCurrentScreen('DECISION_HUB');
                        }}
                    />
                )}

                {currentScreen === 'DECISION_HUB' && (
                    <DecisionHub
                        onSelectPractice={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                        onSelectRoadmap={() => setCurrentScreen('ROADMAP')}
                    />
                )}

                {currentScreen === 'PRACTICE_DASHBOARD' && (
                    <PracticeDashboard
                        initialTab={practiceTab}
                        onBack={() => setCurrentScreen('DECISION_HUB')}
                        onNavigateToSearch={() => setCurrentScreen('SEARCH')}
                        onNavigateToNotifications={() => setCurrentScreen('NOTIFICATIONS')}
                        onNavigateToProfile={() => setCurrentScreen('PROFILE')}
                        onNavigateToLogicQuest={() => setCurrentScreen('ROADMAP')}
                        onNavigateToLeaderboard={() => setCurrentScreen('LOCAL_LEADERBOARD')}
                        onLogout={() => setCurrentScreen('ROLE_SELECTION')}
                        onTaskSelect={(task) => { setSelectedTask(task); setCurrentScreen('TASK_DETAIL'); }}
                        onInternshipSelect={(internship) => { setSelectedInternship(internship); setCurrentScreen('INTERNSHIP_DETAIL'); }}
                    />
                )}

                {currentScreen === 'TASK_DETAIL' && (
                    <TaskDetail
                        task={selectedTask}
                        onBack={() => {
                            setPracticeTab('For You');
                            setCurrentScreen('PRACTICE_DASHBOARD');
                        }}
                        onStartTask={() => {
                            setCurrentScreen('SIMULATION');
                        }}
                    />
                )}

                {currentScreen === 'SIMULATION' && (
                    <PracticeView
                        nodeData={null}
                        taskData={selectedTask}
                        onBack={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                        onComplete={() => {
                            setPracticeTab('For You');
                            setCurrentScreen('PRACTICE_DASHBOARD');
                            // Refresh tasks if needed or show success
                        }}
                    />
                )}

                {currentScreen === 'LOCAL_LEADERBOARD' && (
                    <LocalLeaderboard
                        onBack={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                    />
                )}

                {currentScreen === 'INTERNSHIP_DETAIL' && (
                    <InternshipDetail
                        internship={selectedInternship}
                        onBack={() => {
                            setPracticeTab('Internships');
                            setCurrentScreen('PRACTICE_DASHBOARD');
                        }}
                        onApply={() => console.log('Applied to internship!')}
                    />
                )}

                {currentScreen === 'ROADMAP' && (
                    <VisualDevelopmentPlan
                        onBack={() => setCurrentScreen('DECISION_HUB')}
                        onNavigateToPractice={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                        onStartInterview={() => setCurrentScreen('AI_INTERVIEW')}
                    />
                )}

                {currentScreen === 'EMPLOYER_DASHBOARD' && (
                    <EmployerDashboard
                        onBack={() => setCurrentScreen('ROLE_SELECTION')}
                    />
                )}

                {currentScreen === 'SEARCH' && (
                    <Search
                        onNavigateToHome={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                        onNavigateToPractice={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                        onNavigateToNotifications={() => setCurrentScreen('NOTIFICATIONS')}
                        onNavigateToProfile={() => setCurrentScreen('PROFILE')}
                    />
                )}

                {currentScreen === 'NOTIFICATIONS' && (
                    <Notifications
                        onNavigateToHome={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                        onNavigateToSearch={() => setCurrentScreen('SEARCH')}
                        onNavigateToProfile={() => setCurrentScreen('PROFILE')}
                    />
                )}

                {currentScreen === 'PROFILE' && (
                    <StudentProfile
                        onNavigateToHome={() => setCurrentScreen('PRACTICE_DASHBOARD')}
                        onNavigateToSearch={() => setCurrentScreen('SEARCH')}
                        onNavigateToNotifications={() => setCurrentScreen('NOTIFICATIONS')}
                        onOpenDataHub={() => setCurrentScreen('DATA_HUB')}
                        onStartInterview={() => setCurrentScreen('AI_INTERVIEW')}
                        onViewAnalysis={() => {
                            setPreviousScreen('PROFILE');
                            setCurrentScreen('COMPATIBILITY');
                        }}
                    />
                )}
            </View>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#121212',
    },
    loadingText: {
        color: '#FFFFFF',
        fontSize: 18,
    }
});
