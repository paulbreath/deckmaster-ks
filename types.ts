
export type InvestorPersonaId = 'friendly-angel' | 'tier1-vc' | 'corporate-vc' | 'skeptical-analyst' | 'hard-mode';
export type Language = 'en' | 'zh';
export type VisualStyle = 'minimal' | 'tech' | 'professional' | 'creative';

export interface Slide {
  title: string;
  content: string[];
  speakerNotes: string;
  imagePrompt?: string;
}

export interface IdeaAnalysis {
  isValid: boolean;
  validationMessage: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  refinedOneLiner: string;
  strategicAngle: string;
}

export interface ProjectDetails {
  name: string;
  oneLiner: string;
  targetMarket: string;
  highlights: string;
  businessModel: string;
  traction: string;
  ask: string;
  visualStyle?: VisualStyle;
  slides?: Slide[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

export interface FeedbackScores {
  clarity: number;
  logic: number;
  marketPotential: number;
  executionStrategy: number;
  investmentAppeal: number;
}

export interface FeedbackReport {
  readinessScore: number;
  scores: FeedbackScores;
  rejectionReasons: string[];
  risks: string[];
  improvements: string[];
  closingThoughts: string;
}

export interface GeneratedContent {
  type: 'cold-email' | 'script';
  content: string;
}

// --- Outreach Module Types ---

export type ContactMethodType = 'contact_form' | 'pitch_email' | 'role_email' | 'pattern_email';

export interface ContactMethod {
  type: ContactMethodType;
  value: string; // URL or Email
  notes?: string;
}

export type InvestorTier = 'tier_1' | 'tier_2' | 'tier_3' | 'tier_4';

export interface InvestmentFirm {
  id: string;
  name: string;
  tier: InvestorTier; // Tier 1 (Pure), Tier 2 (Tech), Tier 3 (Strategic), Tier 4 (Regional)
  website: string;
  focus_industries: string[]; // e.g., 'gaming', 'saas'
  focus_sub_industries: string[];
  stages: string[]; // 'Seed', 'Series A'
  regions: string[];
  investment_thesis: string;
  exclusion_rules: string[];
  priority_score: number; // Internal quality score of the firm
  contact_methods: ContactMethod[];
}

export interface InvestorMatch {
  firmId: string;
  matchScore: number; // 0-100
  reason: string; // "Strong fit because..."
  dealBreakers: string[]; // "Reject because..."
  decision: 'allow' | 'reject';
}

export type OutreachStatus = 'pending' | 'drafted' | 'sent' | 'replied' | 'rejected';

export interface OutreachState {
  firmId: string;
  status: OutreachStatus;
  draftSubject?: string;
  draftContent?: string;
  lastUpdated: number;
}

export type AppState = 'onboarding' | 'deck-building' | 'simulation' | 'report' | 'outreach';
