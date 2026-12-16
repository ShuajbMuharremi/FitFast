import 'react-native-url-polyfill/auto';
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { createClient, type Session } from '@supabase/supabase-js';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AuthScreen, { type AuthMode } from './components/AuthScreen';

type Screen = 'home' | 'workout' | 'progress' | 'recovery';
type NavIconName = ComponentProps<typeof Ionicons>['name'];

type Program = {
  id: number;
  title: string;
  focus: string;
  duration_minutes: number;
  level: string;
  description: string;
  sort_order: number;
};

type WorkoutCheckin = {
  id: number;
  activity_name: string;
  focus: string;
  minutes: number;
  created_at: string;
};
type Goal = {
  id: string;
  title: string;
  blurb: string;
  matches: string[];
};

const GOALS: Goal[] = [
  { id: 'jump', title: 'Kërcim vertikal', blurb: 'Plyometrikë, ulje dhe fuqi shpërthyese.', matches: ['Vertical jump', 'Explosiveness'] },
  { id: 'speed', title: 'Shpejtësi', blurb: 'Nisje e shpejtë dhe ndryshim drejtimi.', matches: ['Speed'] },
  { id: 'recovery', title: 'Rikuperim', blurb: 'Mobilitet dhe kujdes për nyjet.', matches: ['Recovery'] },
];

const FOCUS_LABEL: Record<string, string> = {
  'Vertical jump': 'Kërcim vertikal',
  Speed: 'Shpejtësi',
  Recovery: 'Rikuperim',
  Explosiveness: 'Shpërthyeshmëri',
};

const LEVEL_LABEL: Record<string, string> = {
  Beginner: 'Fillestar',
  Intermediate: 'Mesatar',
  Advanced: 'I avancuar',
};

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }) : null;

const focusLabel = (focus: string) => FOCUS_LABEL[focus] ?? focus;
const levelLabel = (level: string) => LEVEL_LABEL[level] ?? level;

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

function AppContent() {
  const [screen, setScreen] = useState<Screen>('home');
  const [goalId, setGoalId] = useState(GOALS[0].id);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activityName, setActivityName] = useState('');
  const [minutes, setMinutes] = useState('20');
  const [savingEntry, setSavingEntry] = useState(false);
  const [entryError, setEntryError] = useState('');
  const [entryMessage, setEntryMessage] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [checkins, setCheckins] = useState<WorkoutCheckin[]>([]);
  const [checkinsOwnerId, setCheckinsOwnerId] = useState<string | null>(null);
  const [checkinsLoading, setCheckinsLoading] = useState(false);
  const [checkinsError, setCheckinsError] = useState('');
  const checkinsRequest = useRef(0);

  const goal = GOALS.find((item) => item.id === goalId) ?? GOALS[0];
  const matching = programs.filter((program) => goal.matches.includes(program.focus));
  const recoveryPrograms = programs.filter((program) => program.focus === 'Recovery');
  const selected = programs.find((program) => program.id === selectedId) ?? matching[0] ?? null;

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      if (!supabase) throw new Error('Plotëso URL dhe publishable key në skedarin .env.');
      const { data, error: queryError } = await supabase.from('workout_programs').select('*').order('sort_order', { ascending: true });
      if (queryError) throw queryError;
      setPrograms((data ?? []) as Program[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Ndodhi një gabim i papritur.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let mounted = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthLoading(false);
      if (nextSession) {
        setAuthError('');
        setAuthMessage('');
      }
    });
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setAuthError(sessionError.message);
      setSession(data.session);
      setAuthLoading(false);
    }).catch((cause: unknown) => {
      if (mounted) {
        setAuthError(cause instanceof Error ? cause.message : 'Nuk u lexua sesioni.');
        setAuthLoading(false);
      }
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' || !supabase) return;
    if (AppState.currentState === 'active') void supabase.auth.startAutoRefresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    return () => subscription.remove();
  }, []);

  const loadCheckins = useCallback(async (userId: string) => {
    const requestId = ++checkinsRequest.current;
    setCheckins([]);
    setCheckinsOwnerId(userId);
    setCheckinsLoading(true);
    setCheckinsError('');
    try {
      if (!supabase) throw new Error('Supabase nuk është konfiguruar.');
      const { data, error: queryError } = await supabase
        .from('workout_checkins')
        .select('id, activity_name, focus, minutes, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);
      if (queryError) throw queryError;
      if (requestId === checkinsRequest.current) setCheckins((data ?? []) as WorkoutCheckin[]);
    } catch (cause) {
      if (requestId === checkinsRequest.current) {
        setCheckins([]);
        setCheckinsError(cause instanceof Error ? cause.message : 'Check-in-et nuk u ngarkuan.');
      }
    } finally {
      if (requestId === checkinsRequest.current) setCheckinsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadCheckins(session.user.id);
      return;
    }
    checkinsRequest.current += 1;
    setCheckins([]);
    setCheckinsOwnerId(null);
    setCheckinsLoading(false);
    setCheckinsError('');
    setScreen('home');
  }, [session?.user.id, loadCheckins]);

  const submitAuth = async (email: string, password: string, mode: AuthMode) => {
    if (!supabase) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setAuthError('Shkruaj email-in dhe fjalëkalimin.');
      setAuthMessage('');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    setAuthMessage('');
    try {
      if (mode === 'sign-up') {
        const { data, error: signUpError } = await supabase.auth.signUp({ email: normalizedEmail, password });
        if (signUpError) throw signUpError;
        if (!data.session) setAuthMessage('Kontrollo email-in për konfirmimin, pastaj hyr në llogari.');
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (signInError) throw signInError;
      }
    } catch (cause) {
      setAuthError(cause instanceof Error ? cause.message : 'Hyrja dështoi. Provo përsëri.');
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = async () => {
    if (!supabase || !session) return;
    checkinsRequest.current += 1;
    setCheckins([]);
    setCheckinsOwnerId(null);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setEntryError(signOutError.message);
      void loadCheckins(session.user.id);
    }
  };

  const chooseGoal = (nextGoal: Goal) => {
    setGoalId(nextGoal.id);
    setEntryError('');
    setEntryMessage('');
    const first = programs.find((program) => nextGoal.matches.includes(program.focus));
    if (first) {
      setSelectedId(first.id);
      setActivityName(first.title);
      setMinutes(String(first.duration_minutes));
    }
    setScreen(nextGoal.id === 'recovery' ? 'recovery' : 'workout');
  };

  const openProgram = (program: Program) => {
    setSelectedId(program.id);
    setActivityName(program.title);
    setMinutes(String(program.duration_minutes));
    setEntryError('');
    setEntryMessage('');
    setScreen('progress');
  };

  const saveWorkout = async () => {
    const cleanName = activityName.trim();
    const cleanFocus = focusLabel(selected?.focus ?? goal.title);
    const duration = Number(minutes);
    if (cleanName.length < 2 || cleanName.length > 80 || cleanFocus.length < 2 || cleanFocus.length > 50 || !Number.isInteger(duration) || duration < 1 || duration > 240) {
      setEntryError('Plotëso emrin. Kohëzgjatja duhet të jetë 1–240 minuta.');
      setEntryMessage('');
      return;
    }
    if (!supabase) {
      setEntryError('Plotëso URL dhe publishable key në skedarin .env.');
      return;
    }
    if (!session) {
      setEntryError('Hyr në llogarinë tënde para se të ruash check-in.');
      return;
    }
    setSavingEntry(true);
    setEntryError('');
    setEntryMessage('');
    try {
      const { error: insertError } = await supabase.from('workout_checkins').insert({
        activity_name: cleanName,
        focus: cleanFocus,
        minutes: duration,
        user_id: session.user.id,
      });
      if (insertError) throw insertError;
      await loadCheckins(session.user.id);
      setEntryMessage('U ruajt në llogarinë tënde në Supabase.');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Ndodhi një gabim i papritur.';
      setEntryError(message.includes('row-level security') || message.includes('permission denied')
        ? 'Supabase bllokoi ruajtjen. Kontrollo migration-in J6 dhe lejet RLS.'
        : 'Nuk u ruajt: ' + message);
    } finally {
      setSavingEntry(false);
    }
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <StatusBar barStyle="dark-content" />
    <View style={styles.topline}>
      <Text style={styles.wordmark}>FIT<Text style={styles.accent}>FAST</Text></Text>
      {session ? <View style={styles.accountActions}>
        <Text style={styles.accountEmail} numberOfLines={1} ellipsizeMode="middle">{session.user.email ?? 'LLOGARIA AKTIVE'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Dil nga llogaria" onPress={() => void signOut()}>
          <Text style={styles.signOutText}>Dil</Text>
        </Pressable>
      </View> : <Text style={styles.status}>● GATI PËR LËVIZJE</Text>}
    </View>
    {authLoading ? <View style={styles.authLoading}>
      <ActivityIndicator color="#739e4c" />
      <Text style={styles.stateText}>Po kontrollohet llogaria…</Text>
    </View> : !session ? <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <AuthScreen
        configured={Boolean(supabase)}
        busy={authBusy}
        error={authError}
        message={authMessage}
        onSubmit={(email, password, mode) => void submitAuth(email, password, mode)}
        onClearFeedback={() => { setAuthError(''); setAuthMessage(''); }}
      />
      <View style={styles.footer}><Text style={styles.footerMark}>F.</Text><Text style={styles.footerText}>NDËRTO FUQINË. MBRO LËVIZJEN.</Text></View>
    </ScrollView> : <>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor="#a6f36b" />}>
        {screen === 'home' ? <Home goal={goal} goals={GOALS} programs={programs} onChoose={chooseGoal} /> : null}
        {screen === 'workout' ? <Workout goal={goal} programs={matching} loading={loading} error={error} onRetry={() => void load()} onOpen={openProgram} /> : null}
        {screen === 'progress' ? <Progress
          program={selected}
          activityName={activityName}
          minutes={minutes}
          saving={savingEntry}
          error={entryError}
          message={entryMessage}
          checkins={checkinsOwnerId === session.user.id ? checkins : []}
          checkinsLoading={checkinsLoading}
          checkinsError={checkinsError}
          onChangeName={setActivityName}
          onChangeMinutes={setMinutes}
          onSave={() => void saveWorkout()}
        /> : null}
        {screen === 'recovery' ? <Recovery programs={recoveryPrograms} loading={loading} error={error} onRetry={() => void load()} onOpen={openProgram} /> : null}
        <View style={styles.footer}><Text style={styles.footerMark}>F.</Text><Text style={styles.footerText}>NDËRTO FUQINË. MBRO LËVIZJEN.</Text></View>
      </ScrollView>
      <SafeAreaView style={styles.navSafe} edges={['bottom']}>
        <View style={styles.nav}>
          <NavButton label="Ballina" icon="home-outline" activeIcon="home" active={screen === 'home'} onPress={() => setScreen('home')} />
          <NavButton label="Ushtrimet" icon="barbell-outline" activeIcon="barbell" active={screen === 'workout'} onPress={() => setScreen('workout')} />
          <NavButton label="Progresi" icon="stats-chart-outline" activeIcon="stats-chart" active={screen === 'progress'} onPress={() => setScreen('progress')} />
          <NavButton label="Rikuperim" icon="heart-outline" activeIcon="heart" active={screen === 'recovery'} onPress={() => setScreen('recovery')} />
        </View>
      </SafeAreaView>
    </>}
  </SafeAreaView>;
}

function Home({ goal, goals, programs, onChoose }: { goal: Goal; goals: Goal[]; programs: Program[]; onChoose: (goal: Goal) => void }) {
  return <View>
    <View style={styles.hero}>
      <Text style={styles.kicker}>EKRANI I HYRJES</Text>
      <Text style={styles.headline}>Zgjidh qëllimin. <Text style={styles.accent}>Ndihu</Text> më fort.</Text>
      <Text style={styles.subhead}>Programet vijnë nga Supabase. Zgjedhja filtron të dhënat reale.</Text>
      <View style={styles.heroFoot}>
        <Text style={styles.heroLabel}>QËLLIMI AKTIV</Text>
        <Text style={styles.count}>{goal.title}</Text>
      </View>
    </View>
    <View style={styles.section}>
      <View><Text style={styles.kickerDark}>ZGJIDH RRUGËN TËNDE</Text><Text style={styles.sectionTitle}>Qëllimi</Text></View>
      <Text style={styles.total}>{programs.length} PROGRAME</Text>
    </View>
    <View style={styles.list}>
      {goals.map((item) => {
        const count = programs.filter((program) => item.matches.includes(program.focus)).length;
        const active = item.id === goal.id;
        return <Pressable key={item.id} style={[styles.card, active && styles.cardActive]} onPress={() => onChoose(item)}>
          <View style={styles.cardTop}>
            <Text style={styles.cardNumber}>{String(count).padStart(2, '0')} PROGRAME</Text>
            <Text style={styles.arrow}>↗</Text>
          </View>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.description}>{item.blurb}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

function Workout({ goal, programs, loading, error, onRetry, onOpen }: { goal: Goal; programs: Program[]; loading: boolean; error: string; onRetry: () => void; onOpen: (program: Program) => void }) {
  return <View>
    <View style={styles.hero}>
      <Text style={styles.kicker}>EKRANI I PROGRAMIT</Text>
      <Text style={styles.headline}>{goal.title}</Text>
      <Text style={styles.subhead}>{goal.blurb} Teknika vjen nga përshkrimi i programit në Supabase.</Text>
    </View>
    <View style={styles.section}>
      <View><Text style={styles.kickerDark}>USHTRIMET</Text><Text style={styles.sectionTitle}>Programet</Text></View>
      <Text style={styles.total}>{programs.length} NË TOTAL</Text>
    </View>
    <ProgramList programs={programs} loading={loading} error={error} empty="Nuk ka programe për këtë qëllim." onRetry={onRetry} onOpen={onOpen} />
  </View>;
}

function Recovery({ programs, loading, error, onRetry, onOpen }: { programs: Program[]; loading: boolean; error: string; onRetry: () => void; onOpen: (program: Program) => void }) {
  return <View>
    <View style={styles.hero}>
      <Text style={styles.kicker}>EKRANI I RIKUPERIMIT</Text>
      <Text style={styles.headline}>Mobilitet dhe <Text style={styles.accent}>kujdes</Text> për nyjet.</Text>
      <Text style={styles.subhead}>Rutinat e rikuperimit lexohen nga programet me fokus Recovery.</Text>
    </View>
    <View style={styles.section}>
      <View><Text style={styles.kickerDark}>RUTINA</Text><Text style={styles.sectionTitle}>Rikuperimi</Text></View>
      <Text style={styles.total}>{programs.length} NË TOTAL</Text>
    </View>
    <ProgramList programs={programs} loading={loading} error={error} empty="Ende pa rutinë rikuperimi." onRetry={onRetry} onOpen={onOpen} />
  </View>;
}

function Progress({ program, activityName, minutes, saving, error, message, checkins, checkinsLoading, checkinsError, onChangeName, onChangeMinutes, onSave }: {
  program: Program | null;
  activityName: string;
  minutes: string;
  saving: boolean;
  error: string;
  message: string;
  checkins: WorkoutCheckin[];
  checkinsLoading: boolean;
  checkinsError: string;
  onChangeName: (value: string) => void;
  onChangeMinutes: (value: string) => void;
  onSave: () => void;
}) {
  return <View>
    <View style={styles.hero}>
      <Text style={styles.kicker}>NDJEKJA E PROGRESIT</Text>
      <Text style={styles.headline}>{program ? program.title : 'Regjistro një stërvitje'}</Text>
      <Text style={styles.subhead}>Ruaj një check-in nga telefoni. Të dhënat shfaqen vetëm në këtë llogari.</Text>
    </View>
    {program ? <View style={styles.metrics}>
      <Metric label="Fokusi" value={focusLabel(program.focus)} />
      <Metric label="Niveli" value={levelLabel(program.level)} />
      <Metric label="Kohëzgjatja" value={program.duration_minutes + ' min'} />
    </View> : null}
    <View style={styles.entryForm}>
      <Text style={styles.entryTitle}>Regjistro një stërvitje</Text>
      <Text style={styles.inputLabel}>EMRI I STËRVITJES</Text>
      <TextInput style={styles.input} value={activityName} onChangeText={onChangeName} placeholder="p.sh. Jump Starter" maxLength={80} accessibilityLabel="Emri i stërvitjes" />
      <Text style={styles.inputLabel}>KOHËZGJATJA (MINUTA)</Text>
      <TextInput style={styles.input} value={minutes} onChangeText={onChangeMinutes} placeholder="20" keyboardType="number-pad" maxLength={3} accessibilityLabel="Kohëzgjatja në minuta" />
      {error ? <Text style={styles.entryError}>{error}</Text> : null}
      <Pressable style={[styles.saveEntryButton, saving && styles.saveEntryDisabled]} disabled={saving} onPress={onSave}>
        <Text style={styles.saveEntryButtonText}>{saving ? 'Po ruhet…' : 'Ruaje në Supabase'}</Text>
      </Pressable>
    </View>
    {message ? <View style={styles.entrySuccess}><Text style={styles.entrySuccessText}>{message}</Text></View> : null}
    <View style={styles.history}>
      <Text style={styles.entryTitle}>Stërvitjet e mia</Text>
      {checkinsLoading ? <View style={styles.historyState}><ActivityIndicator color="#739e4c" /><Text style={styles.stateText}>Po ngarkohen check-in-et…</Text></View> : null}
      {!checkinsLoading && checkinsError ? <Text style={styles.entryError}>Historia nuk u ngarkua: {checkinsError}</Text> : null}
      {!checkinsLoading && !checkinsError && checkins.length === 0 ? <Text style={styles.description}>Ende nuk ke ruajtur check-in në këtë llogari.</Text> : null}
      {!checkinsLoading && !checkinsError ? checkins.map((checkin) => <View key={checkin.id} style={styles.historyCard}>
        <View style={styles.historyRow}>
          <Text style={styles.historyName}>{checkin.activity_name}</Text>
          <Text style={styles.historyMinutes}>{checkin.minutes} min</Text>
        </View>
        <Text style={styles.description}>{focusLabel(checkin.focus)} · {new Date(checkin.created_at).toLocaleDateString()}</Text>
      </View>) : null}
    </View>
  </View>;
}
function ProgramList({ programs, loading, error, empty, onRetry, onOpen }: { programs: Program[]; loading: boolean; error: string; empty: string; onRetry: () => void; onOpen: (program: Program) => void }) {
  if (loading) return <View style={styles.state}><ActivityIndicator color="#739e4c" /><Text style={styles.stateText}>Po ngarkohen programet…</Text></View>;
  if (error) return <View style={styles.state}><Text style={styles.stateTitle}>Nuk u lidhëm dot</Text><Text style={styles.stateText}>{error}</Text><Pressable style={styles.retry} onPress={onRetry}><Text style={styles.retryText}>Provo përsëri ↗</Text></Pressable></View>;
  if (programs.length === 0) return <View style={styles.state}><Text style={styles.stateTitle}>Ende bosh</Text><Text style={styles.stateText}>{empty}</Text></View>;
  return <View style={styles.list}>{programs.map((program, index) => <ProgramCard key={program.id} program={program} index={index} onPress={() => onOpen(program)} />)}</View>;
}

function ProgramCard({ program, index, onPress }: { program: Program; index: number; onPress: () => void }) {
  return <Pressable style={styles.card} onPress={onPress}>
    <View style={styles.cardTop}><Text style={styles.cardNumber}>{String(index + 1).padStart(2, '0')}</Text><Text style={styles.arrow}>↗</Text></View>
    <Text style={styles.cardTitle}>{program.title}</Text>
    <Text style={styles.description}>{program.description}</Text>
    <View style={styles.details}>
      <Detail label="Fokusi" value={focusLabel(program.focus)} />
      <Detail label="Niveli" value={levelLabel(program.level)} />
      <Detail label="Kohëzgjatja" value={program.duration_minutes + ' min'} />
    </View>
  </Pressable>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <View style={styles.detail}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}

function NavButton({ label, icon, activeIcon, active, onPress }: { label: string; icon: NavIconName; activeIcon: NavIconName; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} style={styles.navButton} onPress={onPress}>
    <View style={[styles.navIndicator, active && styles.navIndicatorActive]} />
    <Ionicons name={active ? activeIcon : icon} size={20} color={active ? '#355629' : '#8b9285'} />
    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.navText, active && styles.navTextActive]}>{label}</Text>
  </Pressable>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5f6f2' },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 18 },
  topline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginTop: 8, marginBottom: 14 },
  wordmark: { fontSize: 18, fontWeight: '900', color: '#171914', letterSpacing: -0.8 },
  accent: { color: '#9ee768' },
  status: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8, color: '#7b8076' },
  accountActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  signOutText: { color: '#52763b', fontSize: 11, fontWeight: '800', paddingVertical: 6, paddingHorizontal: 4 },
  accountEmail: { color: '#7b8076', fontSize: 8, fontWeight: '700', letterSpacing: 0.2, textAlign: 'right', flexShrink: 1, maxWidth: 155 },
  authLoading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },  hero: { backgroundColor: '#191c17', borderRadius: 22, padding: 22, paddingTop: 24 },
  kicker: { fontSize: 9, fontWeight: '800', letterSpacing: 1.7, color: '#a6f36b', marginBottom: 14 },
  headline: { color: '#f7f8f4', fontSize: 31, fontWeight: '800', letterSpacing: -1.1, lineHeight: 36 },
  subhead: { color: '#a7aca2', fontSize: 13, lineHeight: 20, marginTop: 15 },
  heroFoot: { borderTopWidth: 1, borderTopColor: '#383c35', marginTop: 24, paddingTop: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  heroLabel: { color: '#8f9589', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  count: { color: '#a6f36b', fontSize: 14, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
  section: { marginTop: 24, marginBottom: 13, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  kickerDark: { fontSize: 9, fontWeight: '800', letterSpacing: 1.4, color: '#8b9285', marginBottom: 5 },
  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#1b1e18' },
  total: { fontSize: 9, fontWeight: '700', color: '#92978f' },
  list: { gap: 11 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 17, borderWidth: 1, borderColor: '#e9ebe5' },
  cardActive: { borderColor: '#9ee768', backgroundColor: '#f7fbf2' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 11 },
  cardNumber: { color: '#94a18b', fontSize: 11, fontWeight: '800' },
  arrow: { color: '#8d9488', fontSize: 15 },
  cardTitle: { color: '#1d201a', fontSize: 19, lineHeight: 24, fontWeight: '800' },
  description: { color: '#73796f', fontSize: 12, lineHeight: 18, marginTop: 7 },
  details: { borderTopWidth: 1, borderTopColor: '#edf0e9', marginTop: 14, paddingTop: 10, gap: 9 },
  detail: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  detailLabel: { color: '#93998e', fontSize: 10, fontWeight: '700', flex: 1 },
  detailValue: { color: '#43493e', fontSize: 10, fontWeight: '700', flex: 2, textAlign: 'right' },
  metrics: { flexDirection: 'row', gap: 8, marginTop: 14 },
  metric: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#e9ebe5' },
  metricValue: { color: '#1d201a', fontSize: 12, fontWeight: '800', marginTop: 6 },
  state: { backgroundColor: '#fff', borderRadius: 18, padding: 22, minHeight: 125, justifyContent: 'center', alignItems: 'center', gap: 10 },
  stateTitle: { fontSize: 17, fontWeight: '800', color: '#1d201a' },
  stateText: { fontSize: 12, lineHeight: 18, color: '#7f857a', textAlign: 'center' },
  retry: { backgroundColor: '#20231d', borderRadius: 8, paddingHorizontal: 13, paddingVertical: 9 },
  retryText: { fontSize: 11, fontWeight: '800', color: '#a6f36b' },
  entryForm: { backgroundColor: '#fff', borderRadius: 18, padding: 17, borderWidth: 1, borderColor: '#e9ebe5', gap: 9, marginTop: 14 },
  entryTitle: { fontSize: 17, fontWeight: '800', color: '#1d201a', marginBottom: 4 },
  inputLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1, color: '#7f857a', marginTop: 3 },
  input: { backgroundColor: '#f7f8f4', borderWidth: 1, borderColor: '#e5e8df', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#1d201a' },
  entryError: { fontSize: 11, lineHeight: 16, color: '#b43838' },
  saveEntryButton: { backgroundColor: '#20231d', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, alignItems: 'center', marginTop: 3 },
  saveEntryDisabled: { opacity: 0.55 },
  saveEntryButtonText: { fontSize: 12, fontWeight: '800', color: '#a6f36b' },
  entrySuccess: { backgroundColor: '#e7f4dc', borderRadius: 12, padding: 13, marginTop: 13 },
  entrySuccessText: { fontSize: 11, fontWeight: '700', lineHeight: 16, color: '#355629', textAlign: 'center' },
  history: { gap: 10, marginTop: 22 },
  historyState: { backgroundColor: '#fff', borderRadius: 14, padding: 16, alignItems: 'center', gap: 8 },
  historyCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e9ebe5', gap: 7 },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  historyName: { color: '#1d201a', fontSize: 14, fontWeight: '800', flex: 1 },
  historyMinutes: { color: '#52763b', fontSize: 12, fontWeight: '800' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 30, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#e1e4dc' },
  footerMark: { fontSize: 18, fontWeight: '900', color: '#779f51' },
  footerText: { fontSize: 9, fontWeight: '800', letterSpacing: 1, color: '#92978f' },
  navSafe: { backgroundColor: '#fff' },
  nav: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#e1e4dc', backgroundColor: '#fff', paddingHorizontal: 5, paddingTop: 7, paddingBottom: 6 },
  navButton: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 6, minHeight: 58 },
  navIndicator: { width: 16, height: 3, borderRadius: 2, backgroundColor: 'transparent', marginBottom: 1 },
  navIndicatorActive: { backgroundColor: '#8ac65a' },
  navText: { fontSize: 9, fontWeight: '700', letterSpacing: -0.2, color: '#8b9285' },
  navTextActive: { color: '#355629' },
});
