import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, Image, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ArrowLeft, Send, Mic, MicOff, X, AlertTriangle, Volume2, VolumeX } from 'lucide-react-native';
import { getTherapist } from '../../../lib/therapists';
import { containsCrisisLanguage } from '../../../lib/crisis-keywords';
import CrisisCard from '../../../components/CrisisCard';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/use-auth';
import { useAppState } from '../../../lib/app-state';
import {
  DAILY_MSG_LIMIT, getUsageToday, todayString,
} from '../../../lib/subscription';
import { useSpeech } from '../../../hooks/use-speech';
import { callGemini } from '../../../lib/gemini-client';
import { useColors } from '../../../hooks/use-colors';
import type { ColorScheme } from '../../../theme/colors';

const BASE_SYSTEM = `You are a supportive AI companion in a mental wellness app called Vesper.
You are NOT a licensed therapist. NEVER diagnose conditions, prescribe treatments, or claim to replace professional mental health care.
Be warm, empathetic, and evidence-informed. Keep responses concise (2-4 sentences unless the user clearly needs more).
If the user expresses hopelessness, self-harm ideation, or mentions suicide, immediately and compassionately direct them to call or text 988.`;

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  fromVoice?: boolean;
}

function TherapistAvatar({ source, size, style }: { source: number; size: number; style?: object }) {
  return (
    <Image
      source={source}
      style={[{ width: size, height: size, borderRadius: size / 2 }, style]}
    />
  );
}

// Renders **bold** markdown as bold text inline
function MarkdownText({ text, style }: { text: string; style?: object }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={style}>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <Text key={i} style={{ fontWeight: '700' }}>{part.slice(2, -2)}</Text>;
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </Text>
  );
}

export default function TherapistChatScreen() {
  const { id, topic, voiceMode: voiceModeParam } = useLocalSearchParams<{ id: string; topic?: string; voiceMode?: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const { plan, therapistMsgUsage, setTherapistMsgUsage } = useAppState();
  const isPremium = plan === 'premium';
  const therapist = getTherapist(id);
  const c = useColors();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(c, insets.bottom), [c, insets.bottom]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [mode, setMode] = useState<'text' | 'voice'>(voiceModeParam === '1' ? 'voice' : 'text');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const speech = useSpeech();

  const systemPrompt = therapist
    ? `${BASE_SYSTEM}\n\nYour name is ${therapist.name}. Your approach: ${therapist.approach}. ${therapist.systemPromptHint}${topic ? `\n\nThe user's current focus: ${topic}.` : ''}`
    : BASE_SYSTEM;

  // Show greeting immediately — no auth required
  useEffect(() => {
    if (!therapist) return;
    const greeting = topic
      ? `Hi! I see you'd like to talk about **${topic}**. I'm here for you — take your time.`
      : `Hi, I'm ${therapist.name}. How are you feeling right now?`;
    setMessages([{ id: 'intro', role: 'assistant', content: greeting }]);
    if (ttsEnabled && voiceModeParam === '1') speech.speak(greeting);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist session to Supabase in background (best-effort — failures are silent)
  useEffect(() => {
    if (!session?.user?.id || !therapist) return;
    (async () => {
      const { data } = await supabase
        .from('therapist_sessions')
        .insert({ user_id: session.user.id, therapist_id: id, system_prompt: systemPrompt })
        .select('id')
        .single();
      if (data) setSessionId(data.id);
    })();
  }, [session?.user?.id, id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      speech.stopSpeaking?.();
      if (sessionId && session?.user?.id) {
        supabase.from('therapist_sessions')
          .update({ ended_at: new Date().toISOString() })
          .eq('id', sessionId).then(() => {});
      }
    };
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const scrollToEnd = useCallback(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  useEffect(() => {
    if (messages.length > 0) scrollToEnd();
  }, [messages]);

  const persistMessage = useCallback(async (role: 'user' | 'assistant', content: string) => {
    if (!sessionId || !session?.user?.id) return;
    await supabase.from('therapist_messages').insert({ session_id: sessionId, user_id: session.user.id, role, content });
  }, [sessionId, session?.user?.id]);

  const sendMessage = useCallback(async (text: string, fromVoice = false) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    if (containsCrisisLanguage(trimmed)) {
      setInput('');
      setCrisis(true);
      return;
    }

    // Check daily free-tier message limit
    const today = todayString();
    const usedToday = getUsageToday(therapistMsgUsage);
    if (!isPremium && usedToday >= DAILY_MSG_LIMIT) {
      setShowUpgradePrompt(true);
      return;
    }

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: trimmed, fromVoice };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError(null);
    persistMessage('user', trimmed);

    try {
      const history = nextMessages.map(m => ({ role: m.role, content: m.content }));
      const reply = await callGemini(systemPrompt, history);

      const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: reply };
      setMessages(prev => [...prev, assistantMsg]);
      persistMessage('assistant', reply);
      setTherapistMsgUsage({ count: getUsageToday(therapistMsgUsage) + 1, date: todayString() });
      if (ttsEnabled && (mode === 'voice' || fromVoice)) speech.speak(reply);
    } catch (err: any) {
      const raw = err?.message ?? 'Unknown error';
      let msg: string;
      if (raw.includes('EXPO_PUBLIC_GEMINI_API_KEY')) {
        msg = 'Add your Gemini API key to .env (EXPO_PUBLIC_GEMINI_API_KEY). Get one free at aistudio.google.com';
      } else if (__DEV__) {
        msg = raw; // show actual error so we can debug
      } else {
        msg = "I'm having trouble connecting right now. Please try again.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [loading, messages, systemPrompt, persistMessage, ttsEnabled, mode, speech]);

  const toggleMic = useCallback(() => {
    if (!speech.sttAvailable) {
      setError('Voice input requires a dev build — text chat works now.');
      return;
    }
    if (speech.state === 'listening') {
      speech.stopListening();
    } else {
      speech.startListening((text: string) => {
        if (text) sendMessage(text, true);
      });
    }
  }, [speech, sendMessage]);

  const endSession = async () => {
    speech.stopSpeaking?.();
    if (sessionId && session?.user?.id) {
      await supabase.from('therapist_sessions').update({ ended_at: new Date().toISOString() }).eq('id', sessionId);
    }
    router.back();
  };

  if (!therapist) return null;
  if (crisis) return <CrisisCard onGoHome={() => router.replace('/(tabs)' as any)} />;

  const isListening = speech.state === 'listening';

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <ArrowLeft size={16} color={c.foreground} />
        </TouchableOpacity>
        <TherapistAvatar source={therapist.avatarSource} size={36} style={styles.headerAvatarImg} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerName}>{therapist.name}</Text>
          <Text style={styles.headerSub}>{therapist.approach}</Text>
        </View>
        <TouchableOpacity
          onPress={() => { speech.stopSpeaking?.(); setTtsEnabled(!ttsEnabled); }}
          style={styles.headerBtn}
        >
          {ttsEnabled
            ? <Volume2 size={16} color={c.mutedForeground} />
            : <VolumeX size={16} color={c.mutedForeground} />}
        </TouchableOpacity>
        <TouchableOpacity onPress={endSession} style={styles.headerBtn}>
          <X size={16} color={c.mutedForeground} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={[styles.messageRow, item.role === 'user' ? styles.messageRowUser : styles.messageRowAssistant]}>
            {item.role === 'assistant' && (
              <TherapistAvatar source={therapist.avatarSource} size={28} style={styles.msgAvatarImg} />
            )}
            <View style={[styles.bubble, item.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant]}>
              <MarkdownText
                text={item.content}
                style={[styles.bubbleText, item.role === 'user' ? styles.bubbleTextUser : styles.bubbleTextAssistant]}
              />
            </View>
          </View>
        )}
        ListFooterComponent={
          loading ? (
            <View style={styles.typingRow}>
              <TherapistAvatar source={therapist.avatarSource} size={28} style={styles.msgAvatarImg} />
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color={c.primary} />
              </View>
            </View>
          ) : null
        }
      />

      {/* Daily limit upgrade prompt */}
      {showUpgradePrompt && (
        <Animated.View entering={FadeIn} style={[styles.errorRow, {
          backgroundColor: `${c.primary}12`,
          borderColor: `${c.primary}30`,
        }]}>
          <Text style={[styles.errorText, { color: c.primary, flex: 1 }]}>
            {`You've reached today's ${DAILY_MSG_LIMIT} free messages. Upgrade for unlimited AI support.`}
          </Text>
          <TouchableOpacity
            onPress={() => { setShowUpgradePrompt(false); router.push('/upgrade' as any); }}
            style={{
              paddingHorizontal: 10, paddingVertical: 5,
              backgroundColor: c.primary, borderRadius: 8, marginLeft: 8,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Upgrade</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Error */}
      {error && (
        <Animated.View entering={FadeIn} style={styles.errorRow}>
          <AlertTriangle size={14} color={c.destructive} />
          <Text style={styles.errorText}>{error}</Text>
        </Animated.View>
      )}

      {/* Input area */}
      {mode === 'voice' ? (
        <View style={styles.voiceArea}>
          <Text style={styles.voiceStateText}>
            {!speech.sttAvailable
              ? 'Voice input needs a dev build — tap ⌨️ to type'
              : isListening ? 'Listening…'
              : loading ? `${therapist.name} is thinking…`
              : `Tap to talk with ${therapist.name}`}
          </Text>
          <View style={styles.voiceControls}>
            <TouchableOpacity onPress={() => { speech.stopSpeaking?.(); setMode('text'); }} style={styles.voiceControlBtn}>
              <Text style={styles.voiceControlLabel}>⌨️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={toggleMic}
              disabled={loading}
              style={[styles.micBtn, isListening ? styles.micBtnListening : null]}
            >
              {isListening
                ? <MicOff size={28} color="#fff" />
                : <Mic size={28} color="#fff" />}
              {isListening && (
                <>
                  <View style={[StyleSheet.absoluteFill, styles.micRipple1]} />
                  <View style={[StyleSheet.absoluteFill, styles.micRipple2]} />
                </>
              )}
            </TouchableOpacity>
            <View style={styles.voiceControlBtn} />
          </View>
        </View>
      ) : (
        <View style={styles.inputBar}>
          <TouchableOpacity onPress={() => setMode('voice')} style={styles.inputMicBtn}>
            <Mic size={18} color={c.mutedForeground} />
          </TouchableOpacity>
          <TextInput
            style={styles.textInput}
            placeholder={`Message ${therapist.name}…`}
            placeholderTextColor={c.mutedForeground}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1000}
            onSubmitEditing={() => sendMessage(input)}
            blurOnSubmit={false}
          />
          <TouchableOpacity
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          >
            <Send size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.disclaimer}>Not a substitute for professional mental health care.</Text>
    </KeyboardAvoidingView>
  );
}

function makeStyles(c: ColorScheme, bottomInset: number) {
  // Ensure minimum bottom padding so input clears the Android gesture bar
  const safeBottom = Math.max(bottomInset, 8);

  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },

    header: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingTop: 52, paddingBottom: 12, paddingHorizontal: 14,
      borderBottomWidth: 1, borderBottomColor: c.border,
    },
    headerBtn: {
      width: 36, height: 36, borderRadius: 10,
      backgroundColor: c.muted,
      alignItems: 'center', justifyContent: 'center',
    },
    headerAvatarImg: {
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.35)',
    },
    headerName: { fontSize: 14, fontWeight: '600', color: c.foreground },
    headerSub: { fontSize: 10, color: c.mutedForeground },

    listContent: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 8, gap: 10 },
    messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    messageRowUser: { justifyContent: 'flex-end' },
    messageRowAssistant: { justifyContent: 'flex-start' },
    msgAvatarImg: {
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
    },
    bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
    bubbleUser: { backgroundColor: c.primary, borderBottomRightRadius: 6 },
    bubbleAssistant: {
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderBottomLeftRadius: 6,
    },
    bubbleText: { fontSize: 14, lineHeight: 22 },
    bubbleTextUser: { color: '#fff' },
    bubbleTextAssistant: { color: c.foreground },

    typingRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingBottom: 4 },
    typingBubble: {
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 18, borderBottomLeftRadius: 6,
      paddingHorizontal: 16, paddingVertical: 12,
    },

    errorRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      marginHorizontal: 14, marginBottom: 8,
      backgroundColor: 'rgba(220,38,38,0.08)',
      borderRadius: 12, padding: 10,
      borderWidth: 1, borderColor: 'rgba(220,38,38,0.2)',
    },
    errorText: { fontSize: 12, color: c.destructive, flex: 1 },

    voiceArea: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: safeBottom + 8 },
    voiceStateText: {
      textAlign: 'center', fontSize: 14, color: c.mutedForeground,
      fontWeight: '500', marginBottom: 20,
    },
    voiceControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
    voiceControlBtn: { width: 48, height: 48 },
    voiceControlLabel: { fontSize: 24, textAlign: 'center', lineHeight: 48 },
    micBtn: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
      overflow: 'hidden',
    },
    micBtnListening: { backgroundColor: c.accent },
    micRipple1: {
      borderRadius: 40, borderWidth: 2, borderColor: 'rgba(139,92,246,0.3)',
      transform: [{ scale: 1.3 }],
    },
    micRipple2: {
      borderRadius: 40, borderWidth: 2, borderColor: 'rgba(139,92,246,0.15)',
      transform: [{ scale: 1.6 }],
    },

    inputBar: {
      flexDirection: 'row', alignItems: 'flex-end',
      paddingHorizontal: 12, paddingTop: 10, paddingBottom: safeBottom + 8,
      borderTopWidth: 1, borderTopColor: c.border,
      backgroundColor: c.background,
      gap: 8,
    },
    inputMicBtn: {
      width: 40, height: 40, borderRadius: 12,
      backgroundColor: c.muted,
      alignItems: 'center', justifyContent: 'center',
    },
    textInput: {
      flex: 1, backgroundColor: c.muted,
      borderRadius: 18, paddingHorizontal: 14, paddingTop: 10,
      paddingBottom: 10, fontSize: 14, color: c.foreground, maxHeight: 120,
      borderWidth: 1, borderColor: c.border,
    },
    sendBtn: {
      width: 40, height: 40, borderRadius: 12,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
    },
    sendBtnDisabled: { opacity: 0.4 },

    disclaimer: {
      fontSize: 10, color: c.mutedForeground,
      textAlign: 'center', paddingBottom: safeBottom > 8 ? 4 : 8, paddingTop: 2,
      backgroundColor: c.background,
    },
  });
}
