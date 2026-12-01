import { Building2, Clock, CopyCheck, Globe, MapPin, Sparkles, User, X } from 'lucide-react';
import type { ComplaintRecord } from '../types';
import { BeforeAfterCompare } from './BeforeAfterCompare';
import { PriorityBadge, StatusBadge } from './StatusBadge';

interface ComplaintDetailModalProps {
  complaint: ComplaintRecord | null;
  onClose: () => void;
  onRerunVerify?: (id: string) => void;
  verifying?: boolean;
}

export function ComplaintDetailModal({
  complaint,
  onClose,
  onRerunVerify,
  verifying,
}: ComplaintDetailModalProps) {
  if (!complaint) return null;

  const langLabel =
    complaint.language === 'mr' ? 'Marathi' : complaint.language === 'hi' ? 'Hindi' : 'English';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                {complaint.id}
              </span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                {complaint.category}
              </span>
            </div>
            <h3 className="mt-2 text-base font-bold text-slate-900">{complaint.aiSummary}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Metadata Grid */}
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <div className="flex items-center gap-2 text-slate-700">
              <User className="h-4 w-4 text-slate-400" />
              <span>
                <strong>Citizen:</strong> {complaint.citizenName} ({complaint.citizenPhone})
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <MapPin className="h-4 w-4 text-slate-400" />
              <span>
                <strong>Location:</strong> {complaint.address}, {complaint.ward}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Building2 className="h-4 w-4 text-slate-400" />
              <span>
                <strong>Department:</strong>{' '}
                {complaint.assignedDepartment || `${complaint.recommendedDepartment} (AI Suggested)`}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Globe className="h-4 w-4 text-slate-400" />
              <span>
                <strong>Language:</strong> {langLabel} • <strong>Officer:</strong>{' '}
                {complaint.assignedOfficer || 'Pending assignment'}
              </span>
            </div>
          </div>

          {/* Original + Translated Text */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Original Citizen Input ({langLabel})
              </p>
              <p className="mt-1.5 text-sm text-slate-800">{complaint.originalText}</p>
            </div>
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
              <p className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-indigo-700 uppercase">
                <Sparkles className="h-3 w-3" /> AI Translation & Priority Rationale
              </p>
              <p className="mt-1.5 text-sm text-slate-800">{complaint.translatedText}</p>
              <p className="mt-2 text-xs text-indigo-800">
                <strong>Priority reason:</strong> {complaint.priorityReason}
              </p>
            </div>
          </div>

          {complaint.aiImageObservation && (
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs text-blue-900">
              <strong>AI Photo Observation:</strong> {complaint.aiImageObservation}
            </div>
          )}

          {complaint.duplicateOfId && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <CopyCheck className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Linked / flagged as potential duplicate of <strong>{complaint.duplicateOfId}</strong>
                {complaint.duplicateConfidence ? ` (${complaint.duplicateConfidence}% similarity)` : ''}.
              </span>
            </div>
          )}

          {/* Before / After Comparison */}
          <BeforeAfterCompare
            beforeUrl={complaint.beforeImageUrl}
            afterUrl={complaint.afterImageUrl}
            verificationStatus={complaint.verificationStatus}
            verificationScore={complaint.verificationScore}
            verificationSummary={complaint.verificationSummary}
            onRerunVerify={onRerunVerify ? () => onRerunVerify(complaint.id) : undefined}
            verifying={verifying}
          />

          {/* Audit Timeline */}
          <div>
            <h4 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-slate-500" />
              Resolution Audit Timeline
            </h4>
            <div className="space-y-2.5 border-l-2 border-slate-200 pl-4">
              {complaint.timeline.map((ev, idx) => (
                <div key={idx} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      [{ev.actor}] {ev.title}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(ev.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{ev.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
