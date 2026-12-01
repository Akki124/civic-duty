import { MapPin } from 'lucide-react';
import { useState } from 'react';
import type { ComplaintRecord, PriorityLevel } from '../types';
import { WARDS } from '../types';

const BOUNDS = {
  minLat: 18.455,
  maxLat: 18.582,
  minLng: 73.79,
  maxLng: 73.945,
};

function projectToPercent(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    x: Math.max(4, Math.min(96, x)),
    y: Math.max(6, Math.min(94, y)),
  };
}

function unprojectFromPercent(xPct: number, yPct: number): { lat: number; lng: number } {
  const lng = BOUNDS.minLng + (xPct / 100) * (BOUNDS.maxLng - BOUNDS.minLng);
  const lat = BOUNDS.minLat + (1 - yPct / 100) * (BOUNDS.maxLat - BOUNDS.minLat);
  return {
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
  };
}

interface HeatmapPoint {
  id: string;
  lat: number;
  lng: number;
  ward: string;
  category: string;
  priority: PriorityLevel;
  status: string;
  aiSummary: string;
  weight: number;
}

interface HeatmapCanvasProps {
  points?: HeatmapPoint[];
  selectedPoint?: { lat: number; lng: number };
  pickerMode?: boolean;
  onPickLocation?: (coords: { lat: number; lng: number }) => void;
  onSelectComplaint?: (id: string) => void;
  complaintsById?: Map<string, ComplaintRecord>;
}

export function HeatmapCanvas({
  points = [],
  selectedPoint,
  pickerMode = false,
  onPickLocation,
  onSelectComplaint,
}: HeatmapCanvasProps) {
  const [hovered, setHovered] = useState<HeatmapPoint | null>(null);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pickerMode || !onPickLocation) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    onPickLocation(unprojectFromPercent(xPct, yPct));
  };

  const priorityDotColor: Record<PriorityLevel, string> = {
    Critical: 'bg-red-600 ring-red-300',
    High: 'bg-amber-500 ring-amber-200',
    Medium: 'bg-sky-500 ring-sky-200',
    Low: 'bg-emerald-500 ring-emerald-200',
  };

  return (
    <div className="space-y-2">
      <div
        onClick={handleMapClick}
        className={`civic-grid-bg relative h-80 w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-900 text-white shadow-inner ${
          pickerMode ? 'cursor-crosshair' : ''
        }`}
      >
        {/* Subtle Road Arteries SVG Overlay */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-25" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M 5 70 Q 38 45 92 25" stroke="#94a3b8" strokeWidth="0.8" fill="none" />
          <path d="M 18 10 Q 45 55 78 90" stroke="#94a3b8" strokeWidth="0.7" fill="none" />
          <path d="M 10 42 L 90 56" stroke="#64748b" strokeWidth="0.5" strokeDasharray="2 1.5" fill="none" />
          <path d="M 48 8 L 44 92" stroke="#64748b" strokeWidth="0.5" strokeDasharray="2 1.5" fill="none" />
        </svg>

        {/* Ward Reference Labels */}
        {WARDS.map((w) => {
          const { x, y } = projectToPercent(w.lat, w.lng);
          return (
            <div
              key={w.name}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span className="rounded bg-slate-950/65 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                {w.name.split(' - ')[1]}
              </span>
            </div>
          );
        })}

        {/* Thermal Heatmap Glows */}
        {!pickerMode &&
          points.map((pt) => {
            const { x, y } = projectToPercent(pt.lat, pt.lng);
            const size = 48 + pt.weight * 58;
            const color =
              pt.priority === 'Critical'
                ? 'rgba(239, 68, 68, 0.45)'
                : pt.priority === 'High'
                  ? 'rgba(245, 158, 11, 0.38)'
                  : 'rgba(56, 189, 248, 0.30)';
            return (
              <div
                key={`heat-${pt.id}`}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${size}px`,
                  height: `${size}px`,
                  background: `radial-gradient(circle, ${color} 0%, rgba(0,0,0,0) 72%)`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
              />
            );
          })}

        {/* Complaint Pins */}
        {!pickerMode &&
          points.map((pt) => {
            const { x, y } = projectToPercent(pt.lat, pt.lng);
            const isResolved = pt.status === 'Resolved';
            return (
              <button
                key={pt.id}
                type="button"
                onMouseEnter={() => setHovered(pt)}
                onMouseLeave={() => setHovered(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComplaint?.(pt.id);
                }}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 transition-transform hover:scale-125 ${
                  isResolved ? 'bg-emerald-400 ring-emerald-200/40' : priorityDotColor[pt.priority]
                }`}
                title={`${pt.id}: ${pt.category}`}
              />
            );
          })}

        {/* Selected Location Pin in Picker Mode */}
        {pickerMode && selectedPoint && (
          <div
            style={{
              left: `${projectToPercent(selectedPoint.lat, selectedPoint.lng).x}%`,
              top: `${projectToPercent(selectedPoint.lat, selectedPoint.lng).y}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          >
            <MapPin className="h-7 w-7 fill-rose-600 text-white drop-shadow-md" />
          </div>
        )}

        {/* Map Legend */}
        <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap items-center gap-2 rounded-lg bg-slate-950/80 px-2.5 py-1 text-[10px] text-slate-200">
          {pickerMode ? (
            <span>Click anywhere on the ward map to pin exact issue coordinates</span>
          ) : (
            <>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /> Critical</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> High</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-500" /> Medium</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Resolved</span>
            </>
          )}
        </div>

        {/* Hover Tooltip */}
        {hovered && (
          <div className="pointer-events-none absolute top-2 right-2 z-20 max-w-xs rounded-lg border border-slate-700 bg-slate-950/90 p-2.5 text-xs shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-blue-300">{hovered.id}</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px]">{hovered.priority}</span>
            </div>
            <p className="mt-1 font-semibold text-white">{hovered.category}</p>
            <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-300">{hovered.aiSummary}</p>
            <p className="mt-1 text-[10px] text-slate-400">{hovered.ward} • {hovered.status}</p>
          </div>
        )}
      </div>
    </div>
  );
}
