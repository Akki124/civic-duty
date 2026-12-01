export type Language = 'en' | 'hi' | 'mr';

export type PortalTab = 'overview' | 'citizen' | 'admin' | 'officer';

export type ComplaintCategory =
  | 'Potholes & Road Damage'
  | 'Garbage & Sanitation'
  | 'Water Leakage & Supply'
  | 'Drainage & Sewage'
  | 'Streetlights & Electrical'
  | 'Public Parks & Encroachment'
  | 'Other';

export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type ComplaintStatus =
  | 'Submitted'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Duplicate Linked';

export type DepartmentName =
  | 'Public Works (PWD)'
  | 'Solid Waste Management'
  | 'Water Supply Board'
  | 'Stormwater & Drainage'
  | 'Streetlight & Electrical'
  | 'Parks & Urban Forestry'
  | 'Municipal General Cell';

export type VerificationStatus = 'Pending' | 'Verified' | 'Needs Review';

export interface TimelineEvent {
  timestamp: string;
  actor: 'Citizen' | 'Gemini AI' | 'Admin' | 'Officer';
  title: string;
  detail: string;
}

export interface ComplaintRecord {
  id: string;
  citizenName: string;
  citizenPhone: string;
  language: Language;
  originalText: string;
  translatedText: string;
  aiSummary: string;
  category: ComplaintCategory;
  priority: PriorityLevel;
  priorityReason: string;
  recommendedDepartment: DepartmentName;
  assignedDepartment: DepartmentName | null;
  assignedOfficer: string | null;
  status: ComplaintStatus;
  ward: string;
  address: string;
  lat: number;
  lng: number;
  beforeImageUrl: string | null;
  afterImageUrl: string | null;
  aiImageObservation: string | null;
  verificationStatus: VerificationStatus | null;
  verificationScore: number | null;
  verificationSummary: string | null;
  duplicateOfId: string | null;
  duplicateConfidence: number | null;
  aiEngine: 'gemini' | 'local-fallback';
  officerNotes: string | null;
  timeline: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface DuplicateCandidate {
  id: string;
  aiSummary: string;
  category: ComplaintCategory;
  ward: string;
  address: string;
  status: ComplaintStatus;
  distanceMeters: number;
  similarityScore: number;
  reason: string;
}

export interface AIAnalysisResult {
  translatedText: string;
  aiSummary: string;
  category: ComplaintCategory;
  priority: PriorityLevel;
  priorityReason: string;
  recommendedDepartment: DepartmentName;
  aiImageObservation: string | null;
  detectedLanguage: Language;
  aiEngine: 'gemini' | 'local-fallback';
}

export interface AnalyticsResponse {
  summary: {
    total: number;
    open: number;
    resolved: number;
    criticalOrHigh: number;
    duplicatesFlagged: number;
    avgResolutionHours: number;
  };
  byCategory: Record<string, number>;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  hotspots: Array<{
    ward: string;
    total: number;
    open: number;
    critical: number;
    topCategory: string;
  }>;
  heatmapPoints: Array<{
    id: string;
    lat: number;
    lng: number;
    ward: string;
    category: ComplaintCategory;
    priority: PriorityLevel;
    status: ComplaintStatus;
    aiSummary: string;
    weight: number;
  }>;
}

export const WARDS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Ward 1 - Aundh', lat: 18.5586, lng: 73.8075 },
  { name: 'Ward 2 - Kothrud', lat: 18.5074, lng: 73.8077 },
  { name: 'Ward 3 - Karve Nagar', lat: 18.4902, lng: 73.8224 },
  { name: 'Ward 4 - Shivajinagar', lat: 18.5262, lng: 73.8415 },
  { name: 'Ward 5 - Viman Nagar', lat: 18.5679, lng: 73.9143 },
  { name: 'Ward 6 - Koregaon Park', lat: 18.5362, lng: 73.8939 },
  { name: 'Ward 7 - Hadapsar', lat: 18.5018, lng: 73.926 },
  { name: 'Ward 8 - Kondhwa', lat: 18.4694, lng: 73.889 },
];

export const DEPARTMENTS: Array<{ name: DepartmentName; leadOfficer: string }> = [
  { name: 'Public Works (PWD)', leadOfficer: 'Er. Rajesh Kulkarni' },
  { name: 'Solid Waste Management', leadOfficer: 'Sunita Jadhav' },
  { name: 'Water Supply Board', leadOfficer: 'Vikram Gokhale' },
  { name: 'Stormwater & Drainage', leadOfficer: 'Prashant Deshpande' },
  { name: 'Streetlight & Electrical', leadOfficer: 'Mahesh Shinde' },
  { name: 'Parks & Urban Forestry', leadOfficer: 'Anil Sawant' },
  { name: 'Municipal General Cell', leadOfficer: 'Deepak Chavan' },
];
