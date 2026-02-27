import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Dimensions, Alert,  } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../services/supabaseClient';

const { width, height } = Dimensions.get('window');

export default function SignInForm({ role, onBack, onSuccess }) {
    const [isLogin, setIsLogin] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Form fields
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState(''); // New password field
    const [kyc, setKyc] = useState('');
    const [agreed, setAgreed] = useState(false);

    const primaryColor = role === 'Student' ? '#2196F3' : '#4CAF50';

    const isEmailValid = email.length > 0 && email.includes('@');

    const isFormValid = isLogin
        ? (email.length > 0 && password.length >= 6)
        : (email.length > 0 && password.length >= 6 && agreed);

    const handleSubmit = async () => {
        if (!isFormValid || isLoading) return;
        setIsLoading(true);

        try {
            if (isLogin) {
                // --- Log In ---
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                });
                if (error) throw error;
                console.log(`Successfully logged in as ${role}!`);
                if (onSuccess) onSuccess(true);
            } else {
                // --- Sign Up ---
                const trimmedUsername = username.trim();
                const { data, error } = await supabase.auth.signUp({
                    email: email.trim(),
                    password,
                    options: {
                        data: {
                            username: trimmedUsername.length > 0 ? trimmedUsername : null,
                            phone: phone.trim() || null,
                            role: role.toLowerCase(),
                        },
                    },
                });
                if (error) throw error;

                // Supabase returns a user with identities=[] if email already exists
                if (data?.user?.identities?.length === 0) {
                    Alert.alert(
                        "Account Exists",
                        "An account with this email already exists. Try logging in instead."
                    );
                    return;
                }

                console.log(`Successfully registered as ${role}!`);

                // Auto-login after successful signup
                const { error: loginError } = await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                });

                if (loginError) {
                    // If auto-login fails (e.g. email confirmation still required),
                    // show a helpful message but don't block
                    if (loginError.message.includes('Email not confirmed')) {
                        Alert.alert(
                            "Almost there!",
                            "Your account was created. Please check your email for a confirmation link, then come back and log in."
                        );
                    } else {
                        // Account created but auto-login failed for another reason
                        Alert.alert("Account Created", "Please switch to 'Log In' and sign in with your credentials.");
                    }
                    return;
                }

                // Auto-login succeeded — navigate forward
                if (onSuccess) onSuccess(false);
            }
        } catch (error) {
            console.error('Auth error:', error);
            let message = error.message || 'An unexpected error occurred.';
            if (message.includes('Database error')) {
                message = 'Server configuration issue. Please try again in a moment.';
            } else if (message.includes('rate limit')) {
                message = 'Too many attempts. Please wait a few minutes and try again.';
            } else if (message.includes('Email not confirmed')) {
                message = 'Please check your email inbox for a confirmation link.';
            }
            Alert.alert("Authentication Error", message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>

                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={onBack}
                    >
                        <Text style={styles.backButtonText}>← Back</Text>
                    </TouchableOpacity>

                    {/* Logo Section */}
                    <View style={styles.logoContainer}>
                        <Text style={[styles.logoText, { color: primaryColor, textShadowColor: primaryColor }]}>
                            Jump
                        </Text>
                        <Text style={styles.subHeaderText}>
                            {role} Portal
                        </Text>
                    </View>

                    {/* Form Section */}
                    <View style={styles.formContainer}>

                        {!isLogin && (
                            <TextInput
                                style={[styles.input, username.length > 0 && styles.inputSuccess]}
                                placeholder="Username"
                                placeholderTextColor="#666666"
                                value={username}
                                onChangeText={setUsername}
                            />
                        )}

                        <TextInput
                            style={[
                                styles.input,
                                email.length > 0 && isEmailValid && styles.inputSuccess,
                                email.length > 0 && !isEmailValid && styles.inputError
                            ]}
                            placeholder="Email Address"
                            placeholderTextColor="#666666"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            value={email}
                            onChangeText={setEmail}
                        />

                        <TextInput
                            style={[styles.input, password.length >= 6 && styles.inputSuccess]}
                            placeholder="Password (min 6 chars)"
                            placeholderTextColor="#666666"
                            secureTextEntry
                            value={password}
                            onChangeText={setPassword}
                        />

                        {!isLogin && (
                            <>
                                <TextInput
                                    style={[styles.input, phone.length > 0 && styles.inputSuccess]}
                                    placeholder="Phone Number"
                                    placeholderTextColor="#666666"
                                    keyboardType="phone-pad"
                                    value={phone}
                                    onChangeText={setPhone}
                                />
                                <TextInput
                                    style={[styles.input, kyc.length > 0 && styles.inputSuccess]}
                                    placeholder={role === 'Student' ? "KYC Integration (e.g. Student ID)" : "KYC Integration (e.g. Corporate ID)"}
                                    placeholderTextColor="#666666"
                                    value={kyc}
                                    onChangeText={setKyc}
                                />

                                <TouchableOpacity
                                    style={styles.checkboxContainer}
                                    onPress={() => setAgreed(!agreed)}
                                    activeOpacity={0.8}
                                >
                                    <View style={[
                                        styles.checkbox,
                                        agreed && { backgroundColor: primaryColor, borderColor: primaryColor }
                                    ]}>
                                        {agreed && <Text style={styles.checkmark}>✓</Text>}
                                    </View>
                                    <Text style={styles.checkboxText}>I accept the terms and conditions</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        <TouchableOpacity
                            style={[
                                styles.startButton,
                                (!isFormValid || isLoading) && styles.startButtonDisabled,
                                (isFormValid && !isLoading) && { backgroundColor: primaryColor }
                            ]}
                            onPress={handleSubmit}
                            disabled={!isFormValid || isLoading}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.startButtonText}>
                                {isLoading ? "Processing..." : (isLogin ? 'Log In' : 'Start')}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.toggleButton}
                            onPress={() => {
                                setIsLogin(!isLogin);
                                setUsername('');
                                setPassword('');
                                setPhone('');
                                setKyc('');
                                setAgreed(false);
                            }}
                        >
                            <Text style={styles.toggleText}>
                                {isLogin ? "Need an account? Register" : "Returning user? Log In"}
                            </Text>
                        </TouchableOpacity>

                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
    },
    backButton: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 10 : 40,
        left: 20,
        zIndex: 10,
        padding: 10,
    },
    backButtonText: {
        fontFamily: 'Inter_700Bold',
        color: '#FFFFFF',
        fontSize: 16,
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 40,
        marginTop: Platform.OS === 'ios' ? 60 : 80,
    },
    logoText: {
        fontFamily: 'Syne_700Bold',
        fontSize: 56,
        letterSpacing: 2,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 6,
    },
    subHeaderText: {
        fontFamily: 'Inter_400Regular',
        fontSize: 18,
        color: '#A0A0A0',
        marginTop: 8,
    },
    formContainer: {
        width: '100%',
    },
    input: {
        fontFamily: 'Inter_400Regular',
        backgroundColor: '#1E1E1E',
        color: '#ffffff',
        height: 56,
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 16,
        borderWidth: 1.5,
        borderColor: '#333',
        fontSize: 15,
    },
    inputSuccess: {
        borderColor: '#555', // Just a slightly brigher border on fill
    },
    inputError: {
        borderColor: '#F44336',
    },
    errorText: {
        fontFamily: 'Inter_400Regular',
        color: '#F44336',
        fontSize: 12,
        marginTop: -10,
        marginBottom: 16,
        marginLeft: 4,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
        marginTop: 8,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderWidth: 2,
        borderColor: '#666',
        borderRadius: 6,
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1E1E1E',
    },
    checkmark: {
        color: '#121212',
        fontSize: 16,
        fontWeight: 'bold',
    },
    checkboxText: {
        fontFamily: 'Inter_400Regular',
        color: '#FFFFFF',
        fontSize: 14,
    },
    startButton: {
        height: 56,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    startButtonDisabled: {
        backgroundColor: '#333333',
        shadowOpacity: 0,
        elevation: 0,
    },
    startButtonText: {
        fontFamily: 'Inter_700Bold',
        color: '#FFFFFF',
        fontSize: 18,
        letterSpacing: 0.5,
    },
    toggleButton: {
        alignItems: 'center',
        padding: 10,
    },
    toggleText: {
        fontFamily: 'Inter_400Regular',
        color: '#FFFFFF',
        fontSize: 15,
        opacity: 0.8,
    }
});
