import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  UPLOADS_DIR,
  getAllComplaints,
  getComplaintById,
  getNextComplaintId,
  insertComplaint,
  seedInitialData,
  updateComplaint,
} from './db.ts';
import { findDuplicateCandidates } from './services/duplicateService.ts';
import {
  analyzeComplaintWithAI,
  getGeminiConfig,
  verifyBeforeAfterWithAI,
} from './services/geminiService.ts';
import type {
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  DepartmentName,
  Language,
  PriorityLevel,
} from './types.ts';

function loadEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();
seedInitialData();

const PORT = Number(process.env.PORT || 4000);
const CLIENT_DIST = path.resolve(process.cwd(), 'client', 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function sendJson(res: http.ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody<T>(req: http.IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const MAX_BYTES = 15 * 1024 * 1024;

    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8');
        resolve((text ? JSON.parse(text) : {}) as T);
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function saveBase64Image(dataUrl: string | null | undefined, prefix: string): string | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  if (process.env.VERCEL) {
    // Store data URL directly in serverless mode so images persist across stateless requests
    return dataUrl;
  }
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return null;
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt === 'svg+xml' ? 'svg' : rawExt;
  const fileName = `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  const buffer = Buffer.from(match[2], 'base64');
  fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}

function serveStaticFile(res: http.ServerResponse, filePath: string): boolean {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Access-Control-Allow-Origin': '*',
  });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

export async function handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  seedInitialData();
  if (!req.url) {
    sendJson(res, 400, { error: 'Missing URL' });
    return;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = parsedUrl.pathname;

  try {
    // Static uploaded assets
    if (pathname.startsWith('/uploads/') && req.method === 'GET') {
      const safeName = path.basename(pathname);
      if (serveStaticFile(res, path.join(UPLOADS_DIR, safeName))) return;
      sendJson(res, 404, { error: 'File not found' });
      return;
    }

    // Health & AI Status
    if (pathname === '/api/health' && req.method === 'GET') {
      const gemini = getGeminiConfig();
      sendJson(res, 200, {
        status: 'ok',
        aiMode: gemini.isConfigured ? 'gemini' : 'local-fallback',
        model: gemini.model,
        complaintsCount: getAllComplaints().length,
      });
      return;
    }

    // List Complaints with filters
    if (pathname === '/api/complaints' && req.method === 'GET') {
      let items = getAllComplaints();
      const status = parsedUrl.searchParams.get('status');
      const category = parsedUrl.searchParams.get('category');
      const priority = parsedUrl.searchParams.get('priority');
      const department = parsedUrl.searchParams.get('department');
      const ward = parsedUrl.searchParams.get('ward');
      const q = parsedUrl.searchParams.get('q')?.trim().toLowerCase();

      if (status && status !== 'All') items = items.filter((c) => c.status === status);
      if (category && category !== 'All') items = items.filter((c) => c.category === category);
      if (priority && priority !== 'All') items = items.filter((c) => c.priority === priority);
      if (department && department !== 'All') {
        items = items.filter(
          (c) => c.assignedDepartment === department || (!c.assignedDepartment && c.recommendedDepartment === department),
        );
      }
      if (ward && ward !== 'All') items = items.filter((c) => c.ward === ward);
      if (q) {
        items = items.filter(
          (c) =>
            c.id.toLowerCase().includes(q) ||
            c.aiSummary.toLowerCase().includes(q) ||
            c.originalText.toLowerCase().includes(q) ||
            c.address.toLowerCase().includes(q) ||
            c.ward.toLowerCase().includes(q) ||
            c.citizenName.toLowerCase().includes(q),
        );
      }
      sendJson(res, 200, { complaints: items });
      return;
    }

    // Live AI Preview & Duplicate Check
    if (pathname === '/api/ai/analyze' && req.method === 'POST') {
      const body = await readJsonBody<{
        text: string;
        language?: Language;
        imageDataUrl?: string | null;
        ward?: string;
        address?: string;
        lat?: number;
        lng?: number;
      }>(req);

      if (!body.text || !body.text.trim()) {
        sendJson(res, 400, { error: 'Complaint text is required for AI analysis.' });
        return;
      }

      const analysis = await analyzeComplaintWithAI({
        text: body.text,
        language: body.language,
        imageDataUrl: body.imageDataUrl,
        ward: body.ward,
        address: body.address,
      });

      const duplicates = findDuplicateCandidates(
        {
          text: body.text,
          translatedText: analysis.translatedText,
          category: analysis.category,
          ward: body.ward || 'Ward 4 - Shivajinagar',
          lat: Number(body.lat ?? 18.5204),
          lng: Number(body.lng ?? 73.8567),
        },
        getAllComplaints(),
      );

      sendJson(res, 200, { analysis, duplicates });
      return;
    }

    // Submit New Complaint
    if (pathname === '/api/complaints' && req.method === 'POST') {
      const body = await readJsonBody<{
        citizenName: string;
        citizenPhone?: string;
        language?: Language;
        originalText: string;
        ward: string;
        address: string;
        lat?: number;
        lng?: number;
        imageDataUrl?: string | null;
        linkDuplicateId?: string | null;
      }>(req);

      if (!body.originalText?.trim() || !body.citizenName?.trim()) {
        sendJson(res, 400, { error: 'Citizen name and complaint description are required.' });
        return;
      }

      const id = getNextComplaintId();
      const now = new Date().toISOString();
      const lat = Number(body.lat ?? 18.5204);
      const lng = Number(body.lng ?? 73.8567);

      const analysis = await analyzeComplaintWithAI({
        text: body.originalText,
        language: body.language,
        imageDataUrl: body.imageDataUrl,
        ward: body.ward,
        address: body.address,
      });

      const existing = getAllComplaints();
      const duplicates = findDuplicateCandidates(
        {
          text: body.originalText,
          translatedText: analysis.translatedText,
          category: analysis.category,
          ward: body.ward,
          lat,
          lng,
        },
        existing,
      );

      const topDup = duplicates[0] ?? null;
      const beforeImageUrl = saveBase64Image(body.imageDataUrl, `${id}-before`);

      const linkedId = body.linkDuplicateId || (topDup && topDup.similarityScore >= 85 ? topDup.id : null);
      const status: ComplaintStatus = body.linkDuplicateId ? 'Duplicate Linked' : 'Submitted';

      const langLabel =
        analysis.detectedLanguage === 'mr'
          ? 'Marathi'
          : analysis.detectedLanguage === 'hi'
            ? 'Hindi'
            : 'English';

      const timeline: ComplaintRecord['timeline'] = [
        {
          timestamp: now,
          actor: 'Citizen',
          title: `Complaint Registered (${langLabel})`,
          detail: `Submitted for ${body.address}, ${body.ward}.`,
        },
        {
          timestamp: new Date(Date.now() + 200).toISOString(),
          actor: 'Gemini AI',
          title: `Triaged (${analysis.aiEngine === 'gemini' ? 'Gemini AI' : 'Local AI'})`,
          detail: `Category: ${analysis.category} • Priority: ${analysis.priority} • Recommended: ${analysis.recommendedDepartment}.`,
        },
      ];

      if (linkedId) {
        timeline.push({
          timestamp: new Date(Date.now() + 400).toISOString(),
          actor: 'Gemini AI',
          title: `Duplicate Detected (${topDup?.similarityScore ?? 85}% match)`,
          detail: `Flagged similarity with ${linkedId}.`,
        });
      }

      const record: ComplaintRecord = {
        id,
        citizenName: body.citizenName.trim(),
        citizenPhone: (body.citizenPhone || '+91 98000 00000').trim(),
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
        ward: body.ward || 'Ward 4 - Shivajinagar',
        address: body.address || 'City Center',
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
        resolvedAt: null,
      };

      insertComplaint(record);
      sendJson(res, 201, { complaint: record, duplicates });
      return;
    }

    // Analytics & Heatmap Insights
    if (pathname === '/api/analytics' && req.method === 'GET') {
      const all = getAllComplaints();
      const total = all.length;
      const resolved = all.filter((c) => c.status === 'Resolved').length;
      const criticalOrHigh = all.filter((c) => c.priority === 'Critical' || c.priority === 'High').length;
      const duplicatesFlagged = all.filter((c) => Boolean(c.duplicateOfId) || c.status === 'Duplicate Linked').length;

      const byCategory: Record<string, number> = {};
      const byStatus: Record<string, number> = {};
      const byPriority: Record<string, number> = {};
      const byWard: Record<string, { total: number; open: number; critical: number; topCategory: string; categories: Record<string, number> }> = {};

      for (const c of all) {
        byCategory[c.category] = (byCategory[c.category] ?? 0) + 1;
        byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
        byPriority[c.priority] = (byPriority[c.priority] ?? 0) + 1;

        if (!byWard[c.ward]) {
          byWard[c.ward] = { total: 0, open: 0, critical: 0, topCategory: c.category, categories: {} };
        }
        const w = byWard[c.ward];
        w.total++;
        if (c.status !== 'Resolved' && c.status !== 'Duplicate Linked') w.open++;
        if (c.priority === 'Critical' || c.priority === 'High') w.critical++;
        w.categories[c.category] = (w.categories[c.category] ?? 0) + 1;
        let bestCat = c.category;
        let bestCount = 0;
        for (const [cat, cnt] of Object.entries(w.categories)) {
          if (cnt > bestCount) {
            bestCount = cnt;
            bestCat = cat as ComplaintCategory;
          }
        }
        w.topCategory = bestCat;
      }

      const resolvedRecords = all.filter((c) => c.resolvedAt);
      const avgResolutionHours =
        resolvedRecords.length > 0
          ? Math.round(
              resolvedRecords.reduce((acc, c) => {
                const diff = new Date(c.resolvedAt!).getTime() - new Date(c.createdAt).getTime();
                return acc + Math.max(1, diff / 3600_000);
              }, 0) / resolvedRecords.length,
            )
          : 0;

      const heatmapPoints = all.map((c) => ({
        id: c.id,
        lat: c.lat,
        lng: c.lng,
        ward: c.ward,
        category: c.category,
        priority: c.priority,
        status: c.status,
        aiSummary: c.aiSummary,
        weight: c.priority === 'Critical' ? 1.0 : c.priority === 'High' ? 0.8 : c.priority === 'Medium' ? 0.55 : 0.35,
      }));

      const hotspots = Object.entries(byWard)
        .map(([ward, data]) => ({ ward, ...data }))
        .sort((a, b) => b.total - a.total);

      sendJson(res, 200, {
        summary: {
          total,
          open: all.filter((c) => c.status !== 'Resolved' && c.status !== 'Duplicate Linked').length,
          resolved,
          criticalOrHigh,
          duplicatesFlagged,
          avgResolutionHours,
        },
        byCategory,
        byStatus,
        byPriority,
        hotspots,
        heatmapPoints,
      });
      return;
    }

    // Single Complaint Routes (/api/complaints/:id...)
    const idMatch = pathname.match(/^\/api\/complaints\/([^/]+)$/);
    if (idMatch && req.method === 'GET') {
      const id = decodeURIComponent(idMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: 'Complaint not found' });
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
          excludeId: complaint.id,
        },
        getAllComplaints(),
      );
      sendJson(res, 200, { complaint, duplicates });
      return;
    }

    const assignMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/assign$/);
    if (assignMatch && req.method === 'PATCH') {
      const id = decodeURIComponent(assignMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: 'Complaint not found' });
        return;
      }

      const body = await readJsonBody<{
        assignedDepartment?: DepartmentName;
        assignedOfficer?: string;
        priority?: PriorityLevel;
        status?: ComplaintStatus;
        duplicateOfId?: string | null;
      }>(req);

      const now = new Date().toISOString();
      if (body.priority && body.priority !== complaint.priority) {
        complaint.priority = body.priority;
        complaint.priorityReason = `Priority updated to ${body.priority} by municipal administrator.`;
      }

      if (body.duplicateOfId) {
        complaint.duplicateOfId = body.duplicateOfId;
        complaint.status = 'Duplicate Linked';
        complaint.timeline.push({
          timestamp: now,
          actor: 'Admin',
          title: `Linked as Duplicate of ${body.duplicateOfId}`,
          detail: 'Merged into primary ticket to prevent redundant dispatch.',
        });
      } else {
        if (body.assignedDepartment) complaint.assignedDepartment = body.assignedDepartment;
        if (body.assignedOfficer !== undefined) complaint.assignedOfficer = body.assignedOfficer;
        complaint.status = body.status || (complaint.assignedDepartment ? 'Assigned' : complaint.status);
        complaint.timeline.push({
          timestamp: now,
          actor: 'Admin',
          title: `Assigned to ${complaint.assignedDepartment || complaint.recommendedDepartment}`,
          detail: complaint.assignedOfficer
            ? `Dispatched to officer ${complaint.assignedOfficer} (Priority: ${complaint.priority}).`
            : `Department queue updated (Priority: ${complaint.priority}).`,
        });
      }

      complaint.updatedAt = now;
      updateComplaint(complaint);
      sendJson(res, 200, { complaint });
      return;
    }

    const officerMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/officer-update$/);
    if (officerMatch && req.method === 'PATCH') {
      const id = decodeURIComponent(officerMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: 'Complaint not found' });
        return;
      }

      const body = await readJsonBody<{
        status: ComplaintStatus;
        officerNotes?: string;
        afterImageDataUrl?: string | null;
      }>(req);

      const now = new Date().toISOString();
      complaint.status = body.status || complaint.status;
      if (body.officerNotes !== undefined) {
        complaint.officerNotes = body.officerNotes;
      }

      if (body.afterImageDataUrl) {
        const savedAfter = saveBase64Image(body.afterImageDataUrl, `${id}-after`);
        if (savedAfter) complaint.afterImageUrl = savedAfter;
      }

      complaint.timeline.push({
        timestamp: now,
        actor: 'Officer',
        title: `Status Updated to ${complaint.status}`,
        detail: body.officerNotes?.trim() || 'Field officer updated ticket progress.',
      });

      if (complaint.status === 'Resolved') {
        complaint.resolvedAt = now;
      }

      if (complaint.afterImageUrl || complaint.status === 'Resolved') {
        const verification = await verifyBeforeAfterWithAI({
          category: complaint.category,
          aiSummary: complaint.aiSummary,
          officerNotes: complaint.officerNotes || '',
          beforeImageUrl: complaint.beforeImageUrl,
          afterImageUrl: complaint.afterImageUrl,
          uploadsDir: UPLOADS_DIR,
        });
        complaint.verificationStatus = verification.verificationStatus;
        complaint.verificationScore = verification.verificationScore;
        complaint.verificationSummary = verification.verificationSummary;
        complaint.timeline.push({
          timestamp: new Date(Date.now() + 200).toISOString(),
          actor: 'Gemini AI',
          title: `Before/After Verification: ${verification.verificationStatus} (${verification.verificationScore}%)`,
          detail: verification.verificationSummary,
        });
      }

      complaint.updatedAt = now;
      updateComplaint(complaint);
      sendJson(res, 200, { complaint });
      return;
    }

    const verifyMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/verify$/);
    if (verifyMatch && req.method === 'POST') {
      const id = decodeURIComponent(verifyMatch[1]);
      const complaint = getComplaintById(id);
      if (!complaint) {
        sendJson(res, 404, { error: 'Complaint not found' });
        return;
      }

      const verification = await verifyBeforeAfterWithAI({
        category: complaint.category,
        aiSummary: complaint.aiSummary,
        officerNotes: complaint.officerNotes || '',
        beforeImageUrl: complaint.beforeImageUrl,
        afterImageUrl: complaint.afterImageUrl,
        uploadsDir: UPLOADS_DIR,
      });

      const now = new Date().toISOString();
      complaint.verificationStatus = verification.verificationStatus;
      complaint.verificationScore = verification.verificationScore;
      complaint.verificationSummary = verification.verificationSummary;
      complaint.updatedAt = now;
      complaint.timeline.push({
        timestamp: now,
        actor: 'Gemini AI',
        title: `AI Verification Re-run: ${verification.verificationStatus} (${verification.verificationScore}%)`,
        detail: verification.verificationSummary,
      });

      updateComplaint(complaint);
      sendJson(res, 200, { complaint, verification });
      return;
    }

    // Serve built frontend if present
    if (!pathname.startsWith('/api') && fs.existsSync(CLIENT_DIST)) {
      const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const candidate = path.join(CLIENT_DIST, requested);
      if (serveStaticFile(res, candidate)) return;
      if (serveStaticFile(res, path.join(CLIENT_DIST, 'index.html'))) return;
    }

    sendJson(res, 404, { error: `Route not found: ${req.method} ${pathname}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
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
      `[Civic Duty API] Running on http://localhost:${PORT} (AI Mode: ${
        gemini.isConfigured ? `Gemini (${gemini.model})` : 'Local Multilingual Fallback'
      })`,
    );
  });
}
