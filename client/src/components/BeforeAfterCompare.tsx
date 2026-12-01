import { Columns2, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { VerificationStatus } from '../types';
import { VerificationBadge } from './StatusBadge';

interface BeforeAfterCompareProps {
  beforeUrl: string | null;
  afterUrl: string | null;
  verificationStatus: VerificationStatus | null;
  verificationScore: number | null;
  verificationSummary: string | null;
  onRerunVerify?: () => void;
  verifying?: boolean;
}

export function BeforeAfterCompare({
  beforeUrl,
  afterUrl,
  verificationStatus,
  verificationScore,
  verificationSummary,
  onRerunVerify,
  verifying,
}: BeforeAfterCompareProps) {
  const [slider, setSlider] = useState(50);
  const [mode, setMode] = useState<'slider' | 'split'>('slider');

  if (!beforeUrl && !afterUrl) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        No site photographs attached for before/after comparison yet.
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-slate-900">Before & After Visual Evidence</h4>
          <VerificationBadge status={verificationStatus} score={verificationScore} />
        </div>

        <div className="flex items-center gap-2">
          {beforeUrl && afterUrl && (
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('slider')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                  mode === 'slider' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" /> Slider
              </button>
              <button
                type="button"
                onClick={() => setMode('split')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                  mode === 'split' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Columns2 className="h-3 w-3" /> Side-by-Side
              </button>
            </div>
          )}

          {onRerunVerify && afterUrl && (
            <button
              type="button"
              disabled={verifying}
              onClick={onRerunVerify}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3" />
              {verifying ? 'Verifying...' : 'Re-verify AI'}
            </button>
          )}
        </div>
      </div>

      {beforeUrl && afterUrl && mode === 'slider' ? (
        <div className="space-y-2">
          <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 select-none">
            <img
              src={afterUrl}
              alt="After resolution"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
            >
              <img
                src={beforeUrl}
                alt="Before complaint"
                className="h-full w-full object-cover"
              />
            </div>
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.8)]"
              style={{ left: `${slider}%` }}
            >
              <div className="absolute top-1/2 -left-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-[10px] font-bold text-slate-800 shadow">
                ↔
              </div>
            </div>
            <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
              BEFORE
            </span>
            <span className="absolute right-2 bottom-2 rounded bg-emerald-700/90 px-2 py-0.5 text-[11px] font-semibold text-white">
              AFTER
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={slider}
            onChange={(e) => setSlider(Number(e.target.value))}
            className="w-full accent-blue-600"
            aria-label="Before and after comparison slider"
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <div className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
              Before (Citizen Evidence)
            </div>
            {beforeUrl ? (
              <img src={beforeUrl} alt="Before" className="h-48 w-full object-cover" />
            ) : (
              <div className="flex h-48 items-center justify-center text-xs text-slate-400">
                No before image uploaded
              </div>
            )}
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <div className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              After (Officer Evidence)
            </div>
            {afterUrl ? (
              <img src={afterUrl} alt="After" className="h-48 w-full object-cover" />
            ) : (
              <div className="flex h-48 items-center justify-center text-xs text-slate-400">
                Awaiting officer after-resolution photo
              </div>
            )}
          </div>
        </div>
      )}

      {verificationSummary && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-semibold text-slate-900">AI Verification Verdict</span>
            {verificationScore !== null && (
              <span className="font-bold text-emerald-700">{verificationScore}% confidence</span>
            )}
          </div>
          <p>{verificationSummary}</p>
        </div>
      )}
    </div>
  );
}
