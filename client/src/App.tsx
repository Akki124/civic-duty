import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { TRANSLATIONS } from './i18n/translations';
import { AdminDashboard } from './portals/AdminDashboard';
import { CitizenPortal } from './portals/CitizenPortal';
import { LandingOverview } from './portals/LandingOverview';
import { OfficerPortal } from './portals/OfficerPortal';
import { api } from './services/api';
import type { AnalyticsResponse, ComplaintRecord, Language, PortalTab } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [language, setLanguage] = useState<Language>('en');
  const [aiMode, setAiMode] = useState<'gemini' | 'local-fallback'>('local-fallback');
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [healthRes, complaintsRes, analyticsRes] = await Promise.all([
        api.getHealth(),
        api.getComplaints(),
        api.getAnalytics(),
      ]);
      setAiMode(healthRes.aiMode);
      setComplaints(complaintsRes.complaints);
      setAnalytics(analyticsRes);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} — ensure the Civic Duty backend server is running on port 4000.`
          : 'Unable to reach Civic Duty API.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const t = TRANSLATIONS[language];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        language={language}
        onChangeLanguage={setLanguage}
        aiMode={aiMode}
        t={t}
      />

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white hover:bg-red-600"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm font-medium text-slate-500">
            Loading Civic Duty platform...
          </div>
        ) : activeTab === 'overview' ? (
          <LandingOverview analytics={analytics} onNavigate={setActiveTab} t={t} />
        ) : activeTab === 'citizen' ? (
          <CitizenPortal
            complaints={complaints}
            language={language}
            t={t}
            onRefresh={loadData}
          />
        ) : activeTab === 'admin' ? (
          <AdminDashboard
            complaints={complaints}
            analytics={analytics}
            t={t}
            onRefresh={loadData}
          />
        ) : (
          <OfficerPortal complaints={complaints} t={t} onRefresh={loadData} />
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        Civic Duty – Smart AI Complaint Assistant • Your Voice, Your City, Your Change.
      </footer>
    </div>
  );
}

export default App;
