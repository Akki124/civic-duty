import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MapPin,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BeforeAfterCompare } from '../components/BeforeAfterCompare';
import { PriorityBadge, StatusBadge, VerificationBadge } from '../components/StatusBadge';
import type { Translations } from '../i18n/translations';
import { api } from '../services/api';
import {
  DEPARTMENTS,
  type ComplaintRecord,
  type ComplaintStatus,
} from '../types';

interface OfficerPortalProps {
  complaints: ComplaintRecord[];
  t: Translations;
  onRefresh: () => Promise<void>;
}

const PRIORITY_RANK: Record<string, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function makeSampleAfterDataUrl(category: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
    <rect width="640" height="400" fill="#334155"/>
    <rect y="250" width="640" height="150" fill="#475569"/>
    <path d="M0 245 L640 245" stroke="#eab308" stroke-width="6" stroke-dasharray="28 18"/>
    <rect x="190" y="268" width="260" height="72" rx="16" fill="#1e293b" stroke="#22c55e" stroke-width="3"/>
    <rect x="20" y="20" width="320" height="38" rx="8" fill="#16a34a"/>
    <text x="34" y="45" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">AFTER: ${category} Fixed</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function OfficerPortal({ complaints, t, onRefresh }: OfficerPortalProps) {
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('In Progress');
  const [officerNotes, setOfficerNotes] = useState('');
  const [afterImageDataUrl, setAfterImageDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const queue = complaints
    .filter((c) => c.status !== 'Duplicate Linked')
    .filter((c) => {
      const effectiveDept = c.assignedDepartment || c.recommendedDepartment;
      if (deptFilter !== 'All' && effectiveDept !== deptFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      return true;
    })
    .sort((a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9));

  const selected = queue.find((c) => c.id === selectedId) || queue[0] || null;

  useEffect(() => {
    if (selected) {
      setNextStatus(selected.status === 'Submitted' ? 'Assigned' : selected.status);
      setOfficerNotes(selected.officerNotes || '');
      setAfterImageDataUrl(null);
    }
  }, [selected?.id]);

  const handleAfterFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAfterImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (targetStatus: ComplaintStatus) => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.officerUpdate(selected.id, {
        status: targetStatus,
        officerNotes,
        afterImageDataUrl,
      });
      setAfterImageDataUrl(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleRerunVerify = async () => {
    if (!selected) return;
    setVerifying(true);
    try {
      await api.verifyComplaint(selected.id);
      await onRefresh();
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.officerTitle}</h1>
          <p className="text-sm text-slate-600">{t.officerSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Submitted">Unassigned (Submitted)</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Workqueue List */}
        <div className="space-y-3 lg:col-span-5">
          {queue.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No tickets match this department/status filter.
            </div>
          ) : (
            queue.map((c) => {
              const active = selected?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">{c.id}</span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{c.aiSummary}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.address} • {c.ward}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{c.assignedDepartment || `AI: ${c.recommendedDepartment}`}</span>
                    <VerificationBadge status={c.verificationStatus} score={c.verificationScore} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Ticket Field Workspace */}
        <div className="lg:col-span-7">
          {selected ? (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                      {selected.id}
                    </span>
                    <PriorityBadge priority={selected.priority} />
                    <StatusBadge status={selected.status} />
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900">{selected.aiSummary}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-rose-500" />
                    {selected.address}, {selected.ward} ({selected.lat}, {selected.lng})
                  </p>
                </div>
              </div>

              {/* Citizen Context */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <span className="font-semibold text-slate-500">Original Report:</span>
                  <p className="mt-1 text-slate-800">{selected.originalText}</p>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-xs">
                  <span className="flex items-center gap-1 font-semibold text-indigo-700">
                    <Sparkles className="h-3 w-3" /> English Translation & AI Notes:
                  </span>
                  <p className="mt-1 text-slate-800">{selected.translatedText}</p>
                </div>
              </div>

              {/* Officer Progress Form */}
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Wrench className="h-4 w-4 text-blue-600" />
                  Field Resolution Update
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Ticket Progress Status
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Assigned">Assigned</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Upload After-Resolution Evidence Photo
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        <Camera className="h-4 w-4 text-emerald-600" />
                        <span>{afterImageDataUrl ? 'Photo Ready ✓' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAfterFile}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setAfterImageDataUrl(makeSampleAfterDataUrl(selected.category))}
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Use Sample Repair Photo
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Officer Field Notes
                  </label>
                  <textarea
                    rows={3}
                    value={officerNotes}
                    onChange={(e) => setOfficerNotes(e.target.value)}
                    placeholder="Describe repair work completed, materials used, and site verification..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(nextStatus)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}
                    <span>{t.saveProgressBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave('Resolved')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    <span>{t.markResolvedBtn}</span>
                  </button>
                </div>
              </div>

              {/* Before / After AI Verification Viewer */}
              <BeforeAfterCompare
                beforeUrl={selected.beforeImageUrl}
                afterUrl={afterImageDataUrl || selected.afterImageUrl}
                verificationStatus={selected.verificationStatus}
                verificationScore={selected.verificationScore}
                verificationSummary={selected.verificationSummary}
                onRerunVerify={handleRerunVerify}
                verifying={verifying}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Select a ticket from the queue to update progress and verify resolution.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
