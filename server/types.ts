export type Language = 'en' | 'hi' | 'mr';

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

export interface BeforeAfterResult {
  verificationStatus: VerificationStatus;
  verificationScore: number;
  verificationSummary: string;
  aiEngine: 'gemini' | 'local-fallback';
}
