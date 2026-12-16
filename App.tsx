import 'react-native-url-polyfill/auto';
import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';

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
const supabase = url && key ? createClient(url, key) : null;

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
    setSavingEntry(true);
    setEntryError('');
    setEntryMessage('');
    try {
      const { error: insertError } = await supabase.from('workout_checkins').insert({
        activity_name: cleanName,
        focus: cleanFocus,
        minutes: duration,
      });
      if (insertError) throw insertError;
      setEntryMessage('U ruajt në Supabase. Kontrollo tabelën workout_checkins.');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Ndodhi një gabim i papritur.';
      setEntryError(message.includes('row-level security') || message.includes('permission denied')
        ? 'Supabase bllokoi ruajtjen. Ekzekuto migration-in e workout_checkins në SQL Editor.'
        : 'Nuk u ruajt: ' + message);
    } finally {
      setSavingEntry(false);
    }
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <StatusBar barStyle="dark-content" />
    <View style={styles.topline}>
      <Text style={styles.wordmark}>FIT<Text style={styles.accent}>FAST</Text></Text>
      <Text style={styles.status}>●  GATI PËR LËVIZJE</Text>
    </View>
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

function Progress({ program, activityName, minutes, saving, error, message, onChangeName, onChangeMinutes, onSave }: {
  program: Program | null;
  activityName: string;
  minutes: string;
  saving: boolean;
  error: string;
  message: string;
  onChangeName: (value: string) => void;
  onChangeMinutes: (value: string) => void;
  onSave: () => void;
}) {
  return <View>
    <View style={styles.hero}>
      <Text style={styles.kicker}>NDJEKJA E PROGRESIT</Text>
      <Text style={styles.headline}>{program ? program.title : 'Regjistro një stërvitje'}</Text>
      <Text style={styles.subhead}>Ruaj një check-in nga telefoni. Rreshti shfaqet te workout_checkins.</Text>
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
  hero: { backgroundColor: '#191c17', borderRadius: 22, padding: 22, paddingTop: 24 },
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
