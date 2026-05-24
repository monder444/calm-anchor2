import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { dark } from '../../../theme/colors';
import { getTherapist } from '../../../lib/therapists';
import { containsCrisisLanguage } from '../../../lib/crisis-keywords';
import CrisisCard from '../../../components/CrisisCard';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/use-auth';
import { useSpeech } from '../../../hooks/use-speech';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function TherapistChat() {
  const { id, topic } = useLocalSearchParams<{ id: string; topic?: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const therapist = getTherapist(id);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const speech = useSpeech();

  // Create session on mount
  useEffect(() => {
    if (!session?.user.id || !therapist) return;

    const systemPrompt = `You are ${therapist.name}, a supportive AI wellness companion. Approach: ${therapist.approach}. ${therapist.description} ${topic ? `The user's current focus area is: ${topic}.` : ''} You are not a licensed therapist. Never diagnose, prescribe, or replace professional care. If a user expresses suicidal ideation or self-harm intent, respond with compassion and direct them to call or text 988.`;

    (async () => {
      const { data } = await supabase
        .from('therapist_sessions')
        .insert({
          user_id: session.user.id,
          therapist_id: id,
          system_prompt: systemPrompt,
        })
        .select('id')
        .single();

      if (data) setSessionId(data.id);
    })();
  }, [session?.user.id, id, therapist, topic]);

  const endSession = useCallback(async (sid: string) => {
    await supabase
      .from('therapist_sessions')
      .update({ ended_at: new Date().toISOString() })
      .eq('id', sid);
  }, []);

  // End session on unmount
  useEffect(() => {
    return () => {
      if (sessionId) endSession(sessionId);
    };
  }, [sessionId, endSession]);

  const persistMessage = useCallback(
    async (role: 'user' | 'assistant', content: string) => {
      if (!sessionId || !session?.user.id) return;
      await supabase.from('therapist_messages').insert({
        session_id: sessionId,
        user_id: session.user.id,
        role,
        content,
      });
    },
    [sessionId, session?.user.id],
  );

  const triggerCrisis = useCallback(async () => {
    setCrisis(true);
    if (sessionId) {
      await supabase
        .from('therapist_sessions')
        .update({ ended_at: new Date().toISOString(), crisis_triggered: true })
        .eq('id', sessionId);
    }
  }, [sessionId]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    // Client-side crisis check — before any API call
    if (containsCrisisLanguage(text)) {
      setInput('');
      await triggerCrisis();
      return;
    }

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    await persistMessage('user', text);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      history.push({ role: 'user', content: text });

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/therapist-chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            therapistId: id,
            messages: history,
            sessionId,
          }),
        },
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      // Server-side crisis sentinel
      if (data.crisis) {
        await triggerCrisis();
        return;
      }

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.content ?? '',
      };
      setMessages((prev) => [...prev, assistantMsg]);
      await persistMessage('assistant', assistantMsg.content);
      if (voiceMode) speech.speak(assistantMsg.content);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          content: "I'm having trouble connecting right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages, id, sessionId, persistMessage, triggerCrisis, voiceMode, speech]);

  const toggleMic = useCallback(() => {
    if (speech.state === 'listening') {
      speech.stopListening();
    } else {
      speech.startListening((text) => setInput(text));
    }
  }, [speech]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages]);

  if (!therapist) return null;

  if (crisis) {
    return <CrisisCard onGoHome={() => router.replace('/(tabs)' as any)} />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerEmoji}>{therapist.avatarName}</Text>
          <Text style={styles.headerName}>{therapist.name}</Text>
        </View>
        <View style={{ width: 60 }} />
      </View>

      {/* Message list */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View
            style={[
              styles.bubble,
              item.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant,
            ]}
          >
            <Text
              style={[
                styles.bubbleText,
                item.role === 'user' ? styles.bubbleTextUser : styles.bubbleTextAssistant,
              ]}
            >
              {item.content}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>{therapist.avatarName}</Text>
            <Text style={styles.emptyText}>
              {`Hi, I'm ${therapist.name}. ${topic ? `I see you'd like to talk about "${topic}". ` : ''}How are you feeling today?`}
            </Text>
          </View>
        }
        ListFooterComponent={
          loading ? (
            <View style={styles.typingRow}>
              <ActivityIndicator size="small" color={dark.primary} />
              <Text style={styles.typingText}>{therapist.name} is typing…</Text>
            </View>
          ) : null
        }
      />

      {/* Voice / text toggle */}
      <View style={styles.modeRow}>
        <TouchableOpacity
          style={[styles.modeBtn, !voiceMode && styles.modeBtnActive]}
          onPress={() => { setVoiceMode(false); speech.stopSpeaking(); speech.stopListening(); }}
        >
          <Text style={[styles.modeBtnText, !voiceMode && styles.modeBtnTextActive]}>Text</Text>
        </TouchableOpacity>
        {speech.sttAvailable && (
          <TouchableOpacity
            style={[styles.modeBtn, voiceMode && styles.modeBtnActive]}
            onPress={() => setVoiceMode(true)}
          >
            <Text style={[styles.modeBtnText, voiceMode && styles.modeBtnTextActive]}>Voice</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Input bar */}
      <View style={styles.inputBar}>
        {voiceMode ? (
          <TouchableOpacity
            style={[styles.micBtn, speech.state === 'listening' && styles.micBtnActive]}
            onPress={toggleMic}
          >
            <Text style={styles.micBtnText}>
              {speech.state === 'listening' ? '🔴' : '🎙️'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TextInput
            style={styles.textInput}
            placeholder="Share what's on your mind…"
            placeholderTextColor={dark.mutedForeground}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1000}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
            blurOnSubmit={false}
          />
        )}
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!input.trim() || loading}
        >
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>
      {voiceMode && speech.partial ? (
        <Text style={styles.partialText}>{speech.partial}</Text>
      ) : null}

      <Text style={styles.disclaimer}>
        Not a substitute for professional mental health care.
      </Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: dark.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: dark.border,
  },
  backBtn: { width: 60 },
  backText: { color: dark.primary, fontSize: 16 },
  headerCenter: { flex: 1, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  headerEmoji: { fontSize: 24 },
  headerName: { fontSize: 16, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  listContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  bubble: {
    maxWidth: '80%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: dark.primary,
  },
  bubbleAssistant: {
    alignSelf: 'flex-start',
    backgroundColor: dark.card,
    borderWidth: 1,
    borderColor: dark.border,
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextUser: { color: '#fff' },
  bubbleTextAssistant: { color: dark.foreground },
  emptyWrap: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 32,
    gap: 16,
  },
  emptyEmoji: { fontSize: 56 },
  emptyText: { fontSize: 15, color: dark.mutedForeground, textAlign: 'center', lineHeight: 24 },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, paddingTop: 4, paddingBottom: 8 },
  typingText: { fontSize: 12, color: dark.mutedForeground, fontStyle: 'italic' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: dark.border,
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: dark.muted,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 14,
    color: dark.foreground,
    maxHeight: 120,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: '#fff', fontSize: 20, fontWeight: '700', lineHeight: 22 },
  modeRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 6 },
  modeBtn: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 12, backgroundColor: dark.muted },
  modeBtnActive: { backgroundColor: dark.primary },
  modeBtnText: { fontSize: 12, color: dark.mutedForeground, fontWeight: '600' },
  modeBtnTextActive: { color: '#fff' },
  micBtn: { flex: 1, height: 48, borderRadius: 24, backgroundColor: dark.muted, alignItems: 'center', justifyContent: 'center' },
  micBtnActive: { backgroundColor: dark.primary + '33' },
  micBtnText: { fontSize: 28 },
  partialText: { fontSize: 12, color: dark.mutedForeground, fontStyle: 'italic', paddingHorizontal: 16, paddingBottom: 4 },
  disclaimer: {
    fontSize: 10,
    color: dark.mutedForeground,
    textAlign: 'center',
    paddingBottom: 8,
    paddingTop: 2,
  },
});
