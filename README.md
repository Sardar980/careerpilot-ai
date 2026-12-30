# CAREERPILOT AI

**CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS**

A complete, production-ready AI career intelligence platform featuring private CV management & ATS scoring, live multi-provider job discovery, transparent compatibility matching, AI career coaching, recruiter outreach tools, and a full Kanban/Table application tracker.

## Architecture & Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide React, Recharts, TanStack Query, React Router v7, React Hook Form + Zod, Sonner
- **Backend & Security:** Supabase Auth, PostgreSQL with Row Level Security (`cp_*` isolated schema), private per-user Supabase Storage (`cp-resumes` bucket with signed URLs), Vercel Serverless Functions (`/api/*`)
- **Document Processing:** Client-side PDF (`pdfjs-dist`) & DOCX (`mammoth`) text extraction + structured CV parsing + downloadable ATS PDF generator (`jspdf`)
- **Live Job Providers:** Modular provider-adapter architecture (`api/_lib/jobProviders.ts`) aggregating live jobs from **Remotive**, **Arbeitnow**, and **Jobicy** with zero API keys, plus optional server-side adapters for **Adzuna** and **JSearch (RapidAPI)**
- **AI Career Assistant:** Server-side `/api/ai/assist` supporting **OpenAI**, **Google Gemini**, **Anthropic**, or **OpenRouter** via server-only environment variables, plus a transparent grounded built-in Career Intelligence Engine when no external LLM key is configured
- **Mobile & Android:** Installable PWA (`vite-plugin-pwa`) + Capacitor Android project configured for modern Android SDKs (minSdk 26 / Android 8.0+, targetSdk 35/36)

## Local Development

```bash
npm install
cp .env.example .env.local
# Populate VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local
npm run dev
```

## Database Migration

Apply `supabase/migrations/20261230000001_careerpilot_schema.sql` to your Supabase PostgreSQL database. It provisions:
- 10 tables (`cp_profiles`, `cp_resumes`, `cp_jobs`, `cp_saved_jobs`, `cp_applications`, `cp_cover_letters`, `cp_notifications`, `cp_saved_searches`, `cp_user_preferences`, `cp_activity_logs`)
- Optimized RLS policies (`(select auth.uid()) = user_id`) and foreign-key indexes
- Automatic profile/preferences bootstrap trigger (`cp_private.handle_new_user`)
- Private `cp-resumes` storage bucket with strict per-user folder policies

## Scripts

- `npm run dev` — Start development server
- `npm run build` — TypeScript check + production Vite build
- `npm run typecheck` — Strict TypeScript check
- `npm run lint` — ESLint verification
- `npm run test` — Run Vitest test suite
- `npm run cap:sync` — Build web bundle and sync into Capacitor Android project
- `npm run android:build` — Build debug Android APK via Gradle
