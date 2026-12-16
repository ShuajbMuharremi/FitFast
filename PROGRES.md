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
- Përdoruesi raporton se e përfundoi provën e check-in-it nga telefoni për J5.
- Prova e parë e insert-it me çelësin publik ktheu permission denied for table workout_checkins (42501). Migration-i i grant-it u aplikua më 16.12.2026 dhe u verifikua: anon INSERT=true, SELECT=false, UPDATE=false, DELETE=false.

### M3 — Ekrani kryesor (sfidë)

- Ekrani i hyrjes tregon tre qëllimet e `HARTA.md`: Kërcim vertikal, Shpejtësi, Rikuperim.
- Numri i programeve te çdo qëllim vjen nga `workout_programs`. Kërcimi vertikal përfshin fokusin `Vertical jump` dhe `Explosiveness`, shpejtësia `Speed`, rikuperimi `Recovery`.
- Zgjedhja hap ekranin e programit me rreshtat realë (titull, përshkrim, nivel, kohëzgjatje).
- Ekrani i progresit ruan një check-in për programin e zgjedhur. Ekrani i rikuperimit liston vetëm programet `Recovery`.
- Përdoruesi raporton se kontrolloi katër ekranet me të dhëna reale në telefon për J5.

### Check-off dhe dorëzimi

- J5 kërkon gjithashtu një rresht të krijuar nga telefoni që shihet në Supabase, screenshot nga telefoni dhe linkun e GitHub-it.
- Repo: https://github.com/ShuajbMuharremi/FitFast
- Përdoruesi raporton se përfundoi J5; prova e dorëzimit dhe check-off-i nuk u rishikuan këtu.

## Nisja

1. Kopjo .env.example si .env dhe vendos URL-në dhe publishable key të projektit Supabase.
2. Ekzekuto npm install.
3. Ekzekuto npm start dhe hape aplikacionin në Expo Go ose emulator.
4. Në një projekt të ri, ekzekuto të gjitha migration-et e supabase/migrations/ në rend kronologjik. Në projektin FitFast, migration-et e J5 dhe J6 janë aplikuar.

Sigurohu që politikat RLS të lejojnë SELECT në workout_programs për rolin e aplikacionit. Mos përdor service-role key në aplikacionin mobil.

### Gjendja e verifikuar më 16.12.2026

- `workout_programs` u kontrollua në Supabase Table Editor: ka 4 programe (`Jump Starter`, `First Step`, `Knee Care`, `Power Builder`).
- Table Editor u kontrollua: ka 2 rreshta J5. Përdoruesi raporton se J5 u përfundua nga telefoni; prej kësaj pamjeje nuk dallojmë cilët rreshta u krijuan në telefon.
- `node_modules/.bin/tsc.cmd --noEmit` përfundoi pa gabime pas rregullit të `StatusBar`-it; VS Code Problems u shfaq bosh.
- Kodi i J5 u shty në GitHub. Commit-et përfshijnë ekranet nga `HARTA.md` dhe etiketat shqip të navigimit.

### J5 — Statusi i fundit

- Përdoruesi raporton se J5 përfundoi. Linku i repositorit është më poshtë.

### Përmirësimet e ndërfaqes · 16.12.2026

- Header-i mbahet poshtë Android status bar-it përmes SafeAreaProvider dhe SafeAreaView nga react-native-safe-area-context.
- Navigimi poshtë përdor inset-in e sigurt dhe ikona Ionicons me gjendje aktive/pasive për Ballina, Ushtrimet, Progresi dhe Rikuperim.
- TypeScript kontrolli përfundoi pa gabime. Pamja përfundimtare duhet kontrolluar në Expo Go në telefon Android.

## J6 — Llogaritë dhe privatësia

- U shtua krijimi i llogarisë dhe hyrja me email/fjalëkalim në shqip. Sesioni ruhet në AsyncStorage dhe rifreskohet sipas gjendjes së aplikacionit.
- Progresi ngarkon vetëm rreshtat me user_id të llogarisë aktive; forma e re shkruan ID-në e përdoruesit të kyçur. Ka edhe dalje nga llogaria për demonstrimin e llogarive të ndryshme.
- Migration-i supabase/migrations/20261216_j6_user_owned_workout_checkins.sql u aplikua në Supabase SQL Editor më 16.12.2026; query përfundoi me “Success. No rows returned”.
- Verifikimi pas migration-it: kolona user_id ekziston dhe RLS është aktive. Ka 2 rreshta J5, të dy me user_id NULL. anon ka SELECT/INSERT/UPDATE/DELETE=false; authenticated ka SELECT/INSERT=true dhe UPDATE/DELETE=false; sequence USAGE është false për anon dhe true për authenticated.
- TypeScript: node_modules/.bin/tsc.cmd --noEmit përfundoi pa gabime pas ndryshimeve të J6.
- Politikat e check-in-eve janë vetëm SELECT dhe INSERT për authenticated; të dyja kufizohen me auth.uid() = user_id. Nuk ka anon, UPDATE ose DELETE policy.

### Çfarë mbetet për J6

1. Në dy telefona, kyçu ose krijo dy llogari të ndryshme. Ruaj një stërvitje nga secili dhe kontrollo që çdo llogari sheh vetëm check-in-et e veta.
2. Bëj screenshot nga telefoni që tregon aplikacionin me llogarinë aktive dhe progresin; dorëzo linkun e GitHub-it dhe screenshot-in veçmas për secilin anëtar.
3. Kryej check-off-in në klasë pa AI. Ai demonstrim nuk mund të shënohet i përfunduar nga repo-ja ose nga verifikimi automatik.
