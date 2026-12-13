import { buildDraftLayout, type DraftExportData } from './draft-document';
import { renderDraftDocx, renderDraftPdf } from './draft-renderers';

// JSZip ships with docx; used to look inside the generated .docx.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const JSZip = require('jszip') as {
  loadAsync: (b: Buffer) => Promise<{ file: (n: string) => { async: (t: 'string') => Promise<string> } | null }>;
};

const data: DraftExportData = {
  templateName: 'Complaint for Sum of Money',
  category: 'complaint',
  templateSections: [
    { key: 'parties_plaintiff', label: 'Plaintiff(s)', inputType: 'party_list' },
    { key: 'parties_defendant', label: 'Defendant(s)', inputType: 'party_list' },
  ],
  authorities: ['Civil Code, Art. 1169'],
  verifyChecklist: ['Pay docket fees'],
  inputData: { court: 'Regional Trial Court', parties_plaintiff: 'Juan', parties_defendant: 'ABC' },
  title: 'Complaint',
  sections: [{ key: 'facts', heading: 'Allegations', content: '1. Fact.\n\n2. Another fact.' }],
  citations: [],
  generatedAt: new Date('2026-12-13T00:00:00Z'),
};

describe('draft renderers', () => {
  it('writes a DOCX on 8.5x13 paper with the Efficient Use of Paper Rule margins and page numbers', async () => {
    const buffer = await renderDraftDocx(buildDraftLayout(data));
    expect(buffer.subarray(0, 2).toString()).toBe('PK');

    const zip = await JSZip.loadAsync(buffer);
    const xml = await zip.file('word/document.xml')!.async('string');
    expect(xml).toMatch(/<w:pgSz w:w="12240" w:h="18720"/);
    expect(xml).toMatch(/w:top="1727"/); // 1.2"
    expect(xml).toMatch(/w:left="2160"/); // 1.5"
    expect(xml).toMatch(/w:right="1440"/);
    expect(xml).toMatch(/w:bottom="1440"/);
    expect(xml).toContain('REPUBLIC OF THE PHILIPPINES');
    expect(xml).toContain('w:val="28"'); // 14-point text (half-points)

    const footer = await zip.file('word/footer1.xml')!.async('string');
    expect(footer).toContain('PAGE');
    expect(footer).toContain('NUMPAGES');
  });

  it('writes a numbered PDF on 8.5x13 paper', async () => {
    const buffer = await renderDraftPdf(buildDraftLayout(data));
    const raw = buffer.toString('latin1');
    expect(raw.startsWith('%PDF')).toBe(true);
    expect(raw).toMatch(/\/MediaBox \[0 0 612 936\]/);
    expect((raw.match(/\/Type \/Page\b/g) ?? []).length).toBe(2); // body + drafting notes
  });
});
