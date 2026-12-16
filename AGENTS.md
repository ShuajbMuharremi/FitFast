# FitFast — project context

## Product

FitFast is a mobile app for athletes and people who want to stay healthy. It focuses on explosive power, speed, and injury prevention through clear workout and recovery guidance.

The team notes in `BISEDAT.md` point to a few user needs: athletes often rely on unstructured videos, coaches spend time building plans manually, and people returning to exercise need safe routines and recovery guidance. Treat these notes as the team's research record; do not invent additional interviews or findings.

## Main flow and MVP

The intended flow in `HARTA.md` has four screens:

1. Dashboard: choose vertical jump, speed, or recovery.
2. Workout: view plyometric exercises and technique.
3. Progress: track performance measures.
4. Recovery: follow mobility and joint-care routines.

The MVP includes basic explosiveness programs, exercise guidance, and mobility routines. Sensor integrations, advanced AI statistics, and video calls with coaches are out of scope for now.

## App and data

- The app uses Expo, React Native, and TypeScript. Keep the existing Albanian interface language.
- `public.workout_programs` contains the program catalogue. Its current columns are `id`, `title`, `focus`, `duration_minutes`, `level`, `description`, and `sort_order`.
- public.workout_checkins stores phone-created records; J6 adds a nullable user_id owner through supabase/migrations/20261216_j6_user_owned_workout_checkins.sql. Legacy J5 rows remain unowned and hidden from app accounts.
- Keep Supabase URL and publishable key in the local `.env` file. Never commit `.env` or use a service-role key in the mobile app.
- Keep row-level security enabled. Require Supabase Auth for workout check-ins. Grant authenticated users SELECT and INSERT only where auth.uid() = user_id; keep anon, cross-user reads, UPDATE, and DELETE blocked.

## Working guidelines

- Read `EKIPI.md`, `BISEDAT.md`, and `HARTA.md` before changing product behavior.
- Preserve existing program rows and avoid destructive schema changes.
- Explain schema changes and keep them in versioned migrations.
- Do not claim a mission is complete until it has been demonstrated on a phone and, where relevant, verified in Supabase.
