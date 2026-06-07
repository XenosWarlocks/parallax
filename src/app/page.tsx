import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Shield,
  Sparkles,
  UserPlus,
  Rss,
  ArrowRight,
  CheckCircle2,
  Zap,
  Database,
  Globe,
  Briefcase,
  Layers,
  TrendingUp,
  Lock,
  FileText,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  const features = [
    {
      icon: UserPlus,
      title: 'Multimodal Photo Lead Scan',
      description: 'Snap photos of business cards, badges, or banners. Gemini 2.5 extracts complete structured contact details in seconds.',
    },
    {
      icon: Zap,
      title: 'Real-time Deduplication',
      description: 'Automatically flags matched emails or phone numbers. Choose to merge new info into existing pipelines or save new records.',
    },
    {
      icon: Database,
      title: 'Google Sheets Integration',
      description: 'Every confirmed lead automatically appends to your Google Sheet in real-time, matching columns for date, event, and notes.',
    },
    {
      icon: Rss,
      title: 'AI‑Curated Tech News Hub',
      description: 'Aggregates news from OpenAI, Anthropic, TechCrunch, and more. Gemini 2.5 ranks articles by business partnerships relevance.',
    },
    {
      icon: FileText,
      title: 'LinkedIn Thought Leadership',
      description: 'Convert news stories into highly engaging LinkedIn drafts containing hooks, business impacts, and conversation-starting questions.',
    },
    {
      icon: Lock,
      title: 'Enterprise-grade RLS Security',
      description: 'Your leads and pipelines are strictly secured. Row Level Security policies ensure you only access your own database records.',
    },
  ]

  const stats = [
    { value: '12,400+', label: 'Leads Captured',   icon: UserPlus  },
    { value: '48,000+', label: 'Articles Scored',   icon: Rss       },
    { value: '3,200+',  label: 'LinkedIn Drafts',   icon: Sparkles  },
    { value: '180+',    label: 'Events Covered',    icon: Briefcase },
  ]

  const techStack = [
    'Next.js 16 App Router',
    'Google Gemini 2.5 Flash',
    'Supabase Auth & DB',
    'Google Sheets API',
    'Tailwind CSS v4',
    'Row Level Security',
    'TypeScript',
    'RSS Feed Parser',
  ]

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden font-sans select-none">

      {/* ─── ANIMATED BACKGROUND ORBS ─── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-[-15%] left-[-12%] w-[650px] h-[650px] bg-indigo-600/10 rounded-full blur-[130px] animate-float-slow" />
        <div className="absolute bottom-[5%] right-[-15%] w-[750px] h-[750px] bg-purple-600/10 rounded-full blur-[130px] animate-float-medium" />
        <div className="absolute top-[40%] left-[30%] w-[450px] h-[450px] bg-cyan-600/5 rounded-full blur-[100px] animate-float-fast" />
      </div>

      {/* ─── HEADER ─── */}
      <header className="fixed top-0 left-0 w-full z-50 border-b border-slate-900/80 bg-slate-950/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-[72px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/25 rounded-xl text-indigo-400">
              <Shield className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <span className="font-bold text-slate-100 tracking-wide text-base block">Event Intelligence</span>
              <span className="text-[10px] text-indigo-400 font-semibold tracking-[0.2em] uppercase block mt-0.5">Hub</span>
            </div>
          </div>
          <Link
            href="/login"
            className="px-5 py-2.5 bg-slate-900/80 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 rounded-2xl text-sm font-semibold transition-all duration-200"
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* ─── HERO ─── */}
      <section className="relative max-w-7xl mx-auto px-6 pt-40 pb-20 text-center space-y-8 z-10">

        {/* Animated shimmer badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 badge-shimmer border border-indigo-500/25 rounded-full text-indigo-300 text-xs font-semibold animate-fade-up">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Powered by Gemini 2.5 Flash</span>
        </div>

        {/* Headline */}
        <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight leading-[1.05] max-w-5xl mx-auto animate-fade-up-d1">
          Supercharge Your Event Networking with{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-violet-300 to-purple-400">
            Generative&nbsp;AI
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed animate-fade-up-d2">
          Extract leads instantly from event card photos, prevent pipeline duplicates, sync to Google Sheets, and curate ranked tech news for LinkedIn.
        </p>

        {/* CTAs */}
        <div className="flex flex-wrap gap-4 justify-center pt-2 animate-fade-up-d3">
          <Link
            href="/login"
            className="group flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-bold transition-all duration-200 shadow-lg shadow-indigo-600/30 hover:shadow-indigo-500/40 hover:scale-[1.02] cursor-pointer"
          >
            <span>Start Capturing Leads</span>
            <ArrowRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
          <a
            href="#features"
            className="px-8 py-4 bg-slate-900/80 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 rounded-2xl font-bold transition-all duration-200 cursor-pointer"
          >
            Explore Features
          </a>
        </div>

        {/* Hero Mockup */}
        <div className="pt-14 max-w-5xl mx-auto animate-fade-up-d4">
          <div
            className="glass-panel-glow rounded-3xl p-3 md:p-5"
            style={{ boxShadow: '0 0 80px -20px rgba(99,102,241,0.3), 0 25px 60px -20px rgba(0,0,0,0.7)' }}
          >
            {/* Window chrome */}
            <div className="flex gap-1.5 px-2 pb-3">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
            </div>

            <div className="rounded-2xl border border-slate-900/80 bg-slate-950/60 p-5 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-5">

              {/* Step 1 — Upload */}
              <div className="p-5 bg-slate-900/40 border border-slate-800/50 rounded-2xl space-y-4">
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg tracking-wide">
                  Step 1 · Upload
                </span>
                <div className="aspect-[1.58] border-2 border-dashed border-slate-800 bg-slate-950/50 rounded-xl flex flex-col items-center justify-center text-slate-500 gap-2">
                  <Briefcase className="w-7 h-7 text-indigo-500/40" />
                  <span className="text-[10px]">Tap to upload business card</span>
                </div>
              </div>

              {/* Step 2 — AI Extract with scan line animation */}
              <div className="p-5 bg-slate-900/40 border border-slate-800/50 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-lg tracking-wide">
                    Step 2 · AI Extract
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-violet-400/70 animate-pulse" />
                </div>
                <div className="scan-container rounded-xl bg-slate-950/50 border border-slate-800/60 p-4 space-y-2.5 min-h-[80px]">
                  <div className="scan-line" />
                  <div className="h-3 bg-indigo-500/15 rounded-full w-3/4" />
                  <div className="h-2.5 bg-slate-800 rounded-full w-1/2" />
                  <div className="h-2.5 bg-slate-800 rounded-full w-5/6" />
                  <div className="h-2.5 bg-slate-800 rounded-full w-2/3" />
                </div>
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl text-[10px] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Duplicate flagged — email match</span>
                </div>
              </div>

              {/* Step 3 — Sync */}
              <div className="p-5 bg-slate-900/40 border border-slate-800/50 rounded-2xl space-y-4">
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg tracking-wide">
                  Step 3 · Sync
                </span>
                <div className="space-y-2.5">
                  {[
                    'Saved to Supabase CRM',
                    'Synced to Google Sheets Row #12',
                    'LinkedIn Draft generated',
                  ].map((label) => (
                    <div key={label} className="flex items-center gap-2 text-[10px] text-slate-400">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{label}</span>
                    </div>
                  ))}
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full w-[85%]" />
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* ─── STATS BAR ─── */}
      <section className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ value, label, icon: Icon }) => (
            <div
              key={label}
              className="stat-card glass-panel rounded-2xl p-5 md:p-6 border border-slate-800/60 text-center space-y-3"
            >
              <div className="mx-auto p-2.5 bg-indigo-500/10 border border-indigo-500/15 rounded-xl text-indigo-400 inline-flex">
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-3xl md:text-4xl font-extrabold text-slate-100 tracking-tight leading-none">{value}</p>
              <p className="text-xs text-slate-400 font-medium">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20 border-t border-slate-900/80 space-y-14 relative z-10">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-xs font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Platform Features</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Everything You Need to Close Alliances</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            Eliminate friction in event BD pipelines. Let Gemini 2.5 handle extraction, scoring, and writing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon
            return (
              <div
                key={idx}
                className="glass-panel glass-card-hover feature-card-anim rounded-3xl p-7 border border-slate-800/60 space-y-4"
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl inline-flex">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-100 leading-snug">{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feat.description}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ─── TECH STACK MARQUEE ─── */}
      <section className="py-12 border-t border-slate-900/80 relative z-10">
        <p className="text-center text-[11px] font-bold text-slate-500 uppercase tracking-[0.25em] flex items-center justify-center gap-2 mb-8">
          <Layers className="w-3.5 h-3.5" />
          <span>Core Technology Stack</span>
        </p>
        <div className="marquee-outer">
          <div className="marquee-track">
            {[...techStack, ...techStack].map((tech, i) => (
              <span
                key={i}
                className="shrink-0 mx-3 px-5 py-2.5 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 bg-slate-900/50"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="max-w-4xl mx-auto px-6 py-24 relative z-10">
        <div className="rotating-border-wrapper">
          <div className="rotating-border-spin" />
          <div className="relative rounded-[27px] bg-slate-950 px-8 py-14 md:px-16 md:py-20 space-y-6 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Free to get started</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ready to Transform Your Sales Pipeline?
            </h2>
            <p className="text-slate-400 text-sm max-w-lg mx-auto leading-relaxed">
              Log in with your email or connect via Google OAuth to capture leads and curate industry-scored content feeds.
            </p>
            <div className="flex justify-center pt-2">
              <Link
                href="/login"
                className="group flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-bold transition-all duration-200 shadow-lg shadow-indigo-600/30 hover:shadow-indigo-500/40 hover:scale-[1.02] cursor-pointer"
              >
                <span>Get Started Now</span>
                <ArrowRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="border-t border-slate-900/80 py-10 relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p>© 2026 Event Intelligence Hub. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-indigo-500/60" />
            <span>Built for Sales &amp; Partnerships Leaders</span>
          </p>
        </div>
      </footer>

    </div>
  )
}
