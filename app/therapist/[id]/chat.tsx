import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ArrowLeft, Send, Mic, MicOff, X, AlertTriangle, Volume2, VolumeX } from 'lucide-react-native';
import { AmbientOrbs } from '../../../components/ui/AmbientOrbs';
import { getTherapist } from '../../../lib/therapists';
import { containsCrisisLanguage } from '../../../lib/crisis-keywords';
import CrisisCard from '../../../components/CrisisCard';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/use-auth';
import { useSpeech } from '../../../hooks/use-speech';
import { useColors } from '../../../hooks/use-colors';
import type { ColorScheme } from '../../../theme/colors';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  fromVoice?: boolean;
}

export default function TherapistChatScreen() {
  const { id, topic, voiceMode: voiceModeParam } = useLocalSearchParams<{ id: string; topic?: string; voiceMode?: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const therapist = getTherapist(id);
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [mode, setMode] = useState<'text' | 'voice'>(voiceModeParam === '1' ? 'voice' : 'text');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<Message>>(null);
  const speech = useSpeech();

  useEffect(() => {
    if (!session?.user?.id || !therapist) return;
    const systemPrompt = `You are ${therapist.name}, a supportive AI wellness companion. Approach: ${therapist.approach}. ${therapist.description}${topic ? ` The user's current focus is: ${topic}.` : ''} You are not a licensed therapist. Never diagnose or prescribe. If a user expresses suicidal ideation or self-harm intent, respond with compassion and direct them to call or text 988.`;

    (async () => {
      const { data } = await supabase
        .from('therapist_sessions')
        .insert({ user_id: session.user.id, therapist_id: id, system_prompt: systemPrompt })
        .select('id')
        .single();
      if (data) {
        setSessionId(data.id);
        if (!messages.length) {
          const greeting = topic
            ? `${therapist.name}: I see you'd like to talk about **${topic}**. I'm here for you — take your time.`
            : `Hi, I'm ${therapist.name}. ${topic ? `Let's talk about "${topic}".` : 'How are you feeling today?'}`;
          setMessages([{ id: 'intro', role: 'assistant', content: greeting }]);
          if (ttsEnabled && voiceModeParam === '1') speech.speak(greeting);
        }
      }
    })();
  }, [session?.user?.id, id]);

  useEffect(() => {
    return () => {
      speech.stopSpeaking?.();
      if (sessionId && session?.user?.id) {
        supabase.from('therapist_sessions')
          .update({ ended_at: new Date().toISOString() })
          .eq('id', sessionId).then(() => {});
      }
    };
  }, [sessionId]);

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

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: trimmed, fromVoice };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);
    await persistMessage('user', trimmed);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      history.push({ role: 'user', content: trimmed });

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/therapist-chat`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ therapistId: id, messages: history, sessionId }),
        },
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (data.crisis) { setCrisis(true); return; }

      const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: data.content ?? '' };
      setMessages(prev => [...prev, assistantMsg]);
      await persistMessage('assistant', assistantMsg.content);
      if (ttsEnabled && (mode === 'voice' || fromVoice)) speech.speak(assistantMsg.content);
    } catch {
      setError("I'm having trouble connecting right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages, id, sessionId, persistMessage, ttsEnabled, mode, speech]);

  const toggleMic = useCallback(() => {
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
      <AmbientOrbs />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <ArrowLeft size={16} color={c.foreground} />
        </TouchableOpacity>
        <View style={styles.headerAvatar}>
          <Text style={styles.headerEmoji}>{therapist.avatarName}</Text>
        </View>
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
              <View style={styles.msgAvatar}>
                <Text style={{ fontSize: 14 }}>{therapist.avatarName}</Text>
              </View>
            )}
            <View style={[styles.bubble, item.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant]}>
              <Text style={[styles.bubbleText, item.role === 'user' ? styles.bubbleTextUser : styles.bubbleTextAssistant]}>
                {item.content}
              </Text>
            </View>
          </View>
        )}
        ListFooterComponent={
          loading ? (
            <View style={styles.typingRow}>
              <View style={styles.msgAvatar}>
                <Text style={{ fontSize: 14 }}>{therapist.avatarName}</Text>
              </View>
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color={c.primary} />
              </View>
            </View>
          ) : null
        }
      />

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
            {isListening ? 'Listening…' : loading ? `${therapist.name} is thinking…` : `Tap to talk with ${therapist.name}`}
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

function makeStyles(c: ColorScheme) {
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
    headerAvatar: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: 'rgba(139,92,246,0.12)',
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.25)',
      alignItems: 'center', justifyContent: 'center',
    },
    headerEmoji: { fontSize: 18 },
    headerName: { fontSize: 14, fontWeight: '600', color: c.foreground },
    headerSub: { fontSize: 10, color: c.mutedForeground },

    listContent: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 8, gap: 10 },
    messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    messageRowUser: { justifyContent: 'flex-end' },
    messageRowAssistant: { justifyContent: 'flex-start' },
    msgAvatar: {
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: 'rgba(139,92,246,0.1)',
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
      alignItems: 'center', justifyContent: 'center',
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

    voiceArea: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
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
      paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8,
      borderTopWidth: 1, borderTopColor: c.border,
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
      textAlign: 'center', paddingBottom: 8, paddingTop: 2,
    },
  });
}
