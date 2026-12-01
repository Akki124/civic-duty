import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CopyCheck,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { ComplaintDetailModal } from '../components/ComplaintDetailModal';
import { HeatmapCanvas } from '../components/HeatmapCanvas';
import { PriorityBadge, StatusBadge, VerificationBadge } from '../components/StatusBadge';
import { VoiceInputButton } from '../components/VoiceInputButton';
import type { Translations } from '../i18n/translations';
import { api } from '../services/api';
import {
  WARDS,
  type AIAnalysisResult,
  type ComplaintRecord,
  type DuplicateCandidate,
  type Language,
} from '../types';

interface CitizenPortalProps {
  complaints: ComplaintRecord[];
  language: Language;
  t: Translations;
  onRefresh: () => Promise<void>;
}

const SAMPLE_PROMPTS: Array<{ lang: Language; label: string; ward: string; address: string; text: string }> = [
  {
    lang: 'mr',
    label: 'Marathi Sample (Pothole)',
    ward: 'Ward 4 - Shivajinagar',
    address: 'FC Road, Near Fergusson College',
    text: 'एफसी रोडवर कॉलेज गेटजवळ रस्त्यात मोठा खड्डा पडला आहे, रात्री अपघाताचा धोका आहे.',
  },
  {
    lang: 'hi',
    label: 'Hindi Sample (Garbage)',
    ward: 'Ward 2 - Kothrud',
    address: 'Karve Statue Corner, Kothrud',
    text: 'कोथरूड चौराहे के पास कचरा डिब्बा ओवरफ्लो हो रहा है और तेज बदबू आ रही है।',
  },
  {
    lang: 'en',
    label: 'English Sample (Streetlight)',
    ward: 'Ward 5 - Viman Nagar',
    address: 'Datta Mandir Chowk, Viman Nagar',
    text: 'Three streetlamp poles near Datta Mandir Chowk are dead since two days, making pedestrian crossing unsafe.',
  },
];

export function CitizenPortal({ complaints, language, t, onRefresh }: CitizenPortalProps) {
  const [subTab, setSubTab] = useState<'register' | 'track'>('register');
  const [citizenName, setCitizenName] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [ward, setWard] = useState(WARDS[3].name);
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: WARDS[3].lat,
    lng: WARDS[3].lng,
  });
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<AIAnalysisResult | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([]);
  const [linkDuplicateId, setLinkDuplicateId] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<ComplaintRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Tracking filters
  const [trackSearch, setTrackSearch] = useState('');
  const [trackStatus, setTrackStatus] = useState('All');
  const [selectedModal, setSelectedModal] = useState<ComplaintRecord | null>(null);

  const handleWardChange = (nextWard: string) => {
    setWard(nextWard);
    const match = WARDS.find((w) => w.name === nextWard);
    if (match) {
      setCoords({ lat: match.lat, lng: match.lng });
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        });
      },
      () => {
        setError('Could not access GPS permission; you can click directly on the ward map.');
      },
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePreviewAI = async () => {
    setError(null);
    if (!description.trim()) {
      setError('Please enter or speak a complaint description first.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.analyzePreview({
        text: description,
        language,
        imageDataUrl,
        ward,
        address,
        lat: coords.lat,
        lng: coords.lng,
      });
      setPreview(res.analysis);
      setDuplicates(res.duplicates);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!citizenName.trim() || !description.trim()) {
      setError('Please provide your name and issue description.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createComplaint({
        citizenName,
        citizenPhone,
        language,
        originalText: description,
        ward,
        address: address || ward,
        lat: coords.lat,
        lng: coords.lng,
        imageDataUrl,
        linkDuplicateId,
      });
      setCreatedTicket(res.complaint);
      setPreview(null);
      setDuplicates([]);
      setLinkDuplicateId(null);
      setDescription('');
      setAddress('');
      setImageDataUrl(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTrack = complaints.filter((c) => {
    if (trackStatus !== 'All' && c.status !== trackStatus) return false;
    if (!trackSearch.trim()) return true;
    const q = trackSearch.toLowerCase();
    return (
      c.id.toLowerCase().includes(q) ||
      c.aiSummary.toLowerCase().includes(q) ||
      c.originalText.toLowerCase().includes(q) ||
      c.ward.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q) ||
      c.citizenName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.citizenPortalTitle}</h1>
          <p className="text-sm text-slate-600">{t.citizenPortalSub}</p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setSubTab('register')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              subTab === 'register' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tabRegister}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('track')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              subTab === 'track' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tabTrack} ({complaints.length})
          </button>
        </div>
      </div>

      {subTab === 'register' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
          >
            {/* Quick Multilingual Demo Samples */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
              <p className="text-xs font-semibold text-blue-900">
                Try Quick Multilingual Demo Inputs:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SAMPLE_PROMPTS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setCitizenName((prev) => prev || 'Citizen Demo');
                      handleWardChange(s.ward);
                      setAddress(s.address);
                      setDescription(s.text);
                      setPreview(null);
                    }}
                    className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {createdTicket && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="text-sm font-bold">
                      Complaint Registered: {createdTicket.id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubTab('track')}
                    className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-600"
                  >
                    Track Live Status →
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-emerald-800">
                  AI Classified as <strong>{createdTicket.category}</strong> ({createdTicket.priority} priority) •
                  Recommended Dept: <strong>{createdTicket.recommendedDepartment}</strong>
                </p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.citizenNameLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  placeholder="e.g. Ananya Kulkarni"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.citizenPhoneLabel}
                </label>
                <input
                  type="tel"
                  value={citizenPhone}
                  onChange={(e) => setCitizenPhone(e.target.value)}
                  placeholder="+91 98220 00000"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.wardLabel}
                </label>
                <select
                  value={ward}
                  onChange={(e) => handleWardChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {WARDS.map((w) => (
                    <option key={w.name} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.addressLabel}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, Chowk, or Landmark"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  {t.descriptionLabel} *
                </label>
                <VoiceInputButton
                  language={language}
                  startLabel={t.voiceBtnStart}
                  stopLabel={t.voiceBtnStop}
                  onTranscript={(spoken) =>
                    setDescription((prev) => (prev ? `${prev} ${spoken}` : spoken))
                  }
                />
              </div>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.descriptionPlaceholder}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Photo Upload */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {t.uploadPhotoLabel}
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Camera className="h-4 w-4 text-blue-600" />
                  <span>{imageDataUrl ? 'Change Photo' : 'Choose Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {imageDataUrl && (
                  <div className="flex items-center gap-3">
                    <img
                      src={imageDataUrl}
                      alt="Issue preview"
                      className="h-14 w-20 rounded-lg border border-slate-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImageDataUrl(null)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={analyzing}
                onClick={handlePreviewAI}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>{t.analyzeAiBtn}</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>{t.submitComplaintBtn}</span>
              </button>
            </div>
          </form>

          {/* Right Panel: Location Map Pin Picker + AI Preview */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-rose-600" />
                  <h3 className="text-sm font-bold text-slate-900">Pin Exact Issue Location</h3>
                </div>
                <button
                  type="button"
                  onClick={handleUseGps}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Crosshair className="h-3.5 w-3.5 text-blue-600" />
                  Use GPS
                </button>
              </div>
              <HeatmapCanvas
                pickerMode
                selectedPoint={coords}
                onPickLocation={(pt) => setCoords(pt)}
              />
              <p className="mt-2 text-xs text-slate-500">
                Coordinates: <span className="font-mono font-semibold text-slate-800">{coords.lat}, {coords.lng}</span>
              </p>
            </div>

            {preview && (
              <div className="space-y-3 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-indigo-950">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    {t.aiPreviewTitle}
                  </h3>
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 uppercase">
                    {preview.aiEngine === 'gemini' ? 'Gemini AI' : 'Local AI'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-white p-2.5 shadow-2xs">
                    <span className="text-slate-500">Category</span>
                    <p className="mt-0.5 font-bold text-slate-900">{preview.category}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 shadow-2xs">
                    <span className="text-slate-500">Recommended Priority</span>
                    <div className="mt-1">
                      <PriorityBadge priority={preview.priority} />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-white p-3 text-xs shadow-2xs">
                  <span className="font-semibold text-slate-500">Recommended Department:</span>
                  <p className="mt-0.5 font-bold text-blue-700">{preview.recommendedDepartment}</p>
                  <p className="mt-1.5 text-slate-700">{preview.aiSummary}</p>
                  {preview.detectedLanguage !== 'en' && (
                    <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-slate-600">
                      <strong>English Translation:</strong> {preview.translatedText}
                    </p>
                  )}
                  {preview.aiImageObservation && (
                    <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-slate-600">
                      <strong>Photo Analysis:</strong> {preview.aiImageObservation}
                    </p>
                  )}
                </div>
              </div>
            )}

            {duplicates.length > 0 && (
              <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <CopyCheck className="h-4 w-4 text-amber-600" />
                  {t.duplicateAlertTitle}
                </h4>
                {duplicates.map((dup) => (
                  <div key={dup.id} className="rounded-xl border border-amber-200 bg-white p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">{dup.id}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {dup.similarityScore}% match
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{dup.aiSummary}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{dup.reason}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setLinkDuplicateId((prev) => (prev === dup.id ? null : dup.id))
                      }
                      className={`mt-2 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        linkDuplicateId === dup.id
                          ? 'bg-amber-600 text-white'
                          : 'border border-amber-300 text-amber-800 hover:bg-amber-50'
                      }`}
                    >
                      {linkDuplicateId === dup.id
                        ? 'Will Link as Duplicate ✓'
                        : 'Link My Report to This Ticket'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Track Complaints View */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={trackSearch}
                onChange={(e) => setTrackSearch(e.target.value)}
                placeholder={t.trackSearchPlaceholder}
                className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <select
              value={trackStatus}
              onChange={(e) => setTrackStatus(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="All">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Duplicate Linked">Duplicate Linked</option>
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredTrack.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedModal(c)}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-2xs transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-blue-700">{c.id}</span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                      <VerificationBadge status={c.verificationStatus} score={c.verificationScore} />
                    </div>
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold text-slate-900">{c.aiSummary}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{c.originalText}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                  <span>{c.ward} • {c.category}</span>
                  <span>
                    {c.assignedDepartment ? `Dept: ${c.assignedDepartment}` : `AI Suggested: ${c.recommendedDepartment}`}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <ComplaintDetailModal complaint={selectedModal} onClose={() => setSelectedModal(null)} />
    </div>
  );
}
