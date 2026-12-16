import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export type AuthMode = 'sign-in' | 'sign-up';

type AuthScreenProps = {
  configured: boolean;
  busy: boolean;
  error: string;
  message: string;
  onSubmit: (email: string, password: string, mode: AuthMode) => void;
  onClearFeedback: () => void;
};

export default function AuthScreen({ configured, busy, error, message, onSubmit, onClearFeedback }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const changeMode = () => {
    setMode((current) => current === 'sign-in' ? 'sign-up' : 'sign-in');
    onClearFeedback();
  };

  return <View style={styles.card}>
    <Text style={styles.kicker}>QASJE PERSONALE · FITFAST</Text>
    <Text style={styles.title}>{mode === 'sign-in' ? 'Hyr në llogarinë tënde.' : 'Krijo llogarinë tënde.'}</Text>
    <Text style={styles.description}>Check-in-et e progresit ruhen vetëm për llogarinë tënde.</Text>
    {!configured ? <Text style={styles.error}>Supabase nuk është konfiguruar. Kontrollo URL-në dhe publishable key në .env.</Text> : null}
    <Text style={styles.label}>EMAIL</Text>
    <TextInput
      style={styles.input}
      value={email}
      onChangeText={setEmail}
      placeholder="emri@example.com"
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      accessibilityLabel="Email"
    />
    <Text style={styles.label}>FJALËKALIMI</Text>
    <TextInput
      style={styles.input}
      value={password}
      onChangeText={setPassword}
      placeholder="Të paktën 6 karaktere"
      secureTextEntry
      autoCapitalize="none"
      autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
      accessibilityLabel="Fjalëkalimi"
      onSubmitEditing={() => onSubmit(email, password, mode)}
      returnKeyType="done"
    />
    {error ? <Text style={styles.error}>{error}</Text> : null}
    {message ? <Text style={styles.message}>{message}</Text> : null}
    <Pressable
      accessibilityRole="button"
      style={[styles.submit, (busy || !configured) && styles.disabled]}
      disabled={busy || !configured}
      onPress={() => onSubmit(email, password, mode)}
    >
      {busy ? <ActivityIndicator color="#a6f36b" /> : <Text style={styles.submitText}>{mode === 'sign-in' ? 'Hyr' : 'Krijo llogarinë'}</Text>}
    </Pressable>
    <Pressable accessibilityRole="button" onPress={changeMode} style={styles.switchMode}>
      <Text style={styles.switchText}>{mode === 'sign-in' ? 'Nuk ke llogari? Krijo një.' : 'Ke llogari? Hyr.'}</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#e9ebe5', gap: 10, marginTop: 8 },
  kicker: { color: '#779f51', fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: '#1d201a', fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.6 },
  description: { color: '#73796f', fontSize: 13, lineHeight: 19, marginBottom: 5 },
  label: { color: '#7f857a', fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 4 },
  input: { backgroundColor: '#f7f8f4', borderWidth: 1, borderColor: '#e5e8df', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, fontSize: 14, color: '#1d201a' },
  error: { color: '#b43838', fontSize: 12, lineHeight: 17 },
  message: { color: '#355629', backgroundColor: '#e7f4dc', borderRadius: 10, padding: 11, fontSize: 12, lineHeight: 17 },
  submit: { backgroundColor: '#20231d', borderRadius: 11, paddingHorizontal: 14, paddingVertical: 14, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  disabled: { opacity: 0.55 },
  submitText: { color: '#a6f36b', fontSize: 13, fontWeight: '800' },
  switchMode: { paddingVertical: 8, alignItems: 'center' },
  switchText: { color: '#52763b', fontSize: 12, fontWeight: '700' },
});
