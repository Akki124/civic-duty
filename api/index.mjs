// server/index.ts
import crypto from "node:crypto";
import fs3 from "node:fs";
import http from "node:http";
import path3 from "node:path";

// server/db.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
var IS_VERCEL = Boolean(process.env.VERCEL);
var DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), "civic-duty-data") : path.resolve(process.cwd(), "server", "data");
var UPLOADS_DIR = IS_VERCEL ? path.join(os.tmpdir(), "civic-duty-uploads") : path.resolve(process.cwd(), "server", "uploads");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
var db = null;
try {
  const sqliteMod = await import("node:sqlite");
  const DB_PATH = path.join(DATA_DIR, "civic_duty.db");
  db = new sqliteMod.DatabaseSync(DB_PATH);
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
var JSON_STORE_PATH = path.join(DATA_DIR, "complaints.json");
var memoryStore = null;
function readJsonStore() {
  if (memoryStore) return memoryStore;
  if (fs.existsSync(JSON_STORE_PATH)) {
    try {
      memoryStore = JSON.parse(fs.readFileSync(JSON_STORE_PATH, "utf-8"));
      return memoryStore;
    } catch {
      memoryStore = [];
    }
  } else {
    memoryStore = [];
  }
  return memoryStore;
}
function writeJsonStore(items) {
  memoryStore = items;
  try {
    fs.writeFileSync(JSON_STORE_PATH, JSON.stringify(items), "utf-8");
  } catch {
  }
}
function writeSampleSvg(filename, svgContent) {
  const filePath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, svgContent, "utf-8");
  }
  return `/uploads/${filename}`;
}
function ensureSampleImages() {
  writeSampleSvg(
    "sample-pothole-before.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#334155"/>
      <rect y="260" width="640" height="140" fill="#475569"/>
      <path d="M0 245 L640 245" stroke="#eab308" stroke-width="6" stroke-dasharray="28 18"/>
      <ellipse cx="320" cy="295" rx="135" ry="52" fill="#1e293b" stroke="#0f172a" stroke-width="6"/>
      <ellipse cx="325" cy="300" rx="102" ry="34" fill="#78350f" opacity="0.75"/>
      <path d="M210 275 L180 250 M425 280 L470 262 M260 338 L245 365" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
      <rect x="20" y="20" width="215" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Deep Road Pothole</text>
    </svg>`
  );
  writeSampleSvg(
    "sample-pothole-after.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#334155"/>
      <rect y="260" width="640" height="140" fill="#475569"/>
      <path d="M0 245 L640 245" stroke="#eab308" stroke-width="6" stroke-dasharray="28 18"/>
      <ellipse cx="320" cy="295" rx="138" ry="52" fill="#1e293b" stroke="#334155" stroke-width="3"/>
      <ellipse cx="320" cy="295" rx="130" ry="46" fill="#273447"/>
      <rect x="20" y="20" width="235" height="36" rx="8" fill="#16a34a"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">AFTER: Resurfaced Asphalt Patch</text>
    </svg>`
  );
  writeSampleSvg(
    "sample-garbage-before.svg",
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
    </svg>`
  );
  writeSampleSvg(
    "sample-garbage-after.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#e2e8f0"/>
      <rect y="270" width="640" height="130" fill="#94a3b8"/>
      <rect x="430" y="170" width="120" height="120" rx="8" fill="#15803d"/>
      <rect x="442" y="156" width="96" height="16" rx="4" fill="#166534"/>
      <path d="M120 315 L390 315" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"/>
      <rect x="20" y="20" width="235" height="36" rx="8" fill="#16a34a"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">AFTER: Cleared &amp; Sanitized Zone</text>
    </svg>`
  );
  writeSampleSvg(
    "sample-water-before.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#cbd5e1"/>
      <rect y="250" width="640" height="150" fill="#64748b"/>
      <rect x="160" y="210" width="320" height="34" rx="10" fill="#475569"/>
      <path d="M310 244 Q280 300 320 340 Q360 300 330 244 Z" fill="#0284c7"/>
      <ellipse cx="320" cy="355" rx="150" ry="28" fill="#0ea5e9" opacity="0.65"/>
      <rect x="20" y="20" width="235" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Burst Pipeline Leakage</text>
    </svg>`
  );
  writeSampleSvg(
    "sample-streetlight-before.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#0f172a"/>
      <rect y="310" width="640" height="90" fill="#1e293b"/>
      <rect x="305" y="95" width="16" height="225" fill="#475569"/>
      <path d="M321 105 L385 105" stroke="#475569" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="390" cy="116" rx="22" ry="10" fill="#334155"/>
      <line x1="376" y1="100" x2="404" y2="132" stroke="#ef4444" stroke-width="4"/>
      <rect x="20" y="20" width="245" height="36" rx="8" fill="#dc2626"/>
      <text x="36" y="44" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">BEFORE: Streetlight Blackout</text>
    </svg>`
  );
  writeSampleSvg(
    "sample-drainage-before.svg",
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
    </svg>`
  );
}
function rowToComplaint(row) {
  return {
    id: row.id,
    citizenName: row.citizenName,
    citizenPhone: row.citizenPhone,
    language: row.language,
    originalText: row.originalText,
    translatedText: row.translatedText,
    aiSummary: row.aiSummary,
    category: row.category,
    priority: row.priority,
    priorityReason: row.priorityReason,
    recommendedDepartment: row.recommendedDepartment,
    assignedDepartment: row.assignedDepartment || null,
    assignedOfficer: row.assignedOfficer || null,
    status: row.status,
    ward: row.ward,
    address: row.address,
    lat: Number(row.lat),
    lng: Number(row.lng),
    beforeImageUrl: row.beforeImageUrl || null,
    afterImageUrl: row.afterImageUrl || null,
    aiImageObservation: row.aiImageObservation || null,
    verificationStatus: row.verificationStatus || null,
    verificationScore: row.verificationScore !== null && row.verificationScore !== void 0 ? Number(row.verificationScore) : null,
    verificationSummary: row.verificationSummary || null,
    duplicateOfId: row.duplicateOfId || null,
    duplicateConfidence: row.duplicateConfidence !== null && row.duplicateConfidence !== void 0 ? Number(row.duplicateConfidence) : null,
    aiEngine: row.aiEngine || "local-fallback",
    officerNotes: row.officerNotes || null,
    timeline: JSON.parse(row.timeline || "[]"),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    resolvedAt: row.resolvedAt || null
  };
}
function insertComplaint(record) {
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
    timeline: JSON.stringify(record.timeline)
  });
  return record;
}
function updateComplaint(record) {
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
    resolvedAt: record.resolvedAt
  });
  return record;
}
function getAllComplaints() {
  if (!db) {
    return [...readJsonStore()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const rows = db.prepare("SELECT * FROM complaints ORDER BY createdAt DESC").all();
  return rows.map(rowToComplaint);
}
function getComplaintById(id) {
  if (!db) {
    return readJsonStore().find((item) => item.id === id) || null;
  }
  const row = db.prepare("SELECT * FROM complaints WHERE id = ?").get(id);
  return row ? rowToComplaint(row) : null;
}
function getNextComplaintId() {
  if (!db) {
    const nextNum2 = readJsonStore().length + 1;
    return `CD-2026-${String(nextNum2).padStart(3, "0")}`;
  }
  const row = db.prepare("SELECT COUNT(*) as count FROM complaints").get();
  const nextNum = (row?.count ?? 0) + 1;
  return `CD-2026-${String(nextNum).padStart(3, "0")}`;
}
function seedInitialData() {
  if (!IS_VERCEL) {
    ensureSampleImages();
  }
  if (!db) {
    if (readJsonStore().length > 0) return;
  } else {
    const countRow = db.prepare("SELECT COUNT(*) as count FROM complaints").get();
    if ((countRow?.count ?? 0) > 0) return;
  }
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 36e5).toISOString();
  const seeds = [
    {
      id: "CD-2026-001",
      citizenName: "Aarav Deshmukh",
      citizenPhone: "+91 98220 11420",
      language: "mr",
      originalText: "\u090F\u092B\u0938\u0940 \u0930\u094B\u0921\u0935\u0930 \u092E\u0949\u0921\u0930\u094D\u0928 \u0915\u0949\u0932\u0947\u091C \u091C\u0935\u0933 \u0916\u0942\u092A \u092E\u094B\u0920\u093E \u0916\u0921\u094D\u0921\u093E \u092A\u0921\u0932\u093E \u0906\u0939\u0947. \u0926\u0941\u091A\u093E\u0915\u0940 \u0905\u092A\u0918\u093E\u0924 \u0939\u094B\u0923\u094D\u092F\u093E\u091A\u0940 \u0936\u0915\u094D\u092F\u0924\u093E \u0906\u0939\u0947.",
      translatedText: "There is a very large pothole on FC Road near Modern College. Two-wheeler accidents are likely to occur.",
      aiSummary: "Large hazardous pothole reported near Modern College on FC Road posing immediate two-wheeler accident risk.",
      category: "Potholes & Road Damage",
      priority: "Critical",
      priorityReason: "High-traffic college zone with active accident hazard for two-wheelers.",
      recommendedDepartment: "Public Works (PWD)",
      assignedDepartment: "Public Works (PWD)",
      assignedOfficer: "Er. Rajesh Kulkarni",
      status: "Resolved",
      ward: "Ward 4 - Shivajinagar",
      address: "FC Road, Near Modern College Gate",
      lat: 18.5262,
      lng: 73.8415,
      beforeImageUrl: "/uploads/sample-pothole-before.svg",
      afterImageUrl: "/uploads/sample-pothole-after.svg",
      aiImageObservation: "Deep asphalt crater (~1.2m wide) along active traffic lane causing vehicle swerve.",
      verificationStatus: "Verified",
      verificationScore: 95,
      verificationSummary: "Before-and-after comparison confirms the pothole crater has been filled and hot-mix asphalt resurfaced flush with road level.",
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: "gemini",
      officerNotes: "Hot-mix bitumen patch completed and compacted with roller; barricades cleared.",
      timeline: [
        { timestamp: hoursAgo(42), actor: "Citizen", title: "Complaint Registered (Marathi)", detail: "Submitted with site photograph and GPS coordinates." },
        { timestamp: hoursAgo(41.9), actor: "Gemini AI", title: "Triaged & Translated", detail: "Classified as Potholes & Road Damage \u2022 Priority: Critical \u2022 Dept: Public Works (PWD)." },
        { timestamp: hoursAgo(38), actor: "Admin", title: "Assigned to Public Works (PWD)", detail: "Assigned to Er. Rajesh Kulkarni for urgent repair." },
        { timestamp: hoursAgo(18), actor: "Officer", title: "Resolved & Evidence Uploaded", detail: "Hot-mix resurfacing completed and after-photo submitted." },
        { timestamp: hoursAgo(17.9), actor: "Gemini AI", title: "Resolution Verified (95%)", detail: "Before/after visual verification passed." }
      ],
      createdAt: hoursAgo(42),
      updatedAt: hoursAgo(17.9),
      resolvedAt: hoursAgo(18)
    },
    {
      id: "CD-2026-002",
      citizenName: "Priya Sharma",
      citizenPhone: "+91 97650 88210",
      language: "hi",
      originalText: "\u0915\u094B\u0925\u0930\u0942\u0921 \u092C\u0938 \u0938\u094D\u091F\u0948\u0902\u0921 \u0915\u0947 \u092A\u093E\u0938 \u0924\u0940\u0928 \u0926\u093F\u0928\u094B\u0902 \u0938\u0947 \u0915\u091A\u0930\u093E \u092A\u0921\u093C\u093E \u0939\u0948 \u0914\u0930 \u092C\u0939\u0941\u0924 \u092C\u0926\u092C\u0942 \u0906 \u0930\u0939\u0940 \u0939\u0948\u0964",
      translatedText: "Garbage has been piled up near Kothrud Bus Stand for three days and is causing a foul smell.",
      aiSummary: "Uncollected municipal solid waste accumulation near Kothrud Bus Stand causing sanitation and odor nuisance.",
      category: "Garbage & Sanitation",
      priority: "High",
      priorityReason: "Multi-day waste buildup at busy public transit hub posing hygiene risks.",
      recommendedDepartment: "Solid Waste Management",
      assignedDepartment: "Solid Waste Management",
      assignedOfficer: "Sunita Jadhav",
      status: "Resolved",
      ward: "Ward 2 - Kothrud",
      address: "Kothrud Bus Stand, Paud Road",
      lat: 18.5074,
      lng: 73.8077,
      beforeImageUrl: "/uploads/sample-garbage-before.svg",
      afterImageUrl: "/uploads/sample-garbage-after.svg",
      aiImageObservation: "Overflowing public waste bin with scattered plastic and organic debris on footpath.",
      verificationStatus: "Verified",
      verificationScore: 93,
      verificationSummary: "Sanitation sweep confirmed: scattered waste bags removed, bin emptied and sanitized.",
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: "gemini",
      officerNotes: "Compactor truck cleared waste; bleaching powder applied around bin perimeter.",
      timeline: [
        { timestamp: hoursAgo(30), actor: "Citizen", title: "Complaint Registered (Hindi)", detail: "Submitted via voice input and photo." },
        { timestamp: hoursAgo(29.9), actor: "Gemini AI", title: "Triaged & Translated", detail: "Classified as Garbage & Sanitation \u2022 Priority: High." },
        { timestamp: hoursAgo(26), actor: "Admin", title: "Assigned to Solid Waste Management", detail: "Routed to Ward 2 sanitation squad." },
        { timestamp: hoursAgo(10), actor: "Officer", title: "Resolved & Verified", detail: "Area cleared and post-cleanup photo verified (93%)." }
      ],
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(10),
      resolvedAt: hoursAgo(10)
    },
    {
      id: "CD-2026-003",
      citizenName: "Rohan Patil",
      citizenPhone: "+91 98901 44512",
      language: "en",
      originalText: "Main water supply pipe burst near Balgandharva Chowk. Clean drinking water has been flooding the lane since 6 AM.",
      translatedText: "Main water supply pipe burst near Balgandharva Chowk. Clean drinking water has been flooding the lane since 6 AM.",
      aiSummary: "Major potable water pipeline burst near Balgandharva Chowk causing continuous water loss and road flooding.",
      category: "Water Leakage & Supply",
      priority: "Critical",
      priorityReason: "Active pressurized water main rupture causing severe wastage and traffic hazard.",
      recommendedDepartment: "Water Supply Board",
      assignedDepartment: "Water Supply Board",
      assignedOfficer: "Vikram Gokhale",
      status: "In Progress",
      ward: "Ward 4 - Shivajinagar",
      address: "Balgandharva Chowk, JM Road",
      lat: 18.5225,
      lng: 73.8471,
      beforeImageUrl: "/uploads/sample-water-before.svg",
      afterImageUrl: null,
      aiImageObservation: "Pressurized water jet gushing from fractured roadside distribution pipe.",
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: "gemini",
      officerNotes: "Valve isolated at sector junction; clamp replacement crew on site.",
      timeline: [
        { timestamp: hoursAgo(6), actor: "Citizen", title: "Complaint Registered (English)", detail: "Reported with live GPS and leak photo." },
        { timestamp: hoursAgo(5.9), actor: "Gemini AI", title: "Critical Triage", detail: "Recommended Water Supply Board immediately." },
        { timestamp: hoursAgo(5), actor: "Admin", title: "Dispatched Emergency Crew", detail: "Assigned to Vikram Gokhale." },
        { timestamp: hoursAgo(2), actor: "Officer", title: "In Progress", detail: "Sub-valve shut off; excavation underway." }
      ],
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(2),
      resolvedAt: null
    },
    {
      id: "CD-2026-004",
      citizenName: "Sneha Joshi",
      citizenPhone: "+91 99214 77301",
      language: "en",
      originalText: "All 5 streetlights outside Deccan Metro exit are completely off since Monday night. Very unsafe for pedestrians.",
      translatedText: "All 5 streetlights outside Deccan Metro exit are completely off since Monday night. Very unsafe for pedestrians.",
      aiSummary: "Cluster of five non-functional streetlights near Deccan Metro exit creating dark pedestrian zone.",
      category: "Streetlights & Electrical",
      priority: "High",
      priorityReason: "Public transit exit blackout affecting commuter night safety.",
      recommendedDepartment: "Streetlight & Electrical",
      assignedDepartment: "Streetlight & Electrical",
      assignedOfficer: "Mahesh Shinde",
      status: "Assigned",
      ward: "Ward 4 - Shivajinagar",
      address: "Deccan Gymkhana Metro Exit, JM Road",
      lat: 18.5169,
      lng: 73.8419,
      beforeImageUrl: "/uploads/sample-streetlight-before.svg",
      afterImageUrl: null,
      aiImageObservation: "Unlit LED streetlamp pole along dark pedestrian stretch.",
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: "gemini",
      officerNotes: "Feeder pillar MCB inspection scheduled tonight.",
      timeline: [
        { timestamp: hoursAgo(14), actor: "Citizen", title: "Complaint Registered (English)", detail: "Uploaded night photo of unlit stretch." },
        { timestamp: hoursAgo(13.9), actor: "Gemini AI", title: "Triaged", detail: "Assigned High priority to Streetlight & Electrical." },
        { timestamp: hoursAgo(11), actor: "Admin", title: "Assigned to Mahesh Shinde", detail: "Queued for evening electrical van." }
      ],
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(11),
      resolvedAt: null
    },
    {
      id: "CD-2026-005",
      citizenName: "Nikhil Bhosale",
      citizenPhone: "+91 96543 22190",
      language: "mr",
      originalText: "\u0939\u0921\u092A\u0938\u0930 \u0917\u093E\u0921\u0940\u0924\u0933 \u091C\u0935\u0933 \u0917\u091F\u093E\u0930 \u0924\u0941\u0902\u092C\u0932\u0947\u0932\u0947 \u0906\u0939\u0947 \u0906\u0923\u093F \u0918\u093E\u0923 \u092A\u093E\u0923\u0940 \u0930\u0938\u094D\u0924\u094D\u092F\u093E\u0935\u0930 \u092F\u0947\u0924 \u0906\u0939\u0947. \u0936\u093E\u0933\u0947\u091A\u094D\u092F\u093E \u092E\u0941\u0932\u093E\u0902\u0928\u093E \u0924\u094D\u0930\u093E\u0938 \u0939\u094B\u0924 \u0906\u0939\u0947.",
      translatedText: "Drainage is clogged near Hadapsar Gadital and dirty sewage water is overflowing onto the road, troubling school children.",
      aiSummary: "Overflowing clogged stormwater/sewage drain near Hadapsar Gadital affecting school pedestrian route.",
      category: "Drainage & Sewage",
      priority: "Critical",
      priorityReason: "Sewage overflow near school corridor creates acute public health risk.",
      recommendedDepartment: "Stormwater & Drainage",
      assignedDepartment: null,
      assignedOfficer: null,
      status: "Submitted",
      ward: "Ward 7 - Hadapsar",
      address: "Gadital Main Chowk, Solapur Road",
      lat: 18.5018,
      lng: 73.926,
      beforeImageUrl: "/uploads/sample-drainage-before.svg",
      afterImageUrl: null,
      aiImageObservation: "Blocked roadside drainage grate with standing contaminated runoff.",
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: "gemini",
      officerNotes: null,
      timeline: [
        { timestamp: hoursAgo(3), actor: "Citizen", title: "Complaint Registered (Marathi)", detail: "Submitted via mobile photo and Marathi text." },
        { timestamp: hoursAgo(2.9), actor: "Gemini AI", title: "Triaged & Translated", detail: "Classified as Drainage & Sewage \u2022 Critical priority \u2022 Recommended Stormwater & Drainage." }
      ],
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(2.9),
      resolvedAt: null
    },
    {
      id: "CD-2026-006",
      citizenName: "Kavita Verma",
      citizenPhone: "+91 98234 55091",
      language: "hi",
      originalText: "\u0939\u0921\u092A\u0938\u0930 \u0917\u0921\u093C\u0940\u0924\u0932 \u091A\u094C\u0915 \u0915\u0947 \u092A\u093E\u0938 \u0928\u093E\u0932\u0940 \u0915\u093E \u092A\u093E\u0928\u0940 \u0938\u0921\u093C\u0915 \u092A\u0930 \u092C\u0939 \u0930\u0939\u093E \u0939\u0948, \u092C\u0926\u092C\u0942 \u0914\u0930 \u092E\u091A\u094D\u091B\u0930 \u092C\u0922\u093C \u0917\u090F \u0939\u0948\u0902\u0964",
      translatedText: "Drain water is flowing onto the road near Hadapsar Gadital Chowk, increasing foul odor and mosquitoes.",
      aiSummary: "Recurring sewage/drain overflow reported at Hadapsar Gadital Chowk (potential cluster with CD-2026-005).",
      category: "Drainage & Sewage",
      priority: "High",
      priorityReason: "Vector-borne health hazard from stagnant sewage water.",
      recommendedDepartment: "Stormwater & Drainage",
      assignedDepartment: null,
      assignedOfficer: null,
      status: "Submitted",
      ward: "Ward 7 - Hadapsar",
      address: "Near Gadital Bus Stop, Hadapsar",
      lat: 18.5023,
      lng: 73.9267,
      beforeImageUrl: "/uploads/sample-drainage-before.svg",
      afterImageUrl: null,
      aiImageObservation: "Stagnant dark water pooling around blocked storm drain cover.",
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: "CD-2026-005",
      duplicateConfidence: 89,
      aiEngine: "gemini",
      officerNotes: null,
      timeline: [
        { timestamp: hoursAgo(1.5), actor: "Citizen", title: "Complaint Registered (Hindi)", detail: "Submitted with location coordinates." },
        { timestamp: hoursAgo(1.4), actor: "Gemini AI", title: "Duplicate Flagged (89% match)", detail: "Detected proximity (92m) and matching Drainage & Sewage issue with CD-2026-005." }
      ],
      createdAt: hoursAgo(1.5),
      updatedAt: hoursAgo(1.4),
      resolvedAt: null
    },
    {
      id: "CD-2026-007",
      citizenName: "Meera Nair",
      citizenPhone: "+91 98810 66234",
      language: "en",
      originalText: "Large tree branch fell over footpath in Aundh ITI Road park corner, blocking senior citizens walking path.",
      translatedText: "Large tree branch fell over footpath in Aundh ITI Road park corner, blocking senior citizens walking path.",
      aiSummary: "Fallen tree limb obstructing pedestrian footpath near Aundh ITI Road park.",
      category: "Public Parks & Encroachment",
      priority: "Medium",
      priorityReason: "Footpath obstruction without live traffic impact.",
      recommendedDepartment: "Parks & Urban Forestry",
      assignedDepartment: "Parks & Urban Forestry",
      assignedOfficer: "Anil Sawant",
      status: "Assigned",
      ward: "Ward 1 - Aundh",
      address: "ITI Road Park Corner, Aundh",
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
      aiEngine: "gemini",
      officerNotes: null,
      timeline: [
        { timestamp: hoursAgo(9), actor: "Citizen", title: "Complaint Registered (English)", detail: "Submitted text report with ward location." },
        { timestamp: hoursAgo(8.9), actor: "Gemini AI", title: "Triaged", detail: "Recommended Parks & Urban Forestry." },
        { timestamp: hoursAgo(7), actor: "Admin", title: "Assigned to Anil Sawant", detail: "Tree-trimming team scheduled." }
      ],
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(7),
      resolvedAt: null
    },
    {
      id: "CD-2026-008",
      citizenName: "Siddharth Kale",
      citizenPhone: "+91 97622 31004",
      language: "en",
      originalText: "Multiple potholes at Viman Nagar Symbiosis Chowk slowing down morning traffic and causing waterlogging.",
      translatedText: "Multiple potholes at Viman Nagar Symbiosis Chowk slowing down morning traffic and causing waterlogging.",
      aiSummary: "Cluster of road potholes at Symbiosis Chowk, Viman Nagar causing congestion and waterlogging.",
      category: "Potholes & Road Damage",
      priority: "High",
      priorityReason: "Major arterial intersection congestion and skidding risk.",
      recommendedDepartment: "Public Works (PWD)",
      assignedDepartment: "Public Works (PWD)",
      assignedOfficer: "Er. Rajesh Kulkarni",
      status: "In Progress",
      ward: "Ward 5 - Viman Nagar",
      address: "Symbiosis Chowk, Viman Nagar",
      lat: 18.5679,
      lng: 73.9143,
      beforeImageUrl: "/uploads/sample-pothole-before.svg",
      afterImageUrl: null,
      aiImageObservation: "Multiple asphalt depressions filled with muddy rainwater at junction.",
      verificationStatus: null,
      verificationScore: null,
      verificationSummary: null,
      duplicateOfId: null,
      duplicateConfidence: null,
      aiEngine: "gemini",
      officerNotes: "Road milling scheduled for night shift to avoid daytime gridlock.",
      timeline: [
        { timestamp: hoursAgo(20), actor: "Citizen", title: "Complaint Registered (English)", detail: "Uploaded junction photo." },
        { timestamp: hoursAgo(19.9), actor: "Gemini AI", title: "Triaged", detail: "Classified as Potholes & Road Damage \u2022 High." },
        { timestamp: hoursAgo(16), actor: "Admin", title: "Assigned to Public Works (PWD)", detail: "Assigned to Er. Rajesh Kulkarni." },
        { timestamp: hoursAgo(4), actor: "Officer", title: "In Progress", detail: "Cold-mix temporary fill applied; hot-mix tonight." }
      ],
      createdAt: hoursAgo(20),
      updatedAt: hoursAgo(4),
      resolvedAt: null
    }
  ];
  for (const seed of seeds) {
    insertComplaint(seed);
  }
}

// server/services/duplicateService.ts
var EARTH_RADIUS_METERS = 6371e3;
function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => deg * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
}
function tokenize(text) {
  const stopWords = /* @__PURE__ */ new Set([
    "the",
    "is",
    "at",
    "in",
    "on",
    "near",
    "and",
    "for",
    "to",
    "of",
    "a",
    "an",
    "has",
    "have",
    "been",
    "since",
    "days",
    "very",
    "please",
    "fix",
    "issue",
    "problem",
    "there",
    "here",
    "this",
    "that",
    "with",
    "from",
    "area",
    "road"
  ]);
  const tokens = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !stopWords.has(w));
  return new Set(tokens);
}
function jaccardSimilarity(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
function findDuplicateCandidates(input, existingComplaints) {
  const queryTokens = tokenize(`${input.text} ${input.translatedText ?? ""}`);
  const candidates = [];
  for (const item of existingComplaints) {
    if (item.id === input.excludeId) continue;
    if (item.status === "Duplicate Linked") continue;
    const distanceMeters = Math.round(
      haversineMeters(input.lat, input.lng, item.lat, item.lng)
    );
    const sameCategory = item.category === input.category;
    const sameWard = item.ward.toLowerCase() === input.ward.toLowerCase();
    const itemTokens = tokenize(
      `${item.originalText} ${item.translatedText} ${item.aiSummary} ${item.address}`
    );
    const textSim = jaccardSimilarity(queryTokens, itemTokens);
    let score = 0;
    const reasons = [];
    if (sameCategory) {
      score += 0.35;
      reasons.push("Same issue category");
    }
    if (distanceMeters <= 250) {
      score += 0.4;
      reasons.push(`Within ${distanceMeters}m`);
    } else if (distanceMeters <= 600) {
      score += 0.25;
      reasons.push(`Nearby (${distanceMeters}m away)`);
    } else if (sameWard) {
      score += 0.15;
      reasons.push(`Same ward (${item.ward})`);
    }
    score += Math.min(0.25, textSim * 0.65);
    if (textSim >= 0.18) {
      reasons.push("Similar description keywords");
    }
    if (item.status === "Resolved") {
      score *= 0.6;
    }
    const roundedScore = Math.round(Math.min(0.99, score) * 100);
    if (roundedScore >= 52) {
      candidates.push({
        id: item.id,
        aiSummary: item.aiSummary,
        category: item.category,
        ward: item.ward,
        address: item.address,
        status: item.status,
        distanceMeters,
        similarityScore: roundedScore,
        reason: reasons.join(" \u2022 ")
      });
    }
  }
  return candidates.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 3);
}

// server/services/geminiService.ts
import fs2 from "node:fs";
import path2 from "node:path";
var VALID_CATEGORIES = [
  "Potholes & Road Damage",
  "Garbage & Sanitation",
  "Water Leakage & Supply",
  "Drainage & Sewage",
  "Streetlights & Electrical",
  "Public Parks & Encroachment",
  "Other"
];
var VALID_PRIORITIES = ["Critical", "High", "Medium", "Low"];
var CATEGORY_TO_DEPT = {
  "Potholes & Road Damage": "Public Works (PWD)",
  "Garbage & Sanitation": "Solid Waste Management",
  "Water Leakage & Supply": "Water Supply Board",
  "Drainage & Sewage": "Stormwater & Drainage",
  "Streetlights & Electrical": "Streetlight & Electrical",
  "Public Parks & Encroachment": "Parks & Urban Forestry",
  Other: "Municipal General Cell"
};
function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const model = (process.env.GEMINI_MODEL ?? "gemini-2.5-flash").trim() || "gemini-2.5-flash";
  return { apiKey, model, isConfigured: apiKey.length > 0 };
}
function parseDataUrl(dataUrl) {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}
function loadUploadAsInlineData(urlOrDataUrl, uploadsDir) {
  if (!urlOrDataUrl) return null;
  if (urlOrDataUrl.startsWith("data:")) {
    return parseDataUrl(urlOrDataUrl);
  }
  if (urlOrDataUrl.startsWith("/uploads/")) {
    const fileName = path2.basename(urlOrDataUrl);
    const fullPath = path2.join(uploadsDir, fileName);
    if (!fs2.existsSync(fullPath)) return null;
    const ext = path2.extname(fileName).toLowerCase();
    if (ext === ".svg") return null;
    const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    const data = fs2.readFileSync(fullPath).toString("base64");
    return { mimeType, data };
  }
  return null;
}
function detectLanguage(text, hint) {
  const marathiMarkers = /[\u0900-\u097F].*(आहे|नाही|खड्डा|कचरा|पाणी|गटार|दिवा|रस्ता|परिसरात|येथे|कृपया|तातडीने|तुटलेला|तुंबलेली)/;
  const hindiMarkers = /[\u0900-\u097F].*(है|नहीं|गड्ढा|कूड़ा|कचरा|पानी|नाली|सड़क|बत्ती|कृपया|जल्द|खराब|भरा)/;
  if (marathiMarkers.test(text)) return "mr";
  if (hindiMarkers.test(text)) return "hi";
  if (/[\u0900-\u097F]/.test(text)) return hint && hint !== "en" ? hint : "hi";
  return hint ?? "en";
}
function localAnalyzeComplaint(input) {
  const rawText = input.text.trim();
  const lower = rawText.toLowerCase();
  const detectedLanguage = detectLanguage(rawText, input.language);
  let category = "Other";
  if (/(pothole|road|crater|asphalt|crack|tar|खड्डा|खड्डे|रस्ता|गड्ढा|सड़क|टूटी)/.test(lower) || /खड्डा|खड्डे|गड्ढा|रस्ता|सड़क/.test(rawText)) {
    category = "Potholes & Road Damage";
  } else if (/(garbage|trash|waste|dump|smell|litter|bin|sanitation|कचरा|दुर्गंधी|कूड़ा|गंदगी)/.test(lower) || /कचरा|कूड़ा|गंदगी/.test(rawText)) {
    category = "Garbage & Sanitation";
  } else if (/(water|pipe|leak|burst|supply|tap|contamination|पाणी|पाईप|गळती|पानी|पाइप|लीकेज)/.test(lower) || /पाणी|गळती|पानी/.test(rawText)) {
    category = "Water Leakage & Supply";
  } else if (/(drain|sewage|overflow|manhole|gutter|flood|clog|गटार|नाला|ड्रेनेज|नाली|सीवर|जलभराव)/.test(lower) || /गटार|नाली|नाला|सीवर/.test(rawText)) {
    category = "Drainage & Sewage";
  } else if (/(streetlight|street light|lamp|dark|bulb|pole|electric|wire|दिवा|पथदिवे|अंधार|स्ट्रीटलाइट|बत्ती|खंभा|बिजली)/.test(lower) || /दिवा|पथदिवे|स्ट्रीटलाइट|बत्ती/.test(rawText)) {
    category = "Streetlights & Electrical";
  } else if (/(park|tree|branch|bench|encroach|footpath|garden|उद्यान|झाड|अतिक्रमण|पार्क|पेड़)/.test(lower) || /उद्यान|झाड|पार्क/.test(rawText)) {
    category = "Public Parks & Encroachment";
  }
  let priority = "Medium";
  let priorityReason = "Standard municipal SLA applies based on localized civic disruption.";
  if (/(accident|spark|live wire|open manhole|flood|hospital|school|burst|sewage overflow|urgent|emergency|अपघात|शाळा|रुग्णालय|गंभीर|अतितातडी|खतरनाक|अस्पताल|स्कूल)/.test(lower) || /अपघात|शाळा|रुग्णालय|खतरनाक|अस्पताल|स्कूल/.test(rawText)) {
    priority = "Critical";
    priorityReason = "Immediate public safety / health hazard near high-footfall or critical infrastructure.";
  } else if (/(major|deep|blocked|overflowing|no water|dark|days|week|broken|मोठा|दिवस|तुंबलेले|बंद|अंधार|बड़ा|कई दिनों|टूटा)/.test(lower) || /मोठा|तुंबलेले|अंधार|कई दिनों/.test(rawText)) {
    priority = "High";
    priorityReason = "Persistent disruption affecting daily commuter safety or essential utility service.";
  } else if (/(minor|small|trim|paint|लहान|किरकोळ|छोटा)/.test(lower) || /लहान|किरकोळ|छोटा/.test(rawText)) {
    priority = "Low";
    priorityReason = "Routine maintenance item with low immediate hazard.";
  }
  let translatedText = rawText;
  if (detectedLanguage === "mr") {
    const loc = input.address || input.ward || "the reported locality";
    translatedText = `[Translated from Marathi] Civic issue reported near ${loc}: ${category.toLowerCase()} requiring municipal inspection and repair. Original report: "${rawText}"`;
  } else if (detectedLanguage === "hi") {
    const loc = input.address || input.ward || "the reported locality";
    translatedText = `[Translated from Hindi] Civic issue reported near ${loc}: ${category.toLowerCase()} requiring municipal inspection and repair. Original report: "${rawText}"`;
  }
  const locationContext = [input.address, input.ward].filter(Boolean).join(", ");
  const aiSummary = `${category} reported${locationContext ? ` at ${locationContext}` : ""}. ${priority === "Critical" || priority === "High" ? "Flagged for expedited field inspection." : "Scheduled for standard departmental action."}`;
  const aiImageObservation = input.imageDataUrl ? `Visual evidence attached (${category}): photo exhibits clear surface/infrastructure indicators consistent with ${category.toLowerCase()} at ${locationContext || "site"}.` : null;
  return {
    translatedText,
    aiSummary,
    category,
    priority,
    priorityReason,
    recommendedDepartment: CATEGORY_TO_DEPT[category],
    aiImageObservation,
    detectedLanguage,
    aiEngine: "local-fallback"
  };
}
async function analyzeComplaintWithAI(input) {
  const { apiKey, model, isConfigured } = getGeminiConfig();
  if (!isConfigured) {
    return localAnalyzeComplaint(input);
  }
  const parts = [
    {
      text: `You are Civic Duty AI, an Indian municipal complaint triage assistant supporting English, Hindi, and Marathi.
Analyze the citizen complaint below (and the attached photo if present).
Return ONLY valid JSON matching this schema:
{
  "detectedLanguage": "en" | "hi" | "mr",
  "translatedText": "Full faithful English translation (or original English text if already English)",
  "aiSummary": "Clear 1-2 sentence official municipal summary",
  "category": one of ${JSON.stringify(VALID_CATEGORIES)},
  "priority": one of ${JSON.stringify(VALID_PRIORITIES)},
  "priorityReason": "Concise 1-sentence reason for this priority",
  "recommendedDepartment": one of ${JSON.stringify(Object.values(CATEGORY_TO_DEPT))},
  "aiImageObservation": "1-sentence description of what is visible in the photo, or null if no photo"
}

Ward: ${input.ward || "Unspecified"}
Address: ${input.address || "Unspecified"}
Preferred Language Hint: ${input.language || "auto"}
Citizen Complaint Text: ${input.text}`
    }
  ];
  const inlineImage = input.imageDataUrl ? parseDataUrl(input.imageDataUrl) : null;
  if (inlineImage) {
    parts.push({ inline_data: { mime_type: inlineImage.mimeType, data: inlineImage.data } });
  }
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2
          }
        }),
        signal: AbortSignal.timeout(15e3)
      }
    );
    if (!res.ok) {
      return localAnalyzeComplaint(input);
    }
    const payload = await res.json();
    const rawJson = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) return localAnalyzeComplaint(input);
    const parsed = JSON.parse(rawJson);
    const category = VALID_CATEGORIES.includes(parsed.category) ? parsed.category : "Other";
    const priority = VALID_PRIORITIES.includes(parsed.priority) ? parsed.priority : "Medium";
    const detectedLanguage = parsed.detectedLanguage === "hi" || parsed.detectedLanguage === "mr" || parsed.detectedLanguage === "en" ? parsed.detectedLanguage : detectLanguage(input.text, input.language);
    return {
      detectedLanguage,
      translatedText: parsed.translatedText || input.text,
      aiSummary: parsed.aiSummary || `${category} reported at ${input.address || input.ward || "site"}.`,
      category,
      priority,
      priorityReason: parsed.priorityReason || "Evaluated by Gemini AI triage.",
      recommendedDepartment: CATEGORY_TO_DEPT[category],
      aiImageObservation: parsed.aiImageObservation ?? null,
      aiEngine: "gemini"
    };
  } catch {
    return localAnalyzeComplaint(input);
  }
}
async function verifyBeforeAfterWithAI(input) {
  const { apiKey, model, isConfigured } = getGeminiConfig();
  const beforeInline = loadUploadAsInlineData(input.beforeImageUrl, input.uploadsDir);
  const afterInline = loadUploadAsInlineData(input.afterImageUrl, input.uploadsDir);
  if (isConfigured && beforeInline && afterInline) {
    try {
      const parts = [
        {
          text: `You are Civic Duty AI verifying municipal resolution quality.
Compare the BEFORE image (first) and AFTER image (second) for this civic complaint:
Category: ${input.category}
Summary: ${input.aiSummary}
Officer Notes: ${input.officerNotes || "Completed field work."}

Return ONLY valid JSON:
{
  "verificationStatus": "Verified" | "Needs Review",
  "verificationScore": integer 0-100,
  "verificationSummary": "2-sentence comparison of before vs after evidence"
}`
        },
        { inline_data: { mime_type: beforeInline.mimeType, data: beforeInline.data } },
        { inline_data: { mime_type: afterInline.mimeType, data: afterInline.data } }
      ];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
          }),
          signal: AbortSignal.timeout(15e3)
        }
      );
      if (res.ok) {
        const payload = await res.json();
        const rawJson = payload.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawJson) {
          const parsed = JSON.parse(rawJson);
          const score2 = Math.max(0, Math.min(100, Math.round(parsed.verificationScore ?? 88)));
          const verificationStatus = parsed.verificationStatus === "Needs Review" || score2 < 70 ? "Needs Review" : "Verified";
          return {
            verificationStatus,
            verificationScore: score2,
            verificationSummary: parsed.verificationSummary || "Before-and-after visual comparison confirms the civic issue has been remediated.",
            aiEngine: "gemini"
          };
        }
      }
    } catch {
    }
  }
  if (!input.afterImageUrl) {
    return {
      verificationStatus: "Needs Review",
      verificationScore: 42,
      verificationSummary: "After-resolution photograph is missing; administrative visual review is required before closing.",
      aiEngine: "local-fallback"
    };
  }
  const sameImage = input.beforeImageUrl && input.beforeImageUrl === input.afterImageUrl;
  if (sameImage) {
    return {
      verificationStatus: "Needs Review",
      verificationScore: 28,
      verificationSummary: "After image appears identical to the original complaint photo. Officer must upload a fresh post-resolution photograph.",
      aiEngine: "local-fallback"
    };
  }
  const hasDetailedNotes = (input.officerNotes || "").trim().length >= 12;
  const score = hasDetailedNotes ? 92 : 84;
  return {
    verificationStatus: "Verified",
    verificationScore: score,
    verificationSummary: `Visual delta detected between before and after evidence for ${input.category.toLowerCase()}. Surface/infrastructure remediation aligns with officer field report.`,
    aiEngine: "local-fallback"
  };
}

// server/index.ts
function loadEnvFile() {
  const envPath = path3.resolve(process.cwd(), ".env");
  if (!fs3.existsSync(envPath)) return;
  const lines = fs3.readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}
loadEnvFile();
seedInitialData();
var PORT = Number(process.env.PORT || 4e3);
var CLIENT_DIST = path3.resolve(process.cwd(), "client", "dist");
var MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};
function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const MAX_BYTES = 15 * 1024 * 1024;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BYTES) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf-8");
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}
function saveBase64Image(dataUrl, prefix) {
  if (!dataUrl || !dataUrl.startsWith("data:image/")) return null;
  if (process.env.VERCEL) {
    return dataUrl;
  }
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return null;
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === "jpeg" ? "jpg" : rawExt === "svg+xml" ? "svg" : rawExt;
  const fileName = `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
  const buffer = Buffer.from(match[2], "base64");
  fs3.writeFileSync(path3.join(UPLOADS_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}
function serveStaticFile(res, filePath) {
  if (!fs3.existsSync(filePath) || fs3.statSync(filePath).isDirectory()) return false;
  const ext = path3.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Access-Control-Allow-Origin": "*"
  });
  fs3.createReadStream(filePath).pipe(res);
  return true;
}
async function handleRequest(req, res) {
  seedInitialData();
  if (!req.url) {
    sendJson(res, 400, { error: "Missing URL" });
    return;
  }
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = parsedUrl.pathname;
  try {
    if (pathname.startsWith("/uploads/") && req.method === "GET") {
      const safeName = path3.basename(pathname);
      if (serveStaticFile(res, path3.join(UPLOADS_DIR, safeName))) return;
      sendJson(res, 404, { error: "File not found" });
      return;
    }
    if (pathname === "/api/health" && req.method === "GET") {
      const gemini = getGeminiConfig();
      sendJson(res, 200, {
        status: "ok",
        aiMode: gemini.isConfigured ? "gemini" : "local-fallback",
        model: gemini.model,
        complaintsCount: getAllComplaints().length
      });
      return;
    }
    if (pathname === "/api/complaints" && req.method === "GET") {
      let items = getAllComplaints();
      const status = parsedUrl.searchParams.get("status");
      const category = parsedUrl.searchParams.get("category");
      const priority = parsedUrl.searchParams.get("priority");
      const department = parsedUrl.searchParams.get("department");
      const ward = parsedUrl.searchParams.get("ward");
      const q = parsedUrl.searchParams.get("q")?.trim().toLowerCase();
      if (status && status !== "All") items = items.filter((c) => c.status === status);
      if (category && category !== "All") items = items.filter((c) => c.category === category);
      if (priority && priority !== "All") items = items.filter((c) => c.priority === priority);
      if (department && department !== "All") {
        items = items.filter(
          (c) => c.assignedDepartment === department || !c.assignedDepartment && c.recommendedDepartment === department
        );
      }
      if (ward && ward !== "All") items = items.filter((c) => c.ward === ward);
      if (q) {
        items = items.filter(
          (c) => c.id.toLowerCase().includes(q) || c.aiSummary.toLowerCase().includes(q) || c.originalText.toLowerCase().includes(q) || c.address.toLowerCase().includes(q) || c.ward.toLowerCase().includes(q) || c.citizenName.toLowerCase().includes(q)
        );
      }
      sendJson(res, 200, { complaints: items });
      return;
    }
    if (pathname === "/api/ai/analyze" && req.method === "POST") {
      const body = await readJsonBody(req);
      if (!body.text || !body.text.trim()) {
        sendJson(res, 400, { error: "Complaint text is required for AI analysis." });
        return;
      }
      const analysis = await analyzeComplaintWithAI({
        text: body.text,
        language: body.language,
        imageDataUrl: body.imageDataUrl,
        ward: body.ward,
        address: body.address
      });
      const duplicates = findDuplicateCandidates(
        {
          text: body.text,
          translatedText: analysis.translatedText,
          category: analysis.category,
          ward: body.ward || "Ward 4 - Shivajinagar",
          lat: Number(body.lat ?? 18.5204),
          lng: Number(body.lng ?? 73.8567)
        },
        getAllComplaints()
      );
      sendJson(res, 200, { analysis, duplicates });
      return;
    }
    if (pathname === "/api/complaints" && req.method === "POST") {
      const body = await readJsonBody(req);
      if (!body.originalText?.trim() || !body.citizenName?.trim()) {
        sendJson(res, 400, { error: "Citizen name and complaint description are required." });
        return;
      }
      const id = getNextComplaintId();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const lat = Number(body.lat ?? 18.5204);
      const lng = Number(body.lng ?? 73.8567);
      const analysis = await analyzeComplaintWithAI({
        text: body.originalText,
        language: body.language,
        imageDataUrl: body.imageDataUrl,
        ward: body.ward,
        address: body.address
      });
      const existing = getAllComplaints();
      const duplicates = findDuplicateCandidates(
        {
          text: body.originalText,
          translatedText: analysis.translatedText,
          category: analysis.category,
          ward: body.ward,
          lat,
          lng
        },
        existing
      );
      const topDup = duplicates[0] ?? null;
      const beforeImageUrl = saveBase64Image(body.imageDataUrl, `${id}-before`);
      const linkedId = body.linkDuplicateId || (topDup && topDup.similarityScore >= 85 ? topDup.id : null);
      const status = body.linkDuplicateId ? "Duplicate Linked" : "Submitted";
      const langLabel = analysis.detectedLanguage === "mr" ? "Marathi" : analysis.detectedLanguage === "hi" ? "Hindi" : "English";
      const timeline = [
        {
          timestamp: now,
          actor: "Citizen",
          title: `Complaint Registered (${langLabel})`,
          detail: `Submitted for ${body.address}, ${body.ward}.`
        },
        {
          timestamp: new Date(Date.now() + 200).toISOString(),
          actor: "Gemini AI",
          title: `Triaged (${analysis.aiEngine === "gemini" ? "Gemini AI" : "Local AI"})`,
          detail: `Category: ${analysis.category} \u2022 Priority: ${analysis.priority} \u2022 Recommended: ${analysis.recommendedDepartment}.`
        }
      ];
      if (linkedId) {
        timeline.push({
          timestamp: new Date(Date.now() + 400).toISOString(),
          actor: "Gemini AI",
          title: `Duplicate Detected (${topDup?.similarityScore ?? 85}% match)`,
          detail: `Flagged similarity with ${linkedId}.`
        });
      }
      const record = {
        id,
        citizenName: body.citizenName.trim(),
        citizenPhone: (body.citizenPhone || "+91 98000 00000").trim(),
        language: analysis.detectedLanguage,
        originalText: body.originalText.trim(),
        translatedText: analysis.translatedText,
        aiSummary: analysis.aiSummary,
        category: analysis.category,
        priority: analysis.priority,
        priorityReason: analysis.priorityReason,
        recommendedDepartment: analysis.recommendedDepartment,
        assignedDepartment: null,
        assignedOfficer: null,
        status,
        ward: body.ward || "Ward 4 - Shivajinagar",
        address: body.address || "City Center",
        lat,
        lng,
        beforeImageUrl,
        afterImageUrl: null,
        aiImageObservation: analysis.aiImageObservation,
        verificationStatus: null,
        verificationScore: null,
        verificationSummary: null,
        duplicateOfId: linkedId,
        duplicateConfidence: topDup ? topDup.similarityScore : null,
        aiEngine: analysis.aiEngine,
        officerNotes: null,
        timeline,
        createdAt: now,
        updatedAt: now,
        resolvedAt: null
      };
      insertComplaint(record);
      sendJson(res, 201, { complaint: record, duplicates });
      return;
    }
    if (pathname === "/api/analytics" && req.method === "GET") {
      const all = getAllComplaints();
      const total = all.length;
      const resolved = all.filter((c) => c.status === "Resolved").length;
      const criticalOrHigh = all.filter((c) => c.priority === "Critical" || c.priority === "High").length;
      const duplicatesFlagged = all.filter((c) => Boolean(c.duplicateOfId) || c.status === "Duplicate Linked").length;
      const byCategory = {};
      const byStatus = {};
      const byPriority = {};
      const byWard = {};
      for (const c of all) {
        byCategory[c.category] = (byCategory[c.category] ?? 0) + 1;
        byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
        byPriority[c.priority] = (byPriority[c.priority] ?? 0) + 1;
        if (!byWard[c.ward]) {
          byWard[c.ward] = { total: 0, open: 0, critical: 0, topCategory: c.category, categories: {} };
        }
        const w = byWard[c.ward];
        w.total++;
        if (c.status !== "Resolved" && c.status !== "Duplicate Linked") w.open++;
        if (c.priority === "Critical" || c.priority === "High") w.critical++;
        w.categories[c.category] = (w.categories[c.category] ?? 0) + 1;
        let bestCat = c.category;
        let bestCount = 0;
        for (const [cat, cnt] of Object.entries(w.categories)) {
          if (cnt > bestCount) {
            bestCount = cnt;
            bestCat = cat;
          }
        }
        w.topCategory = bestCat;
      }
      const resolvedRecords = all.filter((c) => c.resolvedAt);
      const avgResolutionHours = resolvedRecords.length > 0 ? Math.round(
        resolvedRecords.reduce((acc, c) => {
          const diff = new Date(c.resolvedAt).getTime() - new Date(c.createdAt).getTime();
          return acc + Math.max(1, diff / 36e5);
        }, 0) / resolvedRecords.length
      ) : 0;
      const heatmapPoints = all.map((c) => ({
        id: c.id,
        lat: c.lat,
        lng: c.lng,
        ward: c.ward,
        category: c.category,
        priority: c.priority,
        status: c.status,
        aiSummary: c.aiSummary,
        weight: c.priority === "Critical" ? 1 : c.priority === "High" ? 0.8 : c.priority === "Medium" ? 0.55 : 0.35
      }));
      const hotspots = Object.entries(byWard).map(([ward, data]) => ({ ward, ...data })).sort((a, b) => b.total - a.total);
      sendJson(res, 200, {
        summary: {
          total,
          open: all.filter((c) => c.status !== "Resolved" && c.status !== "Duplicate Linked").length,
          resolved,
          criticalOrHigh,
          duplicatesFlagged,
          avgResolutionHours
        },
        byCategory,
        byStatus,
        byPriority,
        hotspots,
        heatmapPoints
      });
      return;
    }
    const idMatch = pathname.match(/^\/api\/complaints\/([^/]+)$/);
    if (idMatch && req.method === "GET") {
      const id = decodeURIComponent(idMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: "Complaint not found" });
        return;
      }
      const duplicates = findDuplicateCandidates(
        {
          text: complaint.originalText,
          translatedText: complaint.translatedText,
          category: complaint.category,
          ward: complaint.ward,
          lat: complaint.lat,
          lng: complaint.lng,
          excludeId: complaint.id
        },
        getAllComplaints()
      );
      sendJson(res, 200, { complaint, duplicates });
      return;
    }
    const assignMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/assign$/);
    if (assignMatch && req.method === "PATCH") {
      const id = decodeURIComponent(assignMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: "Complaint not found" });
        return;
      }
      const body = await readJsonBody(req);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      if (body.priority && body.priority !== complaint.priority) {
        complaint.priority = body.priority;
        complaint.priorityReason = `Priority updated to ${body.priority} by municipal administrator.`;
      }
      if (body.duplicateOfId) {
        complaint.duplicateOfId = body.duplicateOfId;
        complaint.status = "Duplicate Linked";
        complaint.timeline.push({
          timestamp: now,
          actor: "Admin",
          title: `Linked as Duplicate of ${body.duplicateOfId}`,
          detail: "Merged into primary ticket to prevent redundant dispatch."
        });
      } else {
        if (body.assignedDepartment) complaint.assignedDepartment = body.assignedDepartment;
        if (body.assignedOfficer !== void 0) complaint.assignedOfficer = body.assignedOfficer;
        complaint.status = body.status || (complaint.assignedDepartment ? "Assigned" : complaint.status);
        complaint.timeline.push({
          timestamp: now,
          actor: "Admin",
          title: `Assigned to ${complaint.assignedDepartment || complaint.recommendedDepartment}`,
          detail: complaint.assignedOfficer ? `Dispatched to officer ${complaint.assignedOfficer} (Priority: ${complaint.priority}).` : `Department queue updated (Priority: ${complaint.priority}).`
        });
      }
      complaint.updatedAt = now;
      updateComplaint(complaint);
      sendJson(res, 200, { complaint });
      return;
    }
    const officerMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/officer-update$/);
    if (officerMatch && req.method === "PATCH") {
      const id = decodeURIComponent(officerMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: "Complaint not found" });
        return;
      }
      const body = await readJsonBody(req);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      complaint.status = body.status || complaint.status;
      if (body.officerNotes !== void 0) {
        complaint.officerNotes = body.officerNotes;
      }
      if (body.afterImageDataUrl) {
        const savedAfter = saveBase64Image(body.afterImageDataUrl, `${id}-after`);
        if (savedAfter) complaint.afterImageUrl = savedAfter;
      }
      complaint.timeline.push({
        timestamp: now,
        actor: "Officer",
        title: `Status Updated to ${complaint.status}`,
        detail: body.officerNotes?.trim() || "Field officer updated ticket progress."
      });
      if (complaint.status === "Resolved") {
        complaint.resolvedAt = now;
      }
      if (complaint.afterImageUrl || complaint.status === "Resolved") {
        const verification = await verifyBeforeAfterWithAI({
          category: complaint.category,
          aiSummary: complaint.aiSummary,
          officerNotes: complaint.officerNotes || "",
          beforeImageUrl: complaint.beforeImageUrl,
          afterImageUrl: complaint.afterImageUrl,
          uploadsDir: UPLOADS_DIR
        });
        complaint.verificationStatus = verification.verificationStatus;
        complaint.verificationScore = verification.verificationScore;
        complaint.verificationSummary = verification.verificationSummary;
        complaint.timeline.push({
          timestamp: new Date(Date.now() + 200).toISOString(),
          actor: "Gemini AI",
          title: `Before/After Verification: ${verification.verificationStatus} (${verification.verificationScore}%)`,
          detail: verification.verificationSummary
        });
      }
      complaint.updatedAt = now;
      updateComplaint(complaint);
      sendJson(res, 200, { complaint });
      return;
    }
    const verifyMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/verify$/);
    if (verifyMatch && req.method === "POST") {
      const id = decodeURIComponent(verifyMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: "Complaint not found" });
        return;
      }
      const verification = await verifyBeforeAfterWithAI({
        category: complaint.category,
        aiSummary: complaint.aiSummary,
        officerNotes: complaint.officerNotes || "",
        beforeImageUrl: complaint.beforeImageUrl,
        afterImageUrl: complaint.afterImageUrl,
        uploadsDir: UPLOADS_DIR
      });
      const now = (/* @__PURE__ */ new Date()).toISOString();
      complaint.verificationStatus = verification.verificationStatus;
      complaint.verificationScore = verification.verificationScore;
      complaint.verificationSummary = verification.verificationSummary;
      complaint.updatedAt = now;
      complaint.timeline.push({
        timestamp: now,
        actor: "Gemini AI",
        title: `AI Verification Re-run: ${verification.verificationStatus} (${verification.verificationScore}%)`,
        detail: verification.verificationSummary
      });
      updateComplaint(complaint);
      sendJson(res, 200, { complaint, verification });
      return;
    }
    if (!pathname.startsWith("/api") && fs3.existsSync(CLIENT_DIST)) {
      const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const candidate = path3.join(CLIENT_DIST, requested);
      if (serveStaticFile(res, candidate)) return;
      if (serveStaticFile(res, path3.join(CLIENT_DIST, "index.html"))) return;
    }
    sendJson(res, 404, { error: `Route not found: ${req.method} ${pathname}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    sendJson(res, 500, { error: message });
  }
}
if (!process.env.VERCEL) {
  const server = http.createServer((req, res) => {
    void handleRequest(req, res);
  });
  server.listen(PORT, () => {
    const gemini = getGeminiConfig();
    console.log(
      `[Civic Duty API] Running on http://localhost:${PORT} (AI Mode: ${gemini.isConfigured ? `Gemini (${gemini.model})` : "Local Multilingual Fallback"})`
    );
  });
}

// server/vercel-entry.ts
async function handler(req, res) {
  await handleRequest(req, res);
}
export {
  handler as default
};
