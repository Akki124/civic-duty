import {
  AlertOctagon,
  BarChart3,
  Building2,
  CheckCircle2,
  CopyCheck,
  Flame,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import { ComplaintDetailModal } from '../components/ComplaintDetailModal';
import { HeatmapCanvas } from '../components/HeatmapCanvas';
import { PriorityBadge, StatusBadge, VerificationBadge } from '../components/StatusBadge';
import type { Translations } from '../i18n/translations';
import { api } from '../services/api';
import {
  DEPARTMENTS,
  type AnalyticsResponse,
  type ComplaintRecord,
  type DepartmentName,
  type PriorityLevel,
} from '../types';

interface AdminDashboardProps {
  complaints: ComplaintRecord[];
  analytics: AnalyticsResponse | null;
  t: Translations;
  onRefresh: () => Promise<void>;
}

export function AdminDashboard({
  complaints,
  analytics,
  t,
  onRefresh,
}: AdminDashboardProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [wardFilter, setWardFilter] = useState('All');

  const [editing, setEditing] = useState<ComplaintRecord | null>(null);
  const [assignDept, setAssignDept] = useState<DepartmentName>('Public Works (PWD)');
  const [assignOfficer, setAssignOfficer] = useState('');
  const [assignPriority, setAssignPriority] = useState<PriorityLevel>('High');
  const [saving, setSaving] = useState(false);

  const [modalComplaint, setModalComplaint] = useState<ComplaintRecord | null>(null);

  const openManage = (c: ComplaintRecord) => {
    const dept = c.assignedDepartment || c.recommendedDepartment;
    const defaultOfficer = DEPARTMENTS.find((d) => d.name === dept)?.leadOfficer || '';
    setEditing(c);
    setAssignDept(dept);
    setAssignOfficer(c.assignedOfficer || defaultOfficer);
    setAssignPriority(c.priority);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.assignComplaint(editing.id, {
        assignedDepartment: assignDept,
        assignedOfficer: assignOfficer,
        priority: assignPriority,
        status: 'Assigned',
      });
      setEditing(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleLinkDuplicate = async (c: ComplaintRecord) => {
    if (!c.duplicateOfId) return;
    setSaving(true);
    try {
      await api.assignComplaint(c.id, { duplicateOfId: c.duplicateOfId });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const filtered = complaints.filter((c) => {
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && c.priority !== priorityFilter) return false;
    if (wardFilter !== 'All' && c.ward !== wardFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.id.toLowerCase().includes(q) ||
      c.aiSummary.toLowerCase().includes(q) ||
      c.ward.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  const summary = analytics?.summary;
  const maxCategoryCount = Math.max(1, ...Object.values(analytics?.byCategory || { a: 1 }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.adminTitle}</h1>
        <p className="text-sm text-slate-600">{t.adminSub}</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Total Tickets</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{summary?.total ?? complaints.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Open Queue</p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-600">{summary?.open ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-red-100 bg-red-50/50 p-4 shadow-2xs">
          <p className="flex items-center gap-1 text-xs text-red-700">
            <AlertOctagon className="h-3.5 w-3.5" /> Critical / High
          </p>
          <p className="mt-1 text-2xl font-extrabold text-red-700">{summary?.criticalOrHigh ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-2xs">
          <p className="flex items-center gap-1 text-xs text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">{summary?.resolved ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 shadow-2xs">
          <p className="flex items-center gap-1 text-xs text-amber-800">
            <CopyCheck className="h-3.5 w-3.5" /> Duplicates Flagged
          </p>
          <p className="mt-1 text-2xl font-extrabold text-amber-700">{summary?.duplicatesFlagged ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Avg Resolution</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{summary?.avgResolutionHours ?? 0}h</p>
        </div>
      </div>

      {/* Heatmap + Recurring Ward Hotspots & Category Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-rose-600" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Location-Based Civic Issue Heatmap
                </h2>
                <p className="text-xs text-slate-500">
                  Click any hotspot pin to inspect complaint evidence & timeline
                </p>
              </div>
            </div>
          </div>
          <HeatmapCanvas
            points={analytics?.heatmapPoints || []}
            onSelectComplaint={(id) => {
              const found = complaints.find((c) => c.id === id);
              if (found) setModalComplaint(found);
            }}
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          {/* Ward Hotspots */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Flame className="h-4 w-4 text-amber-600" />
              Recurring Ward Hotspots
            </h2>
            <div className="space-y-2">
              {(analytics?.hotspots || []).slice(0, 5).map((h) => (
                <button
                  key={h.ward}
                  type="button"
                  onClick={() => setWardFilter((prev) => (prev === h.ward ? 'All' : h.ward))}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                    wardFilter === h.ward
                      ? 'border-blue-400 bg-blue-50'
                      : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-slate-900">{h.ward}</p>
                    <p className="text-[11px] text-slate-500">Top issue: {h.topCategory}</p>
                  </div>
                  <div className="text-right">
                    <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                      {h.total} reports
                    </span>
                    <p className="mt-0.5 text-[10px] text-red-600">{h.critical} high/critical</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              Issues by AI Category
            </h2>
            <div className="space-y-2.5">
              {Object.entries(analytics?.byCategory || {}).map(([cat, count]) => (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{cat}</span>
                    <span className="font-bold text-slate-900">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Assign / Override Drawer */}
      {editing && (
        <form
          onSubmit={handleAssignSubmit}
          className="rounded-2xl border-2 border-indigo-300 bg-indigo-50/70 p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold text-indigo-700">{editing.id}</span>
              <h3 className="text-sm font-bold text-slate-900">{editing.aiSummary}</h3>
              <p className="text-xs text-slate-600">
                AI Recommendation: <strong>{editing.recommendedDepartment}</strong> ({editing.priority} priority)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Department</label>
              <select
                value={assignDept}
                onChange={(e) => {
                  const dept = e.target.value as DepartmentName;
                  setAssignDept(dept);
                  const officer = DEPARTMENTS.find((d) => d.name === dept)?.leadOfficer || '';
                  setAssignOfficer(officer);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Assigned Officer</label>
              <input
                type="text"
                value={assignOfficer}
                onChange={(e) => setAssignOfficer(e.target.value)}
                placeholder="Officer name"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Priority Level</label>
              <select
                value={assignPriority}
                onChange={(e) => setAssignPriority(e.target.value as PriorityLevel)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                {saving ? 'Dispatching...' : 'Assign & Dispatch'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Complaints Management Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ID, ward, street, or AI summary..."
              className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Duplicate Linked">Duplicate Linked</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="All">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            {wardFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setWardFilter('All')}
                className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
              >
                {wardFilter} ✕
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">AI Summary & Location</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Department / Officer</th>
                <th className="px-4 py-3">Status & Verification</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 align-top">
                    <span className="font-mono font-bold text-slate-900">{c.id}</span>
                    <p className="mt-0.5 text-[11px] text-slate-500">{c.category}</p>
                    {c.duplicateOfId && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        <CopyCheck className="h-3 w-3" /> Dup of {c.duplicateOfId}
                      </span>
                    )}
                  </td>
                  <td className="max-w-sm px-4 py-3 align-top">
                    <p className="font-semibold text-slate-900">{c.aiSummary}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {c.address} • {c.ward}
                    </p>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td className="px-4 py-3 align-top">
                    {c.assignedDepartment ? (
                      <div>
                        <p className="flex items-center gap-1 font-semibold text-slate-800">
                          <Building2 className="h-3.5 w-3.5 text-indigo-600" />
                          {c.assignedDepartment}
                        </p>
                        <p className="text-[11px] text-slate-500">{c.assignedOfficer || 'Unassigned'}</p>
                      </div>
                    ) : (
                      <p className="flex items-center gap-1 text-indigo-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>AI: {c.recommendedDepartment}</span>
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={c.status} />
                      <VerificationBadge status={c.verificationStatus} score={c.verificationScore} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right align-top">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openManage(c)}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        Assign
                      </button>
                      {c.duplicateOfId && c.status !== 'Duplicate Linked' && (
                        <button
                          type="button"
                          onClick={() => handleLinkDuplicate(c)}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          Merge Dup
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setModalComplaint(c)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Inspect
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ComplaintDetailModal
        complaint={modalComplaint}
        onClose={() => setModalComplaint(null)}
        onRerunVerify={async (id) => {
          const res = await api.verifyComplaint(id);
          setModalComplaint(res.complaint);
          await onRefresh();
        }}
      />
    </div>
  );
}
