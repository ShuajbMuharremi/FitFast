# Progresi FitFast

## J5 — Lidhja me Supabase

### M0 — Konteksti i projektit

- U krijua `AGENTS.md` duke përmbledhur idenë, përdoruesit dhe rrjedhën nga `EKIPI.md`, `BISEDAT.md` dhe `HARTA.md`.

### M1 — Leximi i programeve

- U shtua konfigurimi fillestar i aplikacionit Expo me TypeScript.
- Ekrani kryesor lexon rreshtat nga tabela workout_programs përmes Supabase.
- Programet shfaqen si karta me titull dhe përshkrim nga fushat e zakonshme; fushat e tjera të rreshtit shfaqen si detaje.
- U shtuan gjendjet e ngarkimit, gabimit dhe tabelës bosh, si dhe rifreskimi me tërheqje.
- Kredencialet publike konfigurohen me EXPO_PUBLIC_SUPABASE_URL dhe EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.

### M2 — Shtimi nga telefoni

- U shtua formulari që ruan një stërvitje të re në `workout_checkins`.
- U shtua migration-i `supabase/migrations/20261111_create_workout_checkins.sql`. Ai krijon tabelën, aktivizon RLS, dhe lejon aplikacionit anon vetëm `INSERT`; nuk jep leje leximi, ndryshimi ose fshirjeje për tabelën.
- Migration-i u ekzekutua në projektin Supabase më 11.11.2026. U verifikuan kolonat dhe politika e shtimit për rolet `anon` dhe `authenticated`.
- Formulari është gati për provë në Expo Go; ruajtja nga telefoni dhe verifikimi i rreshtit të krijuar nga telefoni mbeten për t'u demonstruar.
- Prova e parë e insert-it me çelësin publik ktheu permission denied for table workout_checkins (42501). Më 16.12.2026 u aplikua supabase/migrations/20261118_grant_workout_checkins_insert.sql në SQL Editor. Query verifikimi tregoi: anon INSERT=true, SELECT=false, UPDATE=false, DELETE=false, leja USAGE e sequence=true, dhe politika e insert-it ekziston. Ruajtja nga telefoni mbetet për t'u demonstruar.

### M3 — Ekrani kryesor (sfidë)

- Ekrani i hyrjes tregon tre qëllimet e `HARTA.md`: Kërcim vertikal, Shpejtësi, Rikuperim.
- Numri i programeve te çdo qëllim vjen nga `workout_programs`. Kërcimi vertikal përfshin fokusin `Vertical jump` dhe `Explosiveness`, shpejtësia `Speed`, rikuperimi `Recovery`.
- Zgjedhja hap ekranin e programit me rreshtat realë (titull, përshkrim, nivel, kohëzgjatje).
- Ekrani i progresit ruan një check-in për programin e zgjedhur. Ekrani i rikuperimit liston vetëm programet `Recovery`.
- **Për t'u verifikuar në telefon:** katër ekranet me të dhëna reale, plus një screenshot.

### Check-off dhe dorëzimi

- J5 kërkon gjithashtu një rresht të krijuar nga telefoni që shihet në Supabase, screenshot nga telefoni dhe linkun e GitHub-it.
- Repo: https://github.com/ShuajbMuharremi/FitFast
- Check-off-i në klasë mbetet për t'u bërë nga anëtari i ekipit; nuk shënohet si i kryer këtu.

## Nisja

1. Kopjo .env.example si .env dhe vendos URL-në dhe publishable key të projektit Supabase.
2. Ekzekuto npm install.
3. Ekzekuto npm start dhe hape aplikacionin në Expo Go ose emulator.
4. Në një projekt të ri, ekzekuto të dy migration-et e supabase/migrations/ në rend kronologjik. Në projektin FitFast, migration-i i tabelës dhe migration-i i lejes së insert-it janë aplikuar. Pastaj provo formularin nga telefoni.

Sigurohu që politikat RLS të lejojnë SELECT në workout_programs për rolin e aplikacionit. Mos përdor service-role key në aplikacionin mobil.

### Gjendja e verifikuar më 16.12.2026

- `workout_programs` u kontrollua në Supabase Table Editor: ka 4 programe (`Jump Starter`, `First Step`, `Knee Care`, `Power Builder`).
- `workout_checkins` ka 1 rresht në tabelë (`Kërcime me kuti/Box Jumps`, `Kërcim vertikal`, 20 minuta). Ende nuk është provuar se ky rresht u krijua nga telefoni; krijo një rresht të ri nga Expo Go për provën e J5.
- `node_modules/.bin/tsc.cmd --noEmit` përfundoi pa gabime pas rregullit të `StatusBar`-it; VS Code Problems u shfaq bosh.
- Kodi i J5 u shty në GitHub. Commit-et përfshijnë ekranet nga `HARTA.md` dhe etiketat shqip të navigimit.

### Hapat e mbetur

1. Hape app-in në Expo Go, shko te Progresi, ruaj një check-in dhe konfirmo mesazhin e suksesit.
2. Rifresko workout_checkins në Supabase dhe konfirmo rreshtin e ri. Bëj screenshot në telefon ku shihet app-i pas ruajtjes; ruaje veçmas për dorëzim.
3. Bëj check-off-in në klasë duke treguar rreshtin e krijuar nga telefoni dhe duke shpjeguar kolonën minutes.

### Përmirësimet e ndërfaqes · 16.12.2026

- Header-i mbahet poshtë Android status bar-it përmes SafeAreaProvider dhe SafeAreaView nga react-native-safe-area-context.
- Navigimi poshtë përdor inset-in e sigurt dhe ikona Ionicons me gjendje aktive/pasive për Ballina, Ushtrimet, Progresi dhe Rikuperim.
- TypeScript kontrolli përfundoi pa gabime. Pamja përfundimtare duhet kontrolluar në Expo Go në telefon Android.
