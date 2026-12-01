import { Building2, Globe, LayoutDashboard, ShieldCheck, Sparkles, UserCheck, Users } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { Language, PortalTab } from '../types';

interface NavbarProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  aiMode: 'gemini' | 'local-fallback';
  t: Translations;
}

export function Navbar({
  activeTab,
  onSelectTab,
  language,
  onChangeLanguage,
  aiMode,
  t,
}: NavbarProps) {
  const navItems: Array<{ id: PortalTab; label: string; icon: typeof Building2 }> = [
    { id: 'overview', label: t.navOverview, icon: Building2 },
    { id: 'citizen', label: t.navCitizen, icon: Users },
    { id: 'admin', label: t.navAdmin, icon: LayoutDashboard },
    { id: 'officer', label: t.navOfficer, icon: UserCheck },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-slate-900">{t.appTitle}</span>
              <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 sm:inline-block">
                Smart AI
              </span>
            </div>
            <p className="text-[11px] text-slate-500">{t.tagline}</p>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            title={
              aiMode === 'gemini'
                ? 'Connected to Google Gemini API'
                : 'Running built-in Multilingual Local AI Engine (add GEMINI_API_KEY in .env for cloud Gemini)'
            }
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium lg:flex ${
              aiMode === 'gemini'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-indigo-200 bg-indigo-50 text-indigo-700'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{aiMode === 'gemini' ? 'Gemini AI Live' : 'Local AI Ready'}</span>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            {(['en', 'hi', 'mr'] as Language[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeLanguage(lang)}
                className={`rounded px-1.5 py-0.5 text-xs font-semibold transition ${
                  language === lang
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {lang === 'en' ? 'EN' : lang === 'hi' ? 'हिं' : 'मर'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
