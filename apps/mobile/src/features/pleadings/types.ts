// ─── Pleading Types ────────────────────────────────────────

export type PleadingCategory =
  | 'motion'
  | 'complaint'
  | 'petition'
  | 'answer'
  | 'memorandum'
  | 'appeal'
  | 'contract'
  | 'affidavit'
  | 'letter'
  | 'opinion'
  | 'corporate_document'
  | 'regulatory_filing'
  | 'policy'
  | 'other';

export type PleadingStatus = 'pending' | 'generating' | 'completed' | 'failed';

// ─── Structured Output ────────────────────────────────────

export interface CitationRef {
  sourceId: string;
  sectionId?: string | null;
  text: string;
}

export interface PleadingTemplateSection {
  key: string;
  label: string;
  description: string;
  required: boolean;
  inputType: 'text' | 'textarea' | 'select' | 'date' | 'party_list';
  options?: string[];
}

export interface PleadingTemplateJson {
  sections: PleadingTemplateSection[];
  outputFormat: string;
  /** Controlling Philippine law the skill rests on. */
  authorities?: string[];
  /** What counsel must verify before filing, signing or sending. */
  verifyChecklist?: string[];
}

// ─── Practice Areas ────────────────────────────────────────

export type PracticeAreaGroupKey = 'core' | 'business' | 'specialized';

export interface PracticeArea {
  key: string;
  label: string;
  group: PracticeAreaGroupKey;
  description: string;
  templateCount: number;
}

export interface PracticeAreaCatalog {
  groups: { key: PracticeAreaGroupKey; label: string }[];
  areas: PracticeArea[];
}

export interface TemplateFilters {
  category?: string;
  practiceArea?: string;
  /** Search text; sent only when at least 2 characters. */
  q?: string;
}

export interface PleadingSectionOutput {
  key: string;
  heading: string;
  content: string;
  citations: CitationRef[];
}

export interface PleadingGeneratedOutput {
  title: string;
  sections: PleadingSectionOutput[];
}

// ─── Templates ─────────────────────────────────────────────

export interface PleadingTemplateListItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  practiceArea: string;
  court: string | null;
  description: string | null;
  isActive: boolean;
}

export interface PleadingTemplateDetail extends PleadingTemplateListItem {
  templateJson: PleadingTemplateJson;
}

// ─── List / Detail ─────────────────────────────────────────

export interface PleadingListItem {
  id: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  matterId: string | null;
  matter?: { id: string; title: string } | null;
  template: { id: string; name: string; category: string };
}

export interface PleadingDetail extends PleadingListItem {
  inputData: Record<string, unknown>;
  generatedOutput: PleadingGeneratedOutput | null;
  citationsJson: CitationRef[];
  modelRunId: string | null;
  userId: string;
  organizationId: string;
}

// ─── API Responses ─────────────────────────────────────────

export interface PleadingListResponse {
  success: boolean;
  data: PleadingListItem[];
  meta: {
    hasNext: boolean;
    nextCursor?: string;
    limit: number;
  };
}

export interface PleadingDetailResponse {
  success: boolean;
  data: PleadingDetail;
}

export interface PleadingTemplateListResponse {
  success: boolean;
  data: PleadingTemplateListItem[];
}

export interface PleadingTemplateDetailResponse {
  success: boolean;
  data: PleadingTemplateDetail;
}

// ─── Input Types ───────────────────────────────────────────

export interface GeneratePleadingInput {
  templateId: string;
  inputData: Record<string, unknown>;
  contextQuery?: string;
  matterId?: string;
}

// ─── Filter Types ──────────────────────────────────────────

export interface PleadingFilters {
  status?: string;
  templateId?: string;
  category?: string;
  practiceArea?: string;
  matterId?: string;
  cursor?: string;
  limit?: number;
}

// ─── Display Helpers ───────────────────────────────────────

export const PLEADING_CATEGORY_LABELS: Record<string, string> = {
  motion: 'Motion',
  complaint: 'Complaint',
  petition: 'Petition',
  answer: 'Answer',
  memorandum: 'Memorandum',
  appeal: 'Appeal',
  contract: 'Contract / Deed',
  affidavit: 'Affidavit',
  letter: 'Letter',
  opinion: 'Legal Opinion',
  corporate_document: 'Corporate Document',
  regulatory_filing: 'Regulatory Filing',
  policy: 'Policy',
  other: 'Other',
};
