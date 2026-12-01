import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ComplaintRecord, TimelineEvent } from './types.ts';

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'civic-duty-data')
  : path.resolve(process.cwd(), 'server', 'data');
export const UPLOADS_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'civic-duty-uploads')
  : path.resolve(process.cwd(), 'server', 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

interface SqliteStatement {
  run: (params?: Record<string, unknown>) => unknown;
  all: () => unknown[];
  get: (param?: string) => unknown;
}
interface SqliteDb {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

let db: SqliteDb | null = null;
try {
  const sqliteMod = await import('node:sqlite');
  const DB_PATH = path.join(DATA_DIR, 'civic_duty.db');
  db = new sqliteMod.DatabaseSync(DB_PATH) as unknown as SqliteDb;
  db.exec(`
    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      citizenName TEXT NOT NULL,
      citizenPhone TEXT NOT NULL,
      language TEXT NOT NULL,
      originalText TEXT NOT NULL,
      translatedText TEXT NOT NULL,
      aiSummary TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL,
      priorityReason TEXT NOT NULL,
      recommendedDepartment TEXT NOT NULL,
      assignedDepartment TEXT,
      assignedOfficer TEXT,
      status TEXT NOT NULL,
      ward TEXT NOT NULL,
      address TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      beforeImageUrl TEXT,
      afterImageUrl TEXT,
      aiImageObservation TEXT,
      verificationStatus TEXT,
      verificationScore INTEGER,
      verificationSummary TEXT,
      duplicateOfId TEXT,
      duplicateConfidence INTEGER,
      aiEngine TEXT NOT NULL,
      officerNotes TEXT,
      timeline TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      resolvedAt TEXT
    );
  `);
} catch {
  db = null;
}

const JSON_STORE_PATH = path.join(DATA_DIR, 'complaints.json');
let memoryStore: ComplaintRecord[] | null = null;

function readJsonStore(): ComplaintRecord[] {
  if (memoryStore) return memoryStore;
  if (fs.existsSync(JSON_STORE_PATH)) {
    try {
      memoryStore = JSON.parse(fs.readFileSync(JSON_STORE_PATH, 'utf-8')) as ComplaintRecord[];
      return memoryStore;
    } catch {
      memoryStore = [];
    }
  } else {
    memoryStore = [];
  }
  return memoryStore;
}

function writeJsonStore(items: ComplaintRecord[]): void {
  memoryStore = items;
  try {
    fs.writeFileSync(JSON_STORE_PATH, JSON.stringify(items), 'utf-8');
  } catch {
    // Keep in memory if temp write fails
  }
}

function writeSampleSvg(filename: string, svgContent: string): string {
  const filePath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, svgContent, 'utf-8');
  }
  return `/uploads/${filename}`;
}

function ensureSampleImages() {
  writeSampleSvg(
    'sample-pothole-before.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#334155"/>
      <rect y="260" width="640" height="140" fill="#475569"/>
      <path d="M0 245 L640 245" stroke="#eab308" stroke-width="6" stroke-dasharray="28 18"/>
      <ellipse cx="320" cy="295" rx="135" ry="52" fill="#1e293b" stroke="#0f172a" stroke-width="6"/>
      <ellipse cx="325" cy="300" rx="102" ry="34" fill="#78350f" opacity="0.75"/>
      <path d="M210 275 L180 250 M425 280 L470 262 M260 338 L245 365" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
      <rect x="20" y="20" width="215" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Deep Road Pothole</text>
    </svg>`,
  );
  writeSampleSvg(
    'sample-pothole-after.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#334155"/>
      <rect y="260" width="640" height="140" fill="#475569"/>
      <path d="M0 245 L640 245" stroke="#eab308" stroke-width="6" stroke-dasharray="28 18"/>
      <ellipse cx="320" cy="295" rx="138" ry="52" fill="#1e293b" stroke="#334155" stroke-width="3"/>
      <ellipse cx="320" cy="295" rx="130" ry="46" fill="#273447"/>
      <rect x="20" y="20" width="235" height="36" rx="8" fill="#16a34a"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">AFTER: Resurfaced Asphalt Patch</text>
    </svg>`,
  );
  writeSampleSvg(
    'sample-garbage-before.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#e2e8f0"/>
      <rect y="270" width="640" height="130" fill="#94a3b8"/>
      <rect x="430" y="170" width="120" height="120" rx="8" fill="#15803d"/>
      <circle cx="240" cy="290" r="46" fill="#713f12"/>
      <circle cx="300" cy="280" r="54" fill="#475569"/>
      <circle cx="360" cy="300" r="42" fill="#ca8a04"/>
      <circle cx="285" cy="240" r="32" fill="#dc2626" opacity="0.8"/>
      <rect x="20" y="20" width="245" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Overflowing Waste Dump</text>
    </svg>`,
  );
  writeSampleSvg(
    'sample-garbage-after.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#e2e8f0"/>
      <rect y="270" width="640" height="130" fill="#94a3b8"/>
      <rect x="430" y="170" width="120" height="120" rx="8" fill="#15803d"/>
      <rect x="442" y="156" width="96" height="16" rx="4" fill="#166534"/>
      <path d="M120 315 L390 315" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"/>
      <rect x="20" y="20" width="235" height="36" rx="8" fill="#16a34a"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">AFTER: Cleared &amp; Sanitized Zone</text>
    </svg>`,
  );
  writeSampleSvg(
    'sample-water-before.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#cbd5e1"/>
      <rect y="250" width="640" height="150" fill="#64748b"/>
      <rect x="160" y="210" width="320" height="34" rx="10" fill="#475569"/>
      <path d="M310 244 Q280 300 320 340 Q360 300 330 244 Z" fill="#0284c7"/>
      <ellipse cx="320" cy="355" rx="150" ry="28" fill="#0ea5e9" opacity="0.65"/>
      <rect x="20" y="20" width="235" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Burst Pipeline Leakage</text>
    </svg>`,
  );
  writeSampleSvg(
    'sample-streetlight-before.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#0f172a"/>
      <rect y="310" width="640" height="90" fill="#1e293b"/>
      <rect x="305" y="95" width="16" height="225" fill="#475569"/>
      <path d="M321 105 L385 105" stroke="#475569" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="390" cy="116" rx="22" ry="10" fill="#334155"/>
      <line x1="376" y1="100" x2="404" y2="132" stroke="#ef4444" stroke-width="4"/>
      <rect x="20" y="20" width="245" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Streetlight Blackout</text>
    </svg>`,
  );
  writeSampleSvg(
    'sample-drainage-before.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#94a3b8"/>
      <rect y="220" width="640" height="180" fill="#475569"/>
      <ellipse cx="320" cy="310" rx="190" ry="52" fill="#713f12" opacity="0.8"/>
      <rect x="260" y="280" width="120" height="42" rx="6" fill="#1e293b"/>
      <line x1="275" y1="286" x2="275" y2="316" stroke="#64748b" stroke-width="5"/>
      <line x1="305" y1="286" x2="305" y2="316" stroke="#64748b" stroke-width="5"/>
      <line x1="335" y1="286" x2="335" y2="316" stroke="#64748b" stroke-width="5"/>
      <line x1="365" y1="286" x2="365" y2="316" stroke="#64748b" stroke-width="5"/>
      <rect x="20" y="20" width="250" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Clogged Storm Drain</text>
    </svg>`,
  );
}

function rowToComplaint(row: Record<string, unknown>): ComplaintRecord {
  return {
    id: row.id as string,
    citizenName: row.citizenName as string,
    citizenPhone: row.citizenPhone as string,
    language: row.language as ComplaintRecord['language'],
    originalText: row.originalText as string,
    translatedText: row.translatedText as string,
    aiSummary: row.aiSummary as string,
    category: row.category as ComplaintRecord['category'],
    priority: row.priority as ComplaintRecord['priority'],
    priorityReason: row.priorityReason as string,
    recommendedDepartment: row.recommendedDepartment as ComplaintRecord['recommendedDepartment'],
    assignedDepartment: (row.assignedDepartment as ComplaintRecord['assignedDepartment']) || null,
    assignedOfficer: (row.assignedOfficer as string) || null,
    status: row.status as ComplaintRecord['status'],
    ward: row.ward as string,
    address: row.address as string,
    lat: Number(row.lat),
    lng: Number(row.lng),
    beforeImageUrl: (row.beforeImageUrl as string) || null,
    afterImageUrl: (row.afterImageUrl as string) || null,
    aiImageObservation: (row.aiImageObservation as string) || null,
    verificationStatus: (row.verificationStatus as ComplaintRecord['verificationStatus']) || null,
    verificationScore: row.verificationScore !== null && row.verificationScore !== undefined ? Number(row.verificationScore) : null,
    verificationSummary: (row.verificationSummary as string) || null,
    duplicateOfId: (row.duplicateOfId as string) || null,
    duplicateConfidence: row.duplicateConfidence !== null && row.duplicateConfidence !== undefined ? Number(row.duplicateConfidence) : null,
    aiEngine: (row.aiEngine as ComplaintRecord['aiEngine']) || 'local-fallback',
    officerNotes: (row.officerNotes as string) || null,
    timeline: JSON.parse((row.timeline as string) || '[]') as TimelineEvent[],
    createdAt: row.createdAt as string,
    updatedAt: row.updatedAt as string,
    resolvedAt: (row.resolvedAt as string) || null,
  };
}

export function insertComplaint(record: ComplaintRecord): ComplaintRecord {
  if (!db) {
    const items = readJsonStore();
    items.unshift(record);
    writeJsonStore(items);
    return record;
  }
  const stmt = db.prepare(`
    INSERT INTO complaints (
      id, citizenName, citizenPhone, language, originalText, translatedText, aiSummary,
      category, priority, priorityReason, recommendedDepartment, assignedDepartment, assignedOfficer,
      status, ward, address, lat, lng, beforeImageUrl, afterImageUrl, aiImageObservation,
      verificationStatus, verificationScore, verificationSummary, duplicateOfId, duplicateConfidence,
      aiEngine, officerNotes, timeline, createdAt, updatedAt, resolvedAt
    ) VALUES (
      @id, @citizenName, @citizenPhone, @language, @originalText, @translatedText, @aiSummary,
      @category, @priority, @priorityReason, @recommendedDepartment, @assignedDepartment, @assignedOfficer,
      @status, @ward, @address, @lat, @lng, @beforeImageUrl, @afterImageUrl, @aiImageObservation,
      @verificationStatus, @verificationScore, @verificationSummary, @duplicateOfId, @duplicateConfidence,
      @aiEngine, @officerNotes, @timeline, @createdAt, @updatedAt, @resolvedAt
    )
  `);
  stmt.run({
    ...record,
    timeline: JSON.stringify(record.timeline),
  });
  return record;
}

export function updateComplaint(record: ComplaintRecord): ComplaintRecord {
  if (!db) {
    const items = readJsonStore();
    const idx = items.findIndex((item) => item.id === record.id);
    if (idx >= 0) {
      items[idx] = record;
      writeJsonStore(items);
    }
    return record;
  }
  const stmt = db.prepare(`
    UPDATE complaints SET
      priority = @priority,
      priorityReason = @priorityReason,
      assignedDepartment = @assignedDepartment,
      assignedOfficer = @assignedOfficer,
      status = @status,
      afterImageUrl = @afterImageUrl,
      verificationStatus = @verificationStatus,
      verificationScore = @verificationScore,
      verificationSummary = @verificationSummary,
      duplicateOfId = @duplicateOfId,
      duplicateConfidence = @duplicateConfidence,
      officerNotes = @officerNotes,
      timeline = @timeline,
      updatedAt = @updatedAt,
      resolvedAt = @resolvedAt
    WHERE id = @id
  `);
  stmt.run({
    id: record.id,
    priority: record.priority,
    priorityReason: record.priorityReason,
    assignedDepartment: record.assignedDepartment,
    assignedOfficer: record.assignedOfficer,
    status: record.status,
    afterImageUrl: record.afterImageUrl,
    verificationStatus: record.verificationStatus,
    verificationScore: record.verificationScore,
    verificationSummary: record.verificationSummary,
    duplicateOfId: record.duplicateOfId,
    duplicateConfidence: record.duplicateConfidence,
    officerNotes: record.officerNotes,
    timeline: JSON.stringify(record.timeline),
    updatedAt: record.updatedAt,
    resolvedAt: record.resolvedAt,
  });
  return record;
}

export function getAllComplaints(): ComplaintRecord[] {
  if (!db) {
    return [...readJsonStore()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const rows = db.prepare('SELECT * FROM complaints ORDER BY createdAt DESC').all() as Array<Record<string, unknown>>;
  return rows.map(rowToComplaint);
}

export function getComplaintById(id: string): ComplaintRecord | null {
  if (!db) {
    return readJsonStore().find((item) => item.id === id) || null;
  }
  const row = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToComplaint(row) : null;
}

export function getNextComplaintId(): string {
  if (!db) {
    const nextNum = readJsonStore().length + 1;
    return `CD-2026-${String(nextNum).padStart(3, '0')}`;
  }
  const row = db.prepare('SELECT COUNT(*) as count FROM complaints').get() as { count: number };
  const nextNum = (row?.count ?? 0) + 1;
  return `CD-2026-${String(nextNum).padStart(3, '0')}`;
}

export function seedInitialData(): void {
  if (!IS_VERCEL) {
    ensureSampleImages();
  }
  if (!db) {
    if (readJsonStore().length > 0) return;
  } else {
    const countRow = db.prepare('SELECT COUNT(*) as count FROM complaints').get() as { count: number };
    if ((countRow?.count ?? 0) > 0) return;
  }

  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  const seeds: ComplaintRecord[] = [
    {
      id: 'CD-2026-001',
      citizenName: 'Aarav Deshmukh',
      citizenPhone: '+91 98220 11420',
      language: 'mr',
      originalText: 'एफसी रोडवर मॉडर्न कॉलेज जवळ खूप मोठा खड्डा पडला आहे. दुचाकी अपघात होण्याची शक्यता आहे.',
      translatedText: 'There is a very large pothole on FC Road near Modern College. Two-wheeler accidents are likely to occur.',
      aiSummary: 'Large hazardous pothole reported near Modern College on FC Road posing immediate two-wheeler accident risk.',
      category: 'Potholes & Road Damage',
      priority: 'Critical',
      priorityReason: 'High-traffic college zone with active accident hazard for two-wheelers.',
      recommendedDepartment: 'Public Works (PWD)',
      assignedDepartment: 'Public Works (PWD)',
      assignedOfficer: 'Er. Rajesh Kulkarni',
      status: 'Resolved',
      ward: 'Ward 4 - Shivajinagar',
      address: 'FC Road, Near Modern College Gate',
      lat: 18.5262,
      lng: 73.8415,
      beforeImageUrl: '/uploads/sample-pothole-before.svg',
      afterImageUrl: '/uploads/sample-pothole-after.svg',
      aiImageObservation: 'Deep asphalt crater (~1.2m wide) along active traffic lane causing vehicle swerve.',
      verificationStatus: 'Verified',
      verificationScore: 95,
      verificationSummary: 'Before-and-after comparison confirms the pothole crater has been filled and hot-mix asphalt resurfaced flush with road level.',
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: 'gemini',
      officerNotes: 'Hot-mix bitumen patch completed and compacted with roller; barricades cleared.',
      timeline: [
        { timestamp: hoursAgo(42), actor: 'Citizen', title: 'Complaint Registered (Marathi)', detail: 'Submitted with site photograph and GPS coordinates.' },
        { timestamp: hoursAgo(41.9), actor: 'Gemini AI', title: 'Triaged & Translated', detail: 'Classified as Potholes & Road Damage • Priority: Critical • Dept: Public Works (PWD).' },
        { timestamp: hoursAgo(38), actor: 'Admin', title: 'Assigned to Public Works (PWD)', detail: 'Assigned to Er. Rajesh Kulkarni for urgent repair.' },
        { timestamp: hoursAgo(18), actor: 'Officer', title: 'Resolved & Evidence Uploaded', detail: 'Hot-mix resurfacing completed and after-photo submitted.' },
        { timestamp: hoursAgo(17.9), actor: 'Gemini AI', title: 'Resolution Verified (95%)', detail: 'Before/after visual verification passed.' },
      ],
      createdAt: hoursAgo(42),
      updatedAt: hoursAgo(17.9),
      resolvedAt: hoursAgo(18),
    },
    {
      id: 'CD-2026-002',
      citizenName: 'Priya Sharma',
      citizenPhone: '+91 97650 88210',
      language: 'hi',
      originalText: 'कोथरूड बस स्टैंड के पास तीन दिनों से कचरा पड़ा है और बहुत बदबू आ रही है।',
      translatedText: 'Garbage has been piled up near Kothrud Bus Stand for three days and is causing a foul smell.',
      aiSummary: 'Uncollected municipal solid waste accumulation near Kothrud Bus Stand causing sanitation and odor nuisance.',
      category: 'Garbage & Sanitation',
      priority: 'High',
      priorityReason: 'Multi-day waste buildup at busy public transit hub posing hygiene risks.',
      recommendedDepartment: 'Solid Waste Management',
      assignedDepartment: 'Solid Waste Management',
      assignedOfficer: 'Sunita Jadhav',
      status: 'Resolved',
      ward: 'Ward 2 - Kothrud',
      address: 'Kothrud Bus Stand, Paud Road',
      lat: 18.5074,
      lng: 73.8077,
      beforeImageUrl: '/uploads/sample-garbage-before.svg',
      afterImageUrl: '/uploads/sample-garbage-after.svg',
      aiImageObservation: 'Overflowing public waste bin with scattered plastic and organic debris on footpath.',
      verificationStatus: 'Verified',
      verificationScore: 93,
      verificationSummary: 'Sanitation sweep confirmed: scattered waste bags removed, bin emptied and sanitized.',
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: 'gemini',
      officerNotes: 'Compactor truck cleared waste; bleaching powder applied around bin perimeter.',
      timeline: [
        { timestamp: hoursAgo(30), actor: 'Citizen', title: 'Complaint Registered (Hindi)', detail: 'Submitted via voice input and photo.' },
        { timestamp: hoursAgo(29.9), actor: 'Gemini AI', title: 'Triaged & Translated', detail: 'Classified as Garbage & Sanitation • Priority: High.' },
        { timestamp: hoursAgo(26), actor: 'Admin', title: 'Assigned to Solid Waste Management', detail: 'Routed to Ward 2 sanitation squad.' },
        { timestamp: hoursAgo(10), actor: 'Officer', title: 'Resolved & Verified', detail: 'Area cleared and post-cleanup photo verified (93%).' },
      ],
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(10),
      resolvedAt: hoursAgo(10),
    },
    {
      id: 'CD-2026-003',
      citizenName: 'Rohan Patil',
      citizenPhone: '+91 98901 44512',
      language: 'en',
      originalText: 'Main water supply pipe burst near Balgandharva Chowk. Clean drinking water has been flooding the lane since 6 AM.',
      translatedText: 'Main water supply pipe burst near Balgandharva Chowk. Clean drinking water has been flooding the lane since 6 AM.',
      aiSummary: 'Major potable water pipeline burst near Balgandharva Chowk causing continuous water loss and road flooding.',
      category: 'Water Leakage & Supply',
      priority: 'Critical',
      priorityReason: 'Active pressurized water main rupture causing severe wastage and traffic hazard.',
      recommendedDepartment: 'Water Supply Board',
      assignedDepartment: 'Water Supply Board',
      assignedOfficer: 'Vikram Gokhale',
      status: 'In Progress',
      ward: 'Ward 4 - Shivajinagar',
      address: 'Balgandharva Chowk, JM Road',
      lat: 18.5225,
      lng: 73.8471,
      beforeImageUrl: '/uploads/sample-water-before.svg',
      afterImageUrl: null,
      aiImageObservation: 'Pressurized water jet gushing from fractured roadside distribution pipe.',
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: 'gemini',
      officerNotes: 'Valve isolated at sector junction; clamp replacement crew on site.',
      timeline: [
        { timestamp: hoursAgo(6), actor: 'Citizen', title: 'Complaint Registered (English)', detail: 'Reported with live GPS and leak photo.' },
        { timestamp: hoursAgo(5.9), actor: 'Gemini AI', title: 'Critical Triage', detail: 'Recommended Water Supply Board immediately.' },
        { timestamp: hoursAgo(5), actor: 'Admin', title: 'Dispatched Emergency Crew', detail: 'Assigned to Vikram Gokhale.' },
        { timestamp: hoursAgo(2), actor: 'Officer', title: 'In Progress', detail: 'Sub-valve shut off; excavation underway.' },
      ],
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(2),
      resolvedAt: null,
    },
    {
      id: 'CD-2026-004',
      citizenName: 'Sneha Joshi',
      citizenPhone: '+91 99214 77301',
      language: 'en',
      originalText: 'All 5 streetlights outside Deccan Metro exit are completely off since Monday night. Very unsafe for pedestrians.',
      translatedText: 'All 5 streetlights outside Deccan Metro exit are completely off since Monday night. Very unsafe for pedestrians.',
      aiSummary: 'Cluster of five non-functional streetlights near Deccan Metro exit creating dark pedestrian zone.',
      category: 'Streetlights & Electrical',
      priority: 'High',
      priorityReason: 'Public transit exit blackout affecting commuter night safety.',
      recommendedDepartment: 'Streetlight & Electrical',
      assignedDepartment: 'Streetlight & Electrical',
      assignedOfficer: 'Mahesh Shinde',
      status: 'Assigned',
      ward: 'Ward 4 - Shivajinagar',
      address: 'Deccan Gymkhana Metro Exit, JM Road',
      lat: 18.5169,
      lng: 73.8419,
      beforeImageUrl: '/uploads/sample-streetlight-before.svg',
      afterImageUrl: null,
      aiImageObservation: 'Unlit LED streetlamp pole along dark pedestrian stretch.',
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: 'gemini',
      officerNotes: 'Feeder pillar MCB inspection scheduled tonight.',
      timeline: [
        { timestamp: hoursAgo(14), actor: 'Citizen', title: 'Complaint Registered (English)', detail: 'Uploaded night photo of unlit stretch.' },
        { timestamp: hoursAgo(13.9), actor: 'Gemini AI', title: 'Triaged', detail: 'Assigned High priority to Streetlight & Electrical.' },
        { timestamp: hoursAgo(11), actor: 'Admin', title: 'Assigned to Mahesh Shinde', detail: 'Queued for evening electrical van.' },
      ],
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(11),
      resolvedAt: null,
    },
    {
      id: 'CD-2026-005',
      citizenName: 'Nikhil Bhosale',
      citizenPhone: '+91 96543 22190',
      language: 'mr',
      originalText: 'हडपसर गाडीतळ जवळ गटार तुंबलेले आहे आणि घाण पाणी रस्त्यावर येत आहे. शाळेच्या मुलांना त्रास होत आहे.',
      translatedText: 'Drainage is clogged near Hadapsar Gadital and dirty sewage water is overflowing onto the road, troubling school children.',
      aiSummary: 'Overflowing clogged stormwater/sewage drain near Hadapsar Gadital affecting school pedestrian route.',
      category: 'Drainage & Sewage',
      priority: 'Critical',
      priorityReason: 'Sewage overflow near school corridor creates acute public health risk.',
      recommendedDepartment: 'Stormwater & Drainage',
      assignedDepartment: null,
      assignedOfficer: null,
      status: 'Submitted',
      ward: 'Ward 7 - Hadapsar',
      address: 'Gadital Main Chowk, Solapur Road',
      lat: 18.5018,
      lng: 73.926,
      beforeImageUrl: '/uploads/sample-drainage-before.svg',
      afterImageUrl: null,
      aiImageObservation: 'Blocked roadside drainage grate with standing contaminated runoff.',
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: 'gemini',
      officerNotes: null,
      timeline: [
        { timestamp: hoursAgo(3), actor: 'Citizen', title: 'Complaint Registered (Marathi)', detail: 'Submitted via mobile photo and Marathi text.' },
        { timestamp: hoursAgo(2.9), actor: 'Gemini AI', title: 'Triaged & Translated', detail: 'Classified as Drainage & Sewage • Critical priority • Recommended Stormwater & Drainage.' },
      ],
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(2.9),
      resolvedAt: null,
    },
    {
      id: 'CD-2026-006',
      citizenName: 'Kavita Verma',
      citizenPhone: '+91 98234 55091',
      language: 'hi',
      originalText: 'हडपसर गड़ीतल चौक के पास नाली का पानी सड़क पर बह रहा है, बदबू और मच्छर बढ़ गए हैं।',
      translatedText: 'Drain water is flowing onto the road near Hadapsar Gadital Chowk, increasing foul odor and mosquitoes.',
      aiSummary: 'Recurring sewage/drain overflow reported at Hadapsar Gadital Chowk (potential cluster with CD-2026-005).',
      category: 'Drainage & Sewage',
      priority: 'High',
      priorityReason: 'Vector-borne health hazard from stagnant sewage water.',
      recommendedDepartment: 'Stormwater & Drainage',
      assignedDepartment: null,
      assignedOfficer: null,
      status: 'Submitted',
      ward: 'Ward 7 - Hadapsar',
      address: 'Near Gadital Bus Stop, Hadapsar',
      lat: 18.5023,
      lng: 73.9267,
      beforeImageUrl: '/uploads/sample-drainage-before.svg',
      afterImageUrl: null,
      aiImageObservation: 'Stagnant dark water pooling around blocked storm drain cover.',
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: 'CD-2026-005',
      duplicateConfidence: 89,
      aiEngine: 'gemini',
      officerNotes: null,
      timeline: [
        { timestamp: hoursAgo(1.5), actor: 'Citizen', title: 'Complaint Registered (Hindi)', detail: 'Submitted with location coordinates.' },
        { timestamp: hoursAgo(1.4), actor: 'Gemini AI', title: 'Duplicate Flagged (89% match)', detail: 'Detected proximity (92m) and matching Drainage & Sewage issue with CD-2026-005.' },
      ],
      createdAt: hoursAgo(1.5),
      updatedAt: hoursAgo(1.4),
      resolvedAt: null,
    },
    {
      id: 'CD-2026-007',
      citizenName: 'Meera Nair',
      citizenPhone: '+91 98810 66234',
      language: 'en',
      originalText: 'Large tree branch fell over footpath in Aundh ITI Road park corner, blocking senior citizens walking path.',
      translatedText: 'Large tree branch fell over footpath in Aundh ITI Road park corner, blocking senior citizens walking path.',
      aiSummary: 'Fallen tree limb obstructing pedestrian footpath near Aundh ITI Road park.',
      category: 'Public Parks & Encroachment',
      priority: 'Medium',
      priorityReason: 'Footpath obstruction without live traffic impact.',
      recommendedDepartment: 'Parks & Urban Forestry',
      assignedDepartment: 'Parks & Urban Forestry',
      assignedOfficer: 'Anil Sawant',
      status: 'Assigned',
      ward: 'Ward 1 - Aundh',
      address: 'ITI Road Park Corner, Aundh',
      lat: 18.5586,
      lng: 73.8075,
      beforeImageUrl: null,
      afterImageUrl: null,
      aiImageObservation: null,
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: 'gemini',
      officerNotes: null,
      timeline: [
        { timestamp: hoursAgo(9), actor: 'Citizen', title: 'Complaint Registered (English)', detail: 'Submitted text report with ward location.' },
        { timestamp: hoursAgo(8.9), actor: 'Gemini AI', title: 'Triaged', detail: 'Recommended Parks & Urban Forestry.' },
        { timestamp: hoursAgo(7), actor: 'Admin', title: 'Assigned to Anil Sawant', detail: 'Tree-trimming team scheduled.' },
      ],
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(7),
      resolvedAt: null,
    },
    {
      id: 'CD-2026-008',
      citizenName: 'Siddharth Kale',
      citizenPhone: '+91 97622 31004',
      language: 'en',
      originalText: 'Multiple potholes at Viman Nagar Symbiosis Chowk slowing down morning traffic and causing waterlogging.',
      translatedText: 'Multiple potholes at Viman Nagar Symbiosis Chowk slowing down morning traffic and causing waterlogging.',
      aiSummary: 'Cluster of road potholes at Symbiosis Chowk, Viman Nagar causing congestion and waterlogging.',
      category: 'Potholes & Road Damage',
      priority: 'High',
      priorityReason: 'Major arterial intersection congestion and skidding risk.',
      recommendedDepartment: 'Public Works (PWD)',
      assignedDepartment: 'Public Works (PWD)',
      assignedOfficer: 'Er. Rajesh Kulkarni',
      status: 'In Progress',
      ward: 'Ward 5 - Viman Nagar',
      address: 'Symbiosis Chowk, Viman Nagar',
      lat: 18.5679,
      lng: 73.9143,
      beforeImageUrl: '/uploads/sample-pothole-before.svg',
      afterImageUrl: null,
      aiImageObservation: 'Multiple asphalt depressions filled with muddy rainwater at junction.',
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: 'gemini',
      officerNotes: 'Road milling scheduled for night shift to avoid daytime gridlock.',
      timeline: [
        { timestamp: hoursAgo(20), actor: 'Citizen', title: 'Complaint Registered (English)', detail: 'Uploaded junction photo.' },
        { timestamp: hoursAgo(19.9), actor: 'Gemini AI', title: 'Triaged', detail: 'Classified as Potholes & Road Damage • High.' },
        { timestamp: hoursAgo(16), actor: 'Admin', title: 'Assigned to Public Works (PWD)', detail: 'Assigned to Er. Rajesh Kulkarni.' },
        { timestamp: hoursAgo(4), actor: 'Officer', title: 'In Progress', detail: 'Cold-mix temporary fill applied; hot-mix tonight.' },
      ],
      createdAt: hoursAgo(20),
      updatedAt: hoursAgo(4),
      resolvedAt: null,
    },
  ];

  for (const seed of seeds) {
    insertComplaint(seed);
  }
}
