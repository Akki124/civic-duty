import type { ComplaintStatus, PriorityLevel, VerificationStatus } from '../types';

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const styles: Record<PriorityLevel, string> = {
    Critical: 'bg-red-100 text-red-800 border-red-200',
    High: 'bg-amber-100 text-amber-800 border-amber-200',
    Medium: 'bg-sky-100 text-sky-800 border-sky-200',
    Low: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[priority]}`}>
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const styles: Record<ComplaintStatus, string> = {
    Submitted: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    Assigned: 'bg-purple-100 text-purple-800 border-purple-200',
    'In Progress': 'bg-amber-100 text-amber-800 border-amber-200',
    Resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Duplicate Linked': 'bg-slate-200 text-slate-700 border-slate-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status}
    </span>
  );
}

export function VerificationBadge({
  status,
  score,
}: {
  status: VerificationStatus | null;
  score: number | null;
}) {
  if (!status) return null;
  const ok = status === 'Verified';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        ok
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-orange-200 bg-orange-50 text-orange-800'
      }`}
    >
      <span>{ok ? 'AI Verified' : 'Needs Review'}</span>
      {score !== null && <span>({score}%)</span>}
    </span>
  );
}
