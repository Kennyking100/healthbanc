// Install required dependencies first:
// npm install @huggingface/inference react-native-vector-icons
// For iOS: cd ios && pod install

import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    SafeAreaView,
    KeyboardAvoidingView,
    Platform,
    Alert,
    ActivityIndicator,
    Clipboard,
    Share,
    StatusBar,
} from 'react-native';
import { InferenceClient } from '@huggingface/inference';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useThemeHook } from '@/hooks/useThemeHook';
import { Button } from '@/components/themed/Button';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SessionsModal from '@/app/components/SessionsModal';

// Message interface
interface Message {
    id: number;
    text: string;
    isBot: boolean;
    timestamp: Date;
    isRetry?: boolean;
    isTyping?: boolean;
}

// Configuration - Use environment variable for API key (set in .env, never commit)
const HUGGING_FACE_API_KEY = process.env.EXPO_PUBLIC_HUGGING_FACE_API_KEY || '';

// Initialize Hugging Face client
const hf = new InferenceClient(HUGGING_FACE_API_KEY);

// Available models with fallback options
const AVAILABLE_MODELS = [
    'meta-llama/Llama-3.1-8B-Instruct', // Primary - more available and faster
    'meta-llama/Llama-3.1-70B-Instruct', // Fallback - better quality but slower
    'microsoft/DialoGPT-large', // Alternative for conversation
    'meta-llama/Llama-2-7b-chat-hf' // Backup option
];

const CHAT_HISTORY_KEY = 'chat_sessions';
const SESSION_TIMEOUT = 2 * 60 * 60 * 1000; // 2 hours in milliseconds

interface SessionData {
    messages: any[];
    title: string;
    lastActivity: number;
}

const loadSessions = async () => {
    try {
        const data = await AsyncStorage.getItem(CHAT_HISTORY_KEY);
        const sessions = data ? JSON.parse(data) : {};

        // Convert timestamps and handle both old and new formats
        Object.keys(sessions).forEach(id => {
            if (sessions[id] && typeof sessions[id] === 'object' && 'messages' in sessions[id]) {
                // New format with title
                const sessionData = sessions[id] as SessionData;
                sessionData.messages = (sessionData.messages || []).map((msg: any) => ({
                    ...msg,
                    timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
                }));
            } else if (Array.isArray(sessions[id])) {
                // Old format (just messages array) - convert to new format
                const messages = sessions[id].map((msg: any) => ({
                    ...msg,
                    timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
                }));

                // Generate title from first user message
                const firstUserMessage = messages.find((msg: any) => !msg.isBot);
                const title = firstUserMessage
                    ? (firstUserMessage.text.length > 30
                        ? firstUserMessage.text.substring(0, 30) + '...'
                        : firstUserMessage.text)
                    : 'New Chat';

                sessions[id] = {
                    messages,
                    title,
                    lastActivity: Date.now(),
                };
            }
        });

        return sessions;
    } catch (e) {
        console.error('Error loading sessions:', e);
        return {};
    }
};

const saveSession = async (sessionId: string, messages: any[], title?: string) => {
    try {
        const sessions = await loadSessions();
        const existingSession = sessions[sessionId];

        // Generate title from first user message if not provided
        let sessionTitle = title;
        if (!sessionTitle && messages.length > 0) {
            const firstUserMessage = messages.find(msg => !msg.isBot);
            if (firstUserMessage) {
                // Create a title from the first user message (max 30 characters)
                sessionTitle = firstUserMessage.text.length > 30
                    ? firstUserMessage.text.substring(0, 30) + '...'
                    : firstUserMessage.text;
            }
        }

        if (existingSession && typeof existingSession === 'object' && 'title' in existingSession) {
            // Update existing session with new title if provided
            sessions[sessionId] = {
                messages,
                title: sessionTitle || existingSession.title,
                lastActivity: Date.now(),
            };
        } else {
            // Create new session or update old format
            sessions[sessionId] = {
                messages,
                title: sessionTitle || 'New Chat',
                lastActivity: Date.now(),
            };
        }

        await AsyncStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(sessions));
        console.log('Session saved:', sessionId, 'with title:', sessionTitle || 'New Chat');
    } catch (e) {
        console.error('Error saving session:', e);
    }
};

const MedicalChatBot = () => {
    const { theme, isDark } = useThemeHook();
    const [hfClient, setHfClient] = useState<InferenceClient | null>(null);
    const [showApiKeySetup, setShowApiKeySetup] = useState(false);
    const [apiReady, setApiReady] = useState(false);

    const [sessionId, setSessionId] = useState(() => Date.now().toString());
    const [sessions, setSessions] = useState<{ [key: string]: any[] }>({});

    const [messages, setMessages] = useState<Message[]>([
        {
            id: 1,
            text: "Hello! I'm Prevent AI, your preventive health assistant. I can help with health guidance, symptom analysis, wellness tips, and mental health support. How can I assist you today?",
            isBot: true,
            timestamp: new Date(),
        },
    ]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollViewRef = useRef<ScrollView>(null);

    const router = useRouter();

    const [showSessionsModal, setShowSessionsModal] = useState(false);

    const [lastUserMessage, setLastUserMessage] = useState<string | null>(null);
    const [showMessageActions, setShowMessageActions] = useState<number | null>(null);
    const [sessionTitle, setSessionTitle] = useState<string>('New Chat');

    // Medical knowledge base for context
    const medicalContext = `
You are Prevent AI, an advanced preventive healthcare AI assistant. Your role includes:

**PREVENTIVE HEALTHCARE FOCUS:**
- Health screening recommendations based on age/gender
- Lifestyle modification guidance for disease prevention
- Early symptom recognition and when to seek care
- Vaccination schedules and preventive care reminders
- Risk factor assessment and mitigation strategies

**CORE CAPABILITIES:**
- Mental health support: stress management, anxiety relief, mindfulness
- Symptom analysis: possible conditions, red flags requiring immediate care
- Preventive medicine: nutrition, exercise, sleep hygiene, healthy habits
- Health education: explaining conditions, treatments, prevention strategies
- Decision support: helping users make informed health choices

**SAFETY GUIDELINES:**
- Always emphasize that you provide guidance, not medical diagnoses
- Recommend professional consultation for concerning symptoms
- Never provide specific medication dosages or prescriptions
- Identify emergency situations and advise immediate medical attention
- Maintain empathetic, supportive, and informative tone

**EMERGENCY PROTOCOLS:**
- Chest pain, difficulty breathing, severe headache → Emergency room immediately
- Suicidal thoughts → Crisis helpline and emergency services
- Severe allergic reactions → Call emergency services
- High fever with stiff neck → Immediate medical attention

Remember: You are a preventive health companion, not a replacement for professional medical care.
`;

    // Initialize API client
    useEffect(() => {
        const initializeClient = async () => {
            try {
                setHfClient(hf);
                setApiReady(true);
            } catch (error) {
                console.error('Failed to initialize AI client:', error);
                setShowApiKeySetup(true);
            }
        };

        initializeClient();
    }, []);

    // Load sessions on mount
    useEffect(() => {
        const loadInitialSessions = async () => {
            const loadedSessions = await loadSessions();
            setSessions(loadedSessions);
        };
        loadInitialSessions();
    }, []);

    // Update sessions state when current session changes
    useEffect(() => {
        const updateSessionsState = async () => {
            const updatedSessions = await loadSessions();
            setSessions(updatedSessions);
        };
        updateSessionsState();
    }, [sessionId, messages]);

    // Auto-scroll when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Function to call AI model via Hugging Face with fallback
    const getAIResponse = async (userMessage: string) => {
        if (!hfClient) {
            throw new Error('AI service not initialized');
        }

        // Try each model in order until one works
        for (let i = 0; i < AVAILABLE_MODELS.length; i++) {
            const model = AVAILABLE_MODELS[i];
            try {
                console.log(`Attempting to use model: ${model}`);

                const response = await hf.chatCompletion({
                    model: model,
                    messages: [
                        { role: 'system', content: medicalContext },
                        ...messages.slice(-3).map(msg => ({
                            role: msg.isBot ? 'assistant' : 'user',
                            content: msg.text
                        })),
                        { role: 'user', content: userMessage }
                    ],
                    temperature: 0.7,
                    max_tokens: 500,
                    top_p: 0.9
                });
                console.log(response, "response");
                if (!response.choices?.[0]?.message?.content) {
                    throw new Error('Invalid response from AI service');
                }

                console.log(`Successfully used model: ${model}`);
                return response.choices[0].message.content.trim();
            } catch (error) {
                console.warn(`Model ${model} failed:`, error);
                if (i === AVAILABLE_MODELS.length - 1) {
                    // Last model failed, throw the error
                    console.error('All AI models failed:', error);
                    throw new Error(`All AI models failed. Last error: ${error}`);
                }
                // Continue to next model
                continue;
            }
        }
    };

    // Auto-scroll to bottom function
    const scrollToBottom = () => {
        setTimeout(() => {
            if (scrollViewRef.current) {
                scrollViewRef.current.scrollToEnd({ animated: true });
            }
        }, 150);
    };

    // Handle sending messages
    const sendMessage = async () => {
        console.log('sendMessage called with:', inputText);
        if (!inputText.trim()) return;

        const userMessage = {
            id: Date.now(),
            text: inputText.trim(),
            isBot: false,
            timestamp: new Date(),
        };

        // Add user message immediately
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInputText('');
        setIsLoading(true);

        // Auto-scroll to show user message
        scrollToBottom();

        // Update session title if this is the first user message
        let newSessionTitle = sessionTitle;
        if (sessionTitle === 'New Chat' && messages.length === 1) {
            newSessionTitle = userMessage.text.length > 30
                ? userMessage.text.substring(0, 30) + '...'
                : userMessage.text;
            setSessionTitle(newSessionTitle);
        }

        try {
            const botResponse = await getAIResponse(userMessage.text);

            const botMessage = {
                id: Date.now() + 1,
                text: botResponse || 'Sorry, I could not generate a response.',
                isBot: true,
                timestamp: new Date(),
            };

            const finalMessages = [...updatedMessages, botMessage];
            setMessages(finalMessages);

            // Auto-scroll to show bot response
            scrollToBottom();

            // Save session with updated messages and title
            await saveSession(sessionId, finalMessages, newSessionTitle);
        } catch (error) {
            console.error('Error getting AI response:', error);
            Alert.alert('Error', 'Failed to get AI response. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const startNewSession = async () => {
        const newSessionId = Date.now().toString();
        const initialMessages = [
            {
                id: 1,
                text: "Hello! I'm Prevent AI, your preventive health assistant. I can help with health guidance, symptom analysis, wellness tips, and mental health support. How can I assist you today?",
                isBot: true,
                timestamp: new Date(),
            },
        ];

        setSessionId(newSessionId);
        setMessages(initialMessages);
        setSessionTitle('New Chat');

        // Auto-scroll to show welcome message
        scrollToBottom();

        // Save the new session
        await saveSession(newSessionId, initialMessages, 'New Chat');
    };

    const resumeSession = (id: string) => {
        const session = sessions[id];
        if (session && typeof session === 'object' && 'messages' in session && 'title' in session) {
            const sessionData = session as unknown as SessionData;
            setSessionId(id);
            setMessages(sessionData.messages || []);
            setSessionTitle(sessionData.title || 'New Chat');
        } else {
            // Handle legacy format
            setSessionId(id);
            setMessages(session || []);
            setSessionTitle('New Chat');
        }

        // Auto-scroll to show the latest messages
        scrollToBottom();
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 20,
            backgroundColor: theme.colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border,
            paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : StatusBar.currentHeight,
        },
        headerTitle: {
            fontSize: 18,
            fontWeight: 'bold',
            color: theme.colors.text,
        },
        chatContainer: {
            flex: 1,
            paddingHorizontal: 16,
        },
        messageContainer: {
            marginVertical: 4,
            maxWidth: '80%',
        },
        userMessage: {
            alignSelf: 'flex-end',
            backgroundColor: theme.colors.primary,
            padding: 12,
            borderRadius: 16,
            borderBottomRightRadius: 4,
        },
        botMessage: {
            alignSelf: 'flex-start',
            backgroundColor: theme.colors.surface,
            padding: 12,
            borderRadius: 16,
            borderBottomLeftRadius: 4,
            borderWidth: 1,
            borderColor: theme.colors.border,
        },
        messageText: {
            color: theme.colors.text,
            fontSize: 16,
        },
        userMessageText: {
            color: theme.colors.white,
        },
        inputContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 12,
            backgroundColor: theme.colors.surface,
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
        },
        textInput: {
            flex: 1,
            borderWidth: 1,
            borderColor: theme.colors.border,
            borderRadius: 20,
            paddingHorizontal: 16,
            paddingVertical: 10,
            marginRight: 8,
            fontSize: 16,
            color: theme.colors.text,
            backgroundColor: theme.colors.background,
        },
        disclaimer: {
            padding: 16,
            backgroundColor: theme.colors.surface,
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
        },
        disclaimerText: {
            fontSize: 12,
            color: theme.colors.textSecondary,
            textAlign: 'center',
        },
    });

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={isDark ? 'light-content' : 'dark-content'}
                backgroundColor={theme.colors.surface}
                translucent={false}
            />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Feather name="arrow-left" size={24} color={theme.colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Prevent AI</Text>
                <TouchableOpacity onPress={() => setShowSessionsModal(true)}>
                    <Feather name="menu" size={24} color={theme.colors.text} />
                </TouchableOpacity>
            </View>

            <ScrollView
                ref={scrollViewRef}
                style={styles.chatContainer}
                contentContainerStyle={{ paddingVertical: 16 }}
            >
                {messages.map((message) => (
                    <View
                        key={message.id}
                        style={[
                            styles.messageContainer,
                            message.isBot ? styles.botMessage : styles.userMessage,
                        ]}
                    >
                        <Text
                            style={[
                                styles.messageText,
                                !message.isBot && styles.userMessageText,
                            ]}
                        >
                            {message.text}
                        </Text>
                    </View>
                ))}
                {isLoading && (
                    <View style={[styles.messageContainer, styles.botMessage]}>
                        <ActivityIndicator size="small" color={theme.colors.primary} />
                        <Text style={styles.messageText}>Prevent AI is thinking...</Text>
                    </View>
                )}
            </ScrollView>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.textInput}
                        value={inputText}
                        onChangeText={setInputText}
                        placeholder="Ask me anything about your health..."
                        placeholderTextColor={theme.colors.textSecondary}
                        multiline
                        maxLength={500}
                        editable={!isLoading}
                        onSubmitEditing={sendMessage}
                        returnKeyType="send"
                        blurOnSubmit={false}
                    />
                    <Button
                        variant="primary"
                        size="medium"
                        disabled={!inputText.trim() || isLoading}
                        onPress={sendMessage}
                        loading={isLoading}
                    >
                        Send
                    </Button>
                </View>
            </KeyboardAvoidingView>

            <View style={styles.disclaimer}>
                <Text style={styles.disclaimerText}>
                    ⚠️ This is for informational purposes only. Always consult healthcare professionals for medical advice.
                </Text>
            </View>

            <SessionsModal
                visible={showSessionsModal}
                onClose={() => setShowSessionsModal(false)}
                sessions={sessions}
                onSelect={(id) => {
                    resumeSession(id);
                    setShowSessionsModal(false);
                    setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 300);
                }}
            />
        </SafeAreaView>
    );
};

export default MedicalChatBot;