/**
 * Turns a generated drafting-skill output into a format-neutral layout model
 * that follows Philippine drafting conventions. The DOCX and PDF renderers
 * (draft-renderers.ts) only draw these blocks; every legal-format decision
 * lives here so it can be tested without opening a file.
 *
 * Page format: the Efficient Use of Paper Rule (A.M. No. 11-9-4-SC) — 8.5" x
 * 13" paper, 14-point font, margins 1.5" left / 1.2" top / 1.0" right /
 * 1.0" bottom, single-spaced with 1.5 spacing between paragraphs, pages
 * numbered consecutively. Applied to every draft: it is the court-bound
 * standard and the paper Philippine instruments are commonly executed on.
 */

export interface DraftTemplateSection {
  key: string;
  label: string;
  inputType: string;
}

export interface DraftExportData {
  templateName: string;
  category: string;
  templateSections: DraftTemplateSection[];
  authorities: string[];
  verifyChecklist: string[];
  inputData: Record<string, unknown>;
  title: string;
  sections: { key: string; heading: string; content: string }[];
  citations: { text: string }[];
  matterTitle?: string | null;
  generatedAt: Date;
}

export type Align = 'left' | 'center' | 'right' | 'justify';

export type DraftBlock =
  | {
      kind: 'caption';
      headerLines: string[];
      left: { names: string[]; designation: string } | null;
      right: { names: string[]; designation: string } | null;
      docketLines: string[];
    }
  | { kind: 'title'; text: string }
  | { kind: 'heading'; text: string; align: Align }
  | { kind: 'paragraph'; text: string; align: Align; firstLineIndent: boolean }
  | {
      kind: 'lines';
      lines: string[];
      align: Align;
      bold?: boolean;
      /** Start at the middle of the text column (signature blocks). */
      rightHalf?: boolean;
    }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'pageBreak' };

export interface DraftLayout {
  documentTitle: string;
  blocks: DraftBlock[];
  /** Short, file-name-safe stem. */
  fileStem: string;
}

export const DRAFT_PAGE = {
  // inches
  width: 8.5,
  height: 13,
  margins: { left: 1.5, top: 1.2, right: 1.0, bottom: 1.0 },
  fontSizePt: 14,
  /** Space after a paragraph, in points: half a 14-pt line on top of single spacing. */
  paragraphAfterPt: 7,
} as const;

/** Categories filed in a court or quasi-judicial body — these get a caption. */
const COURT_CATEGORIES = new Set([
  'motion',
  'complaint',
  'petition',
  'answer',
  'memorandum',
  'appeal',
]);

const CAPTION_KEYS = new Set(['court', 'case_number', 'caption', 'docket_number']);
const CAPTION_HEADINGS = /^(caption|court|case (no\.?|number)|docket( number)?|parties)$/i;

const SIGNATURE_RE = /signature|counsel for|roll of attorneys|roll no\.?|attorney for/i;
const JURAT_RE = /subscribed and sworn/i;
const ACKNOWLEDGMENT_RE = /acknowledg(e)?ment|before me, a notary public/i;
const TESTIMONIUM_RE = /in witness whereof/i;

/**
 * Inline source markers the generator writes into prose, e.g.
 * "[SOURCE 1b2c…§9f8e…]" or "[1b2c…§9f8e…]". They point into Libertasian's
 * corpus and mean nothing on a filed paper; sources go to the notes page.
 */
const SOURCE_MARKER_RE =
  /\s?\[(?:SOURCE[\s_:]*)?(?:[0-9a-f]{8}-[0-9a-f-]{27,}|SOURCE_ID)(?:§[^\]]*)?\]/gi;

export function stripSourceMarkers(text: string): string {
  return text.replace(SOURCE_MARKER_RE, '').replace(/[ \t]+\n/g, '\n').trim();
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(asText).filter(Boolean).join('\n');
  if (value == null) return '';
  return String(value).trim();
}

function splitNames(value: unknown): string[] {
  return asText(value)
    .split(/\n|;/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** "Plaintiff(s)" → "Plaintiff"; "Defendant/s" → "Defendant". */
function designationFrom(label: string, count: number): string {
  const base = label
    .replace(/\(s\)|\/s\b/gi, '')
    .replace(/\b(name|names|details)\b/gi, '')
    .trim();
  if (!base) return '';
  return count > 1 && !/s$/i.test(base) ? `${base}s` : base;
}

function paragraphsOf(content: string): string[] {
  return stripSourceMarkers(content)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function sanitizeStem(text: string): string {
  return text.replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/\s+/g, '-').slice(0, 80) || 'draft';
}

function buildCaption(data: DraftExportData): DraftBlock {
  const court = asText(data.inputData['court']);
  const headerLines = ['REPUBLIC OF THE PHILIPPINES'];
  headerLines.push(...(court ? court.split(/\n|,\s*(?=branch)/i).map((l) => l.trim().toUpperCase()) : ['[COURT / TRIBUNAL]']));

  const partySections = data.templateSections.filter((s) => s.inputType === 'party_list');
  const sides = partySections
    .map((s) => {
      const names = splitNames(data.inputData[s.key]);
      return names.length ? { names, designation: designationFrom(s.label, names.length) } : null;
    })
    .filter((s): s is { names: string[]; designation: string } => s !== null);

  const caseNumber = asText(data.inputData['case_number'] ?? data.inputData['docket_number']);
  const docketLines = [caseNumber || 'Case No. ____________'];

  return {
    kind: 'caption',
    headerLines,
    left: sides[0] ?? null,
    right: sides[1] ?? null,
    docketLines,
  };
}

function counselBlock(): DraftBlock {
  return {
    kind: 'lines',
    align: 'left',
    rightHalf: true,
    lines: [
      '[NAME OF COUNSEL]',
      'Counsel for [party]',
      '[Address]',
      'Roll of Attorneys No. ______',
      'PTR No. ______ / [date] / [place]',
      'IBP No. ______ / [date] / [chapter]',
      'MCLE Compliance No. ______ / [date]',
      'Email: ______  |  Tel.: ______',
    ],
  };
}

function juratBlock(place: string): DraftBlock[] {
  return [
    { kind: 'lines', align: 'right', lines: ['____________________________', 'Affiant'] },
    {
      kind: 'paragraph',
      align: 'justify',
      firstLineIndent: true,
      text:
        `SUBSCRIBED AND SWORN to before me this ___ day of __________ 20__ in ${place || '__________'}, ` +
        'affiant exhibiting to me competent evidence of identity, ____________, issued on __________ at __________.',
    },
    { kind: 'lines', align: 'right', lines: ['____________________________', 'Notary Public'] },
    { kind: 'lines', align: 'left', lines: ['Doc. No. ____;', 'Page No. ____;', 'Book No. ____;', 'Series of 20__.'] },
  ];
}

function partySignatureBlock(): DraftBlock[] {
  return [
    {
      kind: 'paragraph',
      align: 'justify',
      firstLineIndent: true,
      text: 'IN WITNESS WHEREOF, the parties have signed this instrument on the date and at the place first above written.',
    },
    { kind: 'lines', align: 'left', lines: ['____________________________', '[FIRST PARTY]'] },
    { kind: 'lines', align: 'left', rightHalf: true, lines: ['____________________________', '[SECOND PARTY]'] },
    { kind: 'lines', align: 'center', lines: ['SIGNED IN THE PRESENCE OF:'] },
    { kind: 'lines', align: 'left', lines: ['____________________________', 'Witness'] },
    { kind: 'lines', align: 'left', rightHalf: true, lines: ['____________________________', 'Witness'] },
  ];
}

function acknowledgmentBlock(place: string): DraftBlock[] {
  return [
    { kind: 'heading', align: 'center', text: 'ACKNOWLEDGMENT' },
    {
      kind: 'lines',
      align: 'left',
      lines: ['REPUBLIC OF THE PHILIPPINES )', `${(place || '__________').toUpperCase()} ) S.S.`],
    },
    {
      kind: 'paragraph',
      align: 'justify',
      firstLineIndent: true,
      text:
        `BEFORE ME, a Notary Public for and in ${place || '__________'}, this ___ day of __________ 20__, ` +
        'personally appeared the parties named below, known to me through competent evidence of identity, ' +
        'who acknowledged that they executed the foregoing instrument as their free and voluntary act and deed, ' +
        'and, where they sign for an entity, that they are duly authorized to do so. This instrument, ' +
        'including this page, consists of ___ pages, signed by the parties and their witnesses on each page.',
    },
    { kind: 'paragraph', align: 'justify', firstLineIndent: true, text: 'WITNESS MY HAND AND SEAL on the date and place first above written.' },
    { kind: 'lines', align: 'right', lines: ['____________________________', 'Notary Public'] },
    { kind: 'lines', align: 'left', lines: ['Doc. No. ____;', 'Page No. ____;', 'Book No. ____;', 'Series of 20__.'] },
  ];
}

function notesPage(data: DraftExportData): DraftBlock[] {
  const generated = data.generatedAt.toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const blocks: DraftBlock[] = [
    { kind: 'pageBreak' },
    { kind: 'heading', align: 'center', text: 'DRAFTING NOTES — REMOVE BEFORE FILING OR SIGNING' },
    {
      kind: 'paragraph',
      align: 'justify',
      firstLineIndent: false,
      text:
        `AI-generated first draft from the "${data.templateName}" skill, exported from LIBERTASIAN on ${generated}` +
        (data.matterTitle ? ` (matter: ${data.matterTitle})` : '') +
        '. It is not legal advice. A licensed Philippine lawyer must verify every fact, citation and ' +
        'period against current law and the applicable rules before it is filed, signed, notarized or sent.',
    },
  ];
  if (data.authorities.length) {
    blocks.push({ kind: 'heading', align: 'left', text: 'Controlling law named by the skill' });
    blocks.push({ kind: 'bullets', items: data.authorities });
  }
  if (data.verifyChecklist.length) {
    blocks.push({ kind: 'heading', align: 'left', text: 'Verify before filing or signing' });
    blocks.push({ kind: 'bullets', items: data.verifyChecklist.map((c) => `☐ ${c}`) });
  }
  const sources = data.citations.map((c) => c.text.trim()).filter(Boolean);
  if (sources.length) {
    blocks.push({ kind: 'heading', align: 'left', text: 'Sources the draft relied on' });
    blocks.push({ kind: 'bullets', items: [...new Set(sources)] });
  }
  return blocks;
}

export function buildDraftLayout(data: DraftExportData): DraftLayout {
  const blocks: DraftBlock[] = [];
  const isCourt = COURT_CATEGORIES.has(data.category);
  const title = (data.title || data.templateName).trim().toUpperCase();

  const partyKeys = new Set(
    data.templateSections.filter((s) => s.inputType === 'party_list').map((s) => s.key),
  );

  if (isCourt) {
    blocks.push(buildCaption(data));
  } else if (data.category === 'affidavit') {
    const place = asText(data.inputData['place_of_execution']) || '__________';
    blocks.push({
      kind: 'lines',
      align: 'left',
      lines: ['REPUBLIC OF THE PHILIPPINES )', `${place.toUpperCase()} ) S.S.`],
    });
  } else if (data.category === 'regulatory_filing' && asText(data.inputData['court'])) {
    blocks.push({
      kind: 'lines',
      align: 'center',
      bold: true,
      lines: ['REPUBLIC OF THE PHILIPPINES', asText(data.inputData['court']).toUpperCase()],
    });
  }

  if (data.category !== 'letter') {
    blocks.push({ kind: 'title', text: title });
  }

  const headingAlign: Align = isCourt || data.category === 'affidavit' ? 'center' : 'left';
  const bodySections = data.sections.filter((s) => {
    if (isCourt && (CAPTION_KEYS.has(s.key) || partyKeys.has(s.key))) return false;
    if (isCourt && CAPTION_HEADINGS.test(s.heading.trim())) return false;
    return paragraphsOf(s.content).length > 0;
  });

  for (const section of bodySections) {
    const heading = section.heading.trim();
    if (heading && heading.toUpperCase() !== title) {
      blocks.push({ kind: 'heading', align: headingAlign, text: heading.toUpperCase() });
    }
    for (const para of paragraphsOf(section.content)) {
      blocks.push({ kind: 'paragraph', align: 'justify', firstLineIndent: data.category !== 'letter', text: para });
    }
  }

  const allText = data.sections.map((s) => `${s.key} ${s.heading} ${s.content}`).join('\n');
  const place = asText(data.inputData['place_of_execution']);

  if (isCourt && !SIGNATURE_RE.test(allText)) {
    blocks.push({ kind: 'lines', align: 'left', lines: [`[City], [date].`] });
    blocks.push(counselBlock());
  }
  if (data.category === 'affidavit' && !JURAT_RE.test(allText)) {
    blocks.push(...juratBlock(place));
  }
  if (data.category === 'contract' && !TESTIMONIUM_RE.test(allText) && !SIGNATURE_RE.test(allText)) {
    blocks.push(...partySignatureBlock());
  }
  if (data.category === 'contract' && !ACKNOWLEDGMENT_RE.test(allText)) {
    blocks.push(...acknowledgmentBlock(place));
  }

  blocks.push(...notesPage(data));

  return { documentTitle: title, blocks, fileStem: sanitizeStem(data.title || data.templateName) };
}
