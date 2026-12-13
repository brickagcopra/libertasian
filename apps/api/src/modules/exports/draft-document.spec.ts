import {
  buildDraftLayout,
  stripSourceMarkers,
  type DraftBlock,
  type DraftExportData,
} from './draft-document';

const base: DraftExportData = {
  templateName: 'Complaint for Sum of Money',
  category: 'complaint',
  templateSections: [
    { key: 'court', label: 'Court', inputType: 'text' },
    { key: 'parties_plaintiff', label: 'Plaintiff(s)', inputType: 'party_list' },
    { key: 'parties_defendant', label: 'Defendant(s)', inputType: 'party_list' },
  ],
  authorities: ['Civil Code, Art. 1169'],
  verifyChecklist: ['Pay docket fees'],
  inputData: {
    court: 'Regional Trial Court\nBranch 45, Manila',
    case_number: 'Civil Case No. 123',
    parties_plaintiff: 'Juan dela Cruz',
    parties_defendant: 'ABC Corp.\nXYZ Inc.',
  },
  title: 'Complaint for Sum of Money',
  sections: [
    { key: 'court', heading: 'Court', content: 'REGIONAL TRIAL COURT' },
    { key: 'parties_plaintiff', heading: 'Plaintiff', content: 'Juan dela Cruz' },
    { key: 'facts', heading: 'Allegations', content: '1. First.\n\n2. Second [SOURCE 1b2c3d4e-1111-4222-8333-444455556666§9f8e7d6c-1111-4222-8333-444455556666].' },
    { key: 'prayer', heading: 'Prayer', content: 'WHEREFORE, plaintiff prays.' },
  ],
  citations: [{ text: 'Civil Code, Art. 1169' }, { text: 'Civil Code, Art. 1169' }],
  generatedAt: new Date('2026-12-12T20:00:00Z'), // 13 Dec in Manila
};

const kinds = (blocks: DraftBlock[]) => blocks.map((b) => b.kind);
const texts = (blocks: DraftBlock[]) =>
  blocks.flatMap((b) =>
    b.kind === 'paragraph' || b.kind === 'heading' || b.kind === 'title'
      ? [b.text]
      : b.kind === 'lines'
        ? b.lines
        : b.kind === 'bullets'
          ? b.items
          : [],
  );

describe('stripSourceMarkers', () => {
  it('removes corpus markers in both generator forms and the literal placeholder', () => {
    expect(
      stripSourceMarkers(
        'A [SOURCE 1b2c3d4e-1111-4222-8333-444455556666§9f8e7d6c-1111-4222-8333-444455556666]. ' +
          'B [1b2c3d4e-1111-4222-8333-444455556666]. C [SOURCE_ID§SECTION].',
      ),
    ).toBe('A. B. C.');
  });

  it('leaves ordinary bracketed text alone', () => {
    expect(stripSourceMarkers('[TO BE SUPPLIED BY COUNSEL] and [2019]')).toBe(
      '[TO BE SUPPLIED BY COUNSEL] and [2019]',
    );
  });
});

describe('buildDraftLayout — court filings', () => {
  const layout = buildDraftLayout(base);

  it('opens with a Philippine caption built from the inputs', () => {
    const caption = layout.blocks[0];
    expect(caption).toEqual({
      kind: 'caption',
      headerLines: ['REPUBLIC OF THE PHILIPPINES', 'REGIONAL TRIAL COURT', 'BRANCH 45, MANILA'],
      left: { names: ['Juan dela Cruz'], designation: 'Plaintiff' },
      right: { names: ['ABC Corp.', 'XYZ Inc.'], designation: 'Defendants' },
      docketLines: ['Civil Case No. 123'],
    });
    expect(layout.blocks[1]).toEqual({ kind: 'title', text: 'COMPLAINT FOR SUM OF MONEY' });
  });

  it('drops generated caption/party sections and strips source markers', () => {
    const t = texts(layout.blocks);
    expect(t).not.toContain('COURT');
    expect(t).not.toContain('Juan dela Cruz');
    expect(t).toContain('ALLEGATIONS');
    expect(t).toContain('2. Second.');
  });

  it('adds a counsel block when the draft has none, and none when it does', () => {
    expect(texts(layout.blocks)).toContain('Roll of Attorneys No. ______');
    const signed = buildDraftLayout({
      ...base,
      sections: [...base.sections, { key: 'signature', heading: 'Signature', content: 'ATTY. X\nCounsel for Plaintiff\nRoll No. 1' }],
    });
    expect(texts(signed.blocks).filter((x) => x.startsWith('Roll of Attorneys No.'))).toHaveLength(0);
  });

  it('ends with a drafting-notes page in Manila time, sources de-duplicated', () => {
    const breakAt = layout.blocks.findIndex((b) => b.kind === 'pageBreak');
    const notes = layout.blocks.slice(breakAt);
    const t = texts(notes);
    expect(t[0]).toBe('DRAFTING NOTES — REMOVE BEFORE FILING OR SIGNING');
    expect(t.join(' ')).toContain('December 13, 2026');
    expect(t).toContain('☐ Pay docket fees');
    expect(t.filter((x) => x === 'Civil Code, Art. 1169')).toHaveLength(2); // once as authority, once as source
  });

  it('falls back to placeholders when the court and docket are blank', () => {
    const blank = buildDraftLayout({ ...base, inputData: {} });
    expect(blank.blocks[0]).toMatchObject({
      kind: 'caption',
      headerLines: ['REPUBLIC OF THE PHILIPPINES', '[COURT / TRIBUNAL]'],
      left: null,
      right: null,
      docketLines: ['Case No. ____________'],
    });
  });
});

describe('buildDraftLayout — instruments', () => {
  it('gives an affidavit a venue header and a jurat when missing', () => {
    const layout = buildDraftLayout({
      ...base,
      category: 'affidavit',
      templateSections: [],
      inputData: { place_of_execution: 'Quezon City' },
      sections: [{ key: 'body', heading: '', content: 'I, Maria, depose and state.' }],
    });
    expect(layout.blocks[0]).toMatchObject({ kind: 'lines', lines: ['REPUBLIC OF THE PHILIPPINES )', 'QUEZON CITY ) S.S.'] });
    expect(kinds(layout.blocks)).not.toContain('caption');
    expect(texts(layout.blocks).join(' ')).toContain('SUBSCRIBED AND SWORN to before me');
  });

  it('does not add a second jurat', () => {
    const layout = buildDraftLayout({
      ...base,
      category: 'affidavit',
      sections: [{ key: 'jurat', heading: 'Jurat', content: 'SUBSCRIBED AND SWORN to before me...' }],
    });
    expect(texts(layout.blocks).filter((x) => x.includes('SUBSCRIBED AND SWORN'))).toHaveLength(1);
  });

  it('gives a contract signatures, witnesses and an acknowledgment when missing', () => {
    const layout = buildDraftLayout({
      ...base,
      category: 'contract',
      inputData: { place_of_execution: 'Makati City' },
      sections: [{ key: 'terms', heading: 'Terms', content: '1. The VENDOR sells.' }],
    });
    const t = texts(layout.blocks);
    expect(kinds(layout.blocks)[0]).toBe('title');
    expect(t.join(' ')).toContain('IN WITNESS WHEREOF');
    expect(t).toContain('SIGNED IN THE PRESENCE OF:');
    expect(t).toContain('ACKNOWLEDGMENT');
    expect(t).toContain('MAKATI CITY ) S.S.');
  });

  it('keeps a letter untitled and unindented', () => {
    const layout = buildDraftLayout({
      ...base,
      category: 'letter',
      sections: [{ key: 'body', heading: '', content: 'Dear Sir:\n\nPlease pay.' }],
    });
    expect(kinds(layout.blocks)).not.toContain('title');
    const para = layout.blocks.find((b) => b.kind === 'paragraph');
    expect(para).toMatchObject({ firstLineIndent: false });
  });

  it('builds a file-name-safe stem', () => {
    expect(buildDraftLayout({ ...base, title: 'Motion: Reconsider / "Urgent"' }).fileStem).toBe(
      'Motion-Reconsider-Urgent',
    );
  });
});
