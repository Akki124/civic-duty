import {
  ArrowRight,
  Brain,
  CheckCircle2,
  CopyCheck,
  Flame,
  Globe2,
  Image as ImageIcon,
  LayoutDashboard,
  Mic,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { AnalyticsResponse, PortalTab } from '../types';

interface LandingOverviewProps {
  analytics: AnalyticsResponse | null;
  onNavigate: (tab: PortalTab) => void;
  t: Translations;
}

export function LandingOverview({ analytics, onNavigate, t }: LandingOverviewProps) {
  const summary = analytics?.summary;

  const capabilities = [
    {
      icon: Brain,
      title: 'AI Classification & Summary',
      desc: 'Automatically categorizes issues and generates concise official summaries.',
    },
    {
      icon: ImageIcon,
      title: 'Image Issue Identification',
      desc: 'Analyzes uploaded site photos to verify severity and surface conditions.',
    },
    {
      icon: Globe2,
      title: 'Marathi, Hindi & English',
      desc: 'Accepts complaints in regional languages with instant AI English translation.',
    },
    {
      icon: Mic,
      title: 'Voice-Enabled Reporting',
      desc: 'Citizens can speak complaints hands-free using native regional speech input.',
    },
    {
      icon: CopyCheck,
      title: 'Duplicate Detection',
      desc: 'Detects nearby recurring complaints via geo-proximity and semantic similarity.',
    },
    {
      icon: Sparkles,
      title: 'Smart Dept & Priority Routing',
      desc: 'Recommends urgency level and exact municipal department automatically.',
    },
    {
      icon: CheckCircle2,
      title: 'Before & After Verification',
      desc: 'AI compares pre- and post-resolution photos to verify genuine repair quality.',
    },
    {
      icon: Flame,
      title: 'Civic Issue Heatmaps',
      desc: 'Pinpoints high-density ward hotspots and recurring infrastructure failures.',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 px-6 py-12 text-white shadow-xl sm:px-10">
        <div className="civic-grid-bg pointer-events-none absolute inset-0 opacity-20" />
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.heroBadge}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            {t.heroTitle}
          </h1>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">{t.heroSubtitle}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('citizen')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-blue-400"
            >
              <Users className="h-4 w-4" />
              <span>{t.reportIssueBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>{t.openAdminBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('officer')}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <UserCheck className="h-4 w-4" />
              <span>{t.openOfficerBtn}</span>
            </button>
          </div>
        </div>

        {/* Live Metrics Bar */}
        <div className="relative z-10 mt-10 grid grid-cols-2 gap-3 border-t border-white/10 pt-6 sm:grid-cols-4">
          <div className="rounded-xl bg-white/5 p-3.5">
            <p className="text-xs text-slate-300">Total Complaints</p>
            <p className="mt-1 text-2xl font-bold">{summary?.total ?? '—'}</p>
          </div>
          <div className="rounded-xl bg-white/5 p-3.5">
            <p className="text-xs text-slate-300">Active / Open</p>
            <p className="mt-1 text-2xl font-bold text-amber-300">{summary?.open ?? '—'}</p>
          </div>
          <div className="rounded-xl bg-white/5 p-3.5">
            <p className="text-xs text-slate-300">Verified Resolved</p>
            <p className="mt-1 text-2xl font-bold text-emerald-300">{summary?.resolved ?? '—'}</p>
          </div>
          <div className="rounded-xl bg-white/5 p-3.5">
            <p className="text-xs text-slate-300">Avg Resolution Time</p>
            <p className="mt-1 text-2xl font-bold text-sky-300">
              {summary ? `${summary.avgResolutionHours}h` : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Three Portals Cards */}
      <section className="grid gap-5 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{t.navCitizen}</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Register potholes, garbage, water leaks, or streetlight outages via text, photo, or voice and track live resolution.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('citizen')}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Enter Citizen Portal <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{t.navAdmin}</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Monitor priorities, accept AI department routing, cluster duplicate tickets, and explore live civic heatmaps.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Open Admin Dashboard <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{t.navOfficer}</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Inspect assigned field complaints, log work progress, upload completion photos, and verify fixes with Gemini AI.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('officer')}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Open Officer Portal <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* AI Capabilities Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Key AI Capabilities</h2>
            <p className="text-sm text-slate-600">
              End-to-end municipal intelligence from citizen intake to verified field resolution.
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-blue-600">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
