import 'react-native-url-polyfill/auto';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { createClient } from '@supabase/supabase-js';

type Program = Record<string, unknown> & { id?: string | number };
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function valueFor(row: Program, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }
  return undefined;
}
const labelFor = (key: string) => key.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const stringValue = (value: unknown) => {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(String).join(', ');
  return undefined;
};

function ProgramCard({ program, index }: { program: Program; index: number }) {
  const title = valueFor(program, ['name', 'title', 'program_name', 'program', 'goal', 'objective']) ?? 'Programi ' + String(index + 1).padStart(2, '0');
  const description = valueFor(program, ['description', 'details', 'summary', 'overview', 'short_description']);
  const skip = new Set(['id', 'created_at', 'updated_at', 'name', 'title', 'program_name', 'program', 'goal', 'objective', 'description', 'details', 'summary', 'overview', 'short_description']);
  const details = Object.entries(program)
    .filter(([key, value]) => !skip.has(key) && value !== null && value !== undefined)
    .map(([key, value]) => ({ label: labelFor(key), value: stringValue(value) }))
    .filter((item): item is { label: string; value: string } => Boolean(item.value));
  return <View style={styles.card}>
    <View style={styles.cardTop}><Text style={styles.cardNumber}>{String(index + 1).padStart(2, '0')}</Text><Text style={styles.arrow}>↗</Text></View>
    <Text style={styles.cardTitle}>{title}</Text>
    {description ? <Text style={styles.description}>{description}</Text> : null}
    {details.length > 0 ? <View style={styles.details}>{details.map((item) =>
      <View style={styles.detail} key={item.label}><Text style={styles.detailLabel}>{item.label}</Text><Text style={styles.detailValue}>{item.value}</Text></View>)}</View> : null}
  </View>;
}

export default function App() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [activityName, setActivityName] = useState('');
  const [focus, setFocus] = useState('Kërcim vertikal');
  const [minutes, setMinutes] = useState('20');
  const [savingEntry, setSavingEntry] = useState(false);
  const [entryError, setEntryError] = useState('');
  const [entryMessage, setEntryMessage] = useState('');
  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      if (!supabase) throw new Error('Plotëso URL dhe publishable key në skedarin .env.');
      const { data, error } = await supabase.from('workout_programs').select('*');
      if (error) throw error;
      setPrograms(data ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Ndodhi një gabim i papritur.');
    } finally { setLoading(false); setRefreshing(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const saveWorkout = async () => {
    const cleanName = activityName.trim();
    const cleanFocus = focus.trim();
    const duration = Number(minutes);
    if (cleanName.length < 2 || cleanName.length > 80 || cleanFocus.length < 2 || cleanFocus.length > 50 || !Number.isInteger(duration) || duration < 1 || duration > 240) {
      setEntryError('Plotëso emrin dhe fokusin. Kohëzgjatja duhet të jetë 1–240 minuta.');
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
      setActivityName('');
      setFocus('Kërcim vertikal');
      setMinutes('20');
      setShowEntryForm(false);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Ndodhi një gabim i papritur.';
      setEntryError(message.includes('row-level security') || message.includes('permission denied')
        ? 'Supabase bllokoi ruajtjen. Apliko migration-in e workout_checkins në projektin Supabase.'
        : 'Nuk u ruajt: ' + message);
    } finally {
      setSavingEntry(false);
    }
  };

  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="dark-content" backgroundColor="#f5f6f2" />
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor="#a6f36b" />}>
      <View style={styles.topline}><Text style={styles.wordmark}>FIT<Text style={styles.accent}>FAST</Text></Text><Text style={styles.status}>●  GATI PËR LËVIZJE</Text></View>
      <View style={styles.hero}>
        <Text style={styles.kicker}>STËRVITU ME QËLLIM</Text>
        <Text style={styles.headline}>Lëviz më shpejt. <Text style={styles.accent}>Ndihu</Text> më fort.</Text>
        <Text style={styles.subhead}>Programe për performancë, shpejtësi dhe rikuperim.</Text>
        <View style={styles.heroFoot}><Text style={styles.heroLabel}>PROGRAMET E TUA</Text><Text style={styles.count}>{String(programs.length).padStart(2, '0')}</Text></View>
      </View>
      <View style={styles.section}><View><Text style={styles.kickerDark}>ZGJIDH RRUGËN TËNDE</Text><Text style={styles.sectionTitle}>Programet</Text></View><Text style={styles.total}>{programs.length} NË TOTAL</Text></View>
      <Pressable style={styles.addEntryButton} onPress={() => { setShowEntryForm(!showEntryForm); setEntryError(''); setEntryMessage(''); }}>
        <Text style={styles.addEntryButtonText}>{showEntryForm ? 'Mbyll formularin' : '+ Regjistro stërvitje'}</Text>
      </Pressable>
      {showEntryForm ? <View style={styles.entryForm}>
        <Text style={styles.entryTitle}>Regjistro një stërvitje</Text>
        <Text style={styles.inputLabel}>EMRI I STËRVITJES</Text>
        <TextInput style={styles.input} value={activityName} onChangeText={setActivityName} placeholder="p.sh. Kërcime me kuti" maxLength={80} accessibilityLabel="Emri i stërvitjes" />
        <Text style={styles.inputLabel}>FOKUSI</Text>
        <TextInput style={styles.input} value={focus} onChangeText={setFocus} placeholder="p.sh. Shpejtësia" maxLength={50} accessibilityLabel="Fokusi i stërvitjes" />
        <Text style={styles.inputLabel}>KOHËZGJATJA (MINUTA)</Text>
        <TextInput style={styles.input} value={minutes} onChangeText={setMinutes} placeholder="20" keyboardType="number-pad" maxLength={3} accessibilityLabel="Kohëzgjatja në minuta" />
        {entryError ? <Text style={styles.entryError}>{entryError}</Text> : null}
        <Pressable style={[styles.saveEntryButton, savingEntry && styles.saveEntryDisabled]} disabled={savingEntry} onPress={() => void saveWorkout()}>
          <Text style={styles.saveEntryButtonText}>{savingEntry ? 'Po ruhet…' : 'Ruaje në Supabase'}</Text>
        </Pressable>
      </View> : null}
      {entryMessage ? <View style={styles.entrySuccess}><Text style={styles.entrySuccessText}>{entryMessage}</Text></View> : null}
      {loading ? <View style={styles.state}><ActivityIndicator color="#739e4c"/><Text style={styles.stateText}>Po ngarkohen programet…</Text></View> :
        error ? <View style={styles.state}><Text style={styles.stateTitle}>Nuk u lidhëm dot</Text><Text style={styles.stateText}>{error}</Text><Pressable style={styles.retry} onPress={() => void load()}><Text style={styles.retryText}>Provo përsëri ↗</Text></Pressable></View> :
        programs.length === 0 ? <View style={styles.state}><Text style={styles.stateTitle}>Ende pa programe</Text><Text style={styles.stateText}>Programet do të shfaqen këtu sapo të shtohen.</Text></View> :
        <View style={styles.list}>{programs.map((program, index) => <ProgramCard key={String(program.id ?? index)} program={program} index={index}/>)}</View>}
      <View style={styles.footer}><Text style={styles.footerMark}>F.</Text><Text style={styles.footerText}>NDËRTO FUQINË. MBRO LËVIZJEN.</Text></View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#f5f6f2'}, content:{padding:22,paddingBottom:36},
  topline:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:30},
  wordmark:{fontSize:18,fontWeight:'900',color:'#171914',letterSpacing:-.8}, accent:{color:'#9ee768'},
  status:{fontSize:9,fontWeight:'800',letterSpacing:.8,color:'#7b8076'},
  hero:{backgroundColor:'#191c17',borderRadius:24,padding:24,paddingTop:27},
  kicker:{fontSize:9,fontWeight:'800',letterSpacing:2,color:'#a6f36b',marginBottom:16},
  headline:{color:'#f7f8f4',fontSize:38,fontWeight:'800',letterSpacing:-1.8,lineHeight:41},
  subhead:{color:'#a7aca2',fontSize:13,lineHeight:20,marginTop:15},
  heroFoot:{borderTopWidth:1,borderTopColor:'#383c35',marginTop:24,paddingTop:14,flexDirection:'row',justifyContent:'space-between'},
  heroLabel:{color:'#8f9589',fontSize:9,fontWeight:'800',letterSpacing:1.2},count:{color:'#a6f36b',fontSize:17,fontWeight:'800'},
  section:{marginTop:30,marginBottom:15,flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end'},
  kickerDark:{fontSize:9,fontWeight:'800',letterSpacing:1.4,color:'#8b9285',marginBottom:5},
  sectionTitle:{fontSize:24,fontWeight:'800',color:'#1b1e18'},total:{fontSize:9,fontWeight:'700',color:'#92978f'},
  list:{gap:11},card:{backgroundColor:'#fff',borderRadius:18,padding:17,borderWidth:1,borderColor:'#e9ebe5'},
  cardTop:{flexDirection:'row',justifyContent:'space-between',marginBottom:11},cardNumber:{color:'#94a18b',fontSize:11,fontWeight:'800'},
  arrow:{color:'#8d9488',fontSize:15},cardTitle:{color:'#1d201a',fontSize:19,lineHeight:24,fontWeight:'800'},
  description:{color:'#73796f',fontSize:12,lineHeight:18,marginTop:7},
  details:{borderTopWidth:1,borderTopColor:'#edf0e9',marginTop:14,paddingTop:10,gap:9},
  detail:{flexDirection:'row',justifyContent:'space-between',gap:12},detailLabel:{color:'#93998e',fontSize:10,fontWeight:'700',flex:1},
  detailValue:{color:'#43493e',fontSize:10,fontWeight:'700',flex:2,textAlign:'right'},
  state:{backgroundColor:'#fff',borderRadius:18,padding:22,minHeight:125,justifyContent:'center',alignItems:'center',gap:10},
  stateTitle:{fontSize:17,fontWeight:'800',color:'#1d201a'},stateText:{fontSize:12,lineHeight:18,color:'#7f857a',textAlign:'center'},
  retry:{backgroundColor:'#20231d',borderRadius:8,paddingHorizontal:13,paddingVertical:9},retryText:{fontSize:11,fontWeight:'800',color:'#a6f36b'},
  addEntryButton:{backgroundColor:'#e7f4dc',borderRadius:12,paddingHorizontal:15,paddingVertical:13,alignItems:'center',marginBottom:13},
  addEntryButtonText:{fontSize:12,fontWeight:'800',color:'#355629'},
  entryForm:{backgroundColor:'#fff',borderRadius:18,padding:17,borderWidth:1,borderColor:'#e9ebe5',gap:9,marginBottom:13},
  entryTitle:{fontSize:17,fontWeight:'800',color:'#1d201a',marginBottom:4},
  inputLabel:{fontSize:9,fontWeight:'800',letterSpacing:1,color:'#7f857a',marginTop:3},
  input:{backgroundColor:'#f7f8f4',borderWidth:1,borderColor:'#e5e8df',borderRadius:9,paddingHorizontal:12,paddingVertical:10,fontSize:13,color:'#1d201a'},
  entryError:{fontSize:11,lineHeight:16,color:'#b43838'},
  saveEntryButton:{backgroundColor:'#20231d',borderRadius:10,paddingHorizontal:14,paddingVertical:12,alignItems:'center',marginTop:3},
  saveEntryDisabled:{opacity:.55},saveEntryButtonText:{fontSize:12,fontWeight:'800',color:'#a6f36b'},
  entrySuccess:{backgroundColor:'#e7f4dc',borderRadius:12,padding:13,marginBottom:13},
  entrySuccessText:{fontSize:11,fontWeight:'700',lineHeight:16,color:'#355629',textAlign:'center'},
  footer:{flexDirection:'row',alignItems:'center',gap:10,marginTop:30,paddingTop:16,borderTopWidth:1,borderTopColor:'#e1e4dc'},
  footerMark:{fontSize:18,fontWeight:'900',color:'#779f51'},footerText:{fontSize:9,fontWeight:'800',letterSpacing:1,color:'#92978f'},
});
