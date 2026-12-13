import PDFDocument from 'pdfkit';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertInchesToTwip,
} from 'docx';

import { DRAFT_PAGE, type Align, type DraftBlock, type DraftLayout } from './draft-document';

/**
 * Renderers for draft layouts (see draft-document.ts). DOCX is the primary
 * format — counsel edits it before signing; PDF is a read-only rendition.
 */

const DOCX_FONT = 'Bookman Old Style';
const USABLE_IN = DRAFT_PAGE.width - DRAFT_PAGE.margins.left - DRAFT_PAGE.margins.right;
const HALF_POINTS = DRAFT_PAGE.fontSizePt * 2;
const AFTER_TWIPS = DRAFT_PAGE.paragraphAfterPt * 20;
const DRAFT_DESCRIPTION =
  'AI-generated first draft from LIBERTASIAN. Review by a licensed Philippine lawyer is required before filing, signing, notarizing or sending.';

// ── DOCX ────────────────────────────────────────────────────

const DOCX_ALIGN: Record<Align, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

function run(text: string, opts: { bold?: boolean; italics?: boolean } = {}): TextRun {
  return new TextRun({ text, font: DOCX_FONT, size: HALF_POINTS, ...opts });
}

/** Text with single newlines kept as line breaks inside one paragraph. */
function runsWithBreaks(text: string, opts: { bold?: boolean } = {}): TextRun[] {
  return text.split('\n').map((line, i) =>
    new TextRun({ text: line, font: DOCX_FONT, size: HALF_POINTS, break: i > 0 ? 1 : 0, ...opts }),
  );
}

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function captionDocx(block: Extract<DraftBlock, { kind: 'caption' }>): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = block.headerLines.map(
    (line, i) =>
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [run(line, { bold: i > 0 })],
      }),
  );
  out.push(new Paragraph({ children: [] }));

  const leftParas: Paragraph[] = [];
  const side = (s: { names: string[]; designation: string }) => {
    s.names.forEach((n, i) =>
      leftParas.push(
        new Paragraph({ children: [run(i === s.names.length - 1 ? `${n.toUpperCase()},` : n.toUpperCase(), { bold: true })] }),
      ),
    );
    if (s.designation) {
      leftParas.push(new Paragraph({ indent: { left: convertInchesToTwip(1.5) }, children: [run(`${s.designation}.`)] }));
    }
  };
  if (block.left) side(block.left);
  if (block.left && block.right) {
    leftParas.push(new Paragraph({ indent: { left: convertInchesToTwip(1) }, spacing: { before: 120, after: 120 }, children: [run('- versus -')] }));
  }
  if (block.right) side(block.right);
  if (leftParas.length === 0) leftParas.push(new Paragraph({ children: [run('[PARTIES]')] }));

  const usable = DRAFT_PAGE.width - DRAFT_PAGE.margins.left - DRAFT_PAGE.margins.right;
  out.push(
    new Table({
      width: { size: convertInchesToTwip(usable), type: WidthType.DXA },
      columnWidths: [convertInchesToTwip(usable * 0.6), convertInchesToTwip(usable * 0.4)],
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({ borders: NO_BORDERS, width: { size: convertInchesToTwip(usable * 0.6), type: WidthType.DXA }, children: leftParas }),
            new TableCell({
              borders: NO_BORDERS,
              width: { size: convertInchesToTwip(usable * 0.4), type: WidthType.DXA },
              children: block.docketLines.map((l) => new Paragraph({ children: [run(l)] })),
            }),
          ],
        }),
      ],
    }),
  );
  out.push(new Paragraph({ children: [run('x' + '- '.repeat(30) + 'x')] }));
  return out;
}

function blockDocx(block: DraftBlock): (Paragraph | Table)[] {
  switch (block.kind) {
    case 'caption':
      return captionDocx(block);
    case 'title':
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 240, after: 240 },
          children: [run(block.text, { bold: true })],
        }),
      ];
    case 'heading':
      return [
        new Paragraph({
          alignment: DOCX_ALIGN[block.align],
          spacing: { before: 240, after: AFTER_TWIPS },
          keepNext: true,
          children: [run(block.text, { bold: true })],
        }),
      ];
    case 'paragraph':
      return [
        new Paragraph({
          alignment: DOCX_ALIGN[block.align],
          spacing: { after: AFTER_TWIPS },
          indent: block.firstLineIndent ? { firstLine: convertInchesToTwip(0.5) } : undefined,
          children: runsWithBreaks(block.text),
        }),
      ];
    case 'lines':
      return [
        new Paragraph({
          alignment: DOCX_ALIGN[block.align],
          spacing: { before: 240, after: AFTER_TWIPS },
          indent: block.rightHalf ? { left: convertInchesToTwip(USABLE_IN / 2) } : undefined,
          keepLines: true,
          children: runsWithBreaks(block.lines.join('\n'), { bold: block.bold }),
        }),
      ];
    case 'bullets':
      return block.items.map(
        (item) =>
          new Paragraph({
            indent: { left: convertInchesToTwip(0.4), hanging: convertInchesToTwip(0.25) },
            spacing: { after: 80 },
            children: [run(item.startsWith('☐') ? item : `•  ${item}`)],
          }),
      );
    case 'pageBreak':
      return [new Paragraph({ children: [new PageBreak()] })];
  }
}

export async function renderDraftDocx(layout: DraftLayout): Promise<Buffer> {
  const doc = new Document({
    creator: 'LIBERTASIAN',
    title: layout.documentTitle,
    description: DRAFT_DESCRIPTION,
    subject: 'AI-generated draft for counsel review',
    styles: { default: { document: { run: { font: DOCX_FONT, size: HALF_POINTS } } } },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertInchesToTwip(DRAFT_PAGE.width),
              height: convertInchesToTwip(DRAFT_PAGE.height),
            },
            margin: {
              top: convertInchesToTwip(DRAFT_PAGE.margins.top),
              right: convertInchesToTwip(DRAFT_PAGE.margins.right),
              bottom: convertInchesToTwip(DRAFT_PAGE.margins.bottom),
              left: convertInchesToTwip(DRAFT_PAGE.margins.left),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], font: DOCX_FONT, size: 20 }),
                ],
              }),
            ],
          }),
        },
        children: layout.blocks.flatMap(blockDocx),
      },
    ],
  });
  return Buffer.from(await Packer.toBuffer(doc));
}

// ── PDF ─────────────────────────────────────────────────────

const PT = 72;
const PDF_FONT = 'Times-Roman';
const PDF_BOLD = 'Times-Bold';

export function renderDraftPdf(layout: DraftLayout): Promise<Buffer> {
  const m = DRAFT_PAGE.margins;
  const doc = new PDFDocument({
    size: [DRAFT_PAGE.width * PT, DRAFT_PAGE.height * PT],
    margins: { top: m.top * PT, bottom: m.bottom * PT, left: m.left * PT, right: m.right * PT },
    bufferPages: true,
    info: {
      Title: layout.documentTitle,
      Author: 'LIBERTASIAN',
      Subject: 'AI-generated draft for counsel review',
      Keywords: DRAFT_DESCRIPTION,
    },
  });

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = m.left * PT;
    const width = doc.page.width - left - m.right * PT;
    const size = DRAFT_PAGE.fontSizePt;
    const gap = DRAFT_PAGE.paragraphAfterPt;
    doc.fontSize(size);

    const text = (t: string, opts: { bold?: boolean; align?: Align; indent?: number; x?: number; w?: number } = {}) => {
      doc.font(opts.bold ? PDF_BOLD : PDF_FONT).fontSize(size);
      doc.text(t, opts.x ?? left, undefined, {
        width: opts.w ?? width,
        align: opts.align ?? 'left',
        indent: opts.indent ?? 0,
      });
    };

    for (const block of layout.blocks) {
      switch (block.kind) {
        case 'caption': {
          block.headerLines.forEach((l, i) => text(l, { bold: i > 0, align: 'center' }));
          doc.moveDown(1);
          const top = doc.y;
          const leftW = width * 0.6;
          const side = (s: { names: string[]; designation: string }) => {
            s.names.forEach((n, i) => text(i === s.names.length - 1 ? `${n.toUpperCase()},` : n.toUpperCase(), { bold: true, w: leftW }));
            if (s.designation) text(`${s.designation}.`, { x: left + 1.5 * PT, w: leftW - 1.5 * PT });
          };
          if (block.left) side(block.left);
          if (block.left && block.right) {
            doc.moveDown(0.4);
            text('- versus -', { x: left + PT, w: leftW - PT });
            doc.moveDown(0.4);
          }
          if (block.right) side(block.right);
          if (!block.left && !block.right) text('[PARTIES]', { w: leftW });
          const bottom = doc.y;
          doc.y = top;
          block.docketLines.forEach((l) => text(l, { x: left + leftW, w: width - leftW }));
          doc.y = Math.max(bottom, doc.y);
          text('x' + '- '.repeat(30) + 'x');
          break;
        }
        case 'title':
          doc.moveDown(1);
          text(block.text, { bold: true, align: 'center' });
          doc.moveDown(1);
          break;
        case 'heading':
          if (doc.y > doc.page.height - m.bottom * PT - 3 * size) doc.addPage();
          doc.moveDown(0.6);
          text(block.text, { bold: true, align: block.align });
          doc.moveDown(gap / size);
          break;
        case 'paragraph':
          text(block.text, { align: block.align, indent: block.firstLineIndent ? 0.5 * PT : 0 });
          doc.moveDown(gap / size);
          break;
        case 'lines': {
          // Keep a signature / notarial block on one page.
          const needed = (block.lines.length + 2) * doc.currentLineHeight(true);
          if (doc.y + needed > doc.page.height - m.bottom * PT) doc.addPage();
          else doc.moveDown(1);
          for (const l of block.lines) {
            text(l, {
              align: block.align,
              bold: block.bold,
              ...(block.rightHalf && { x: left + width / 2, w: width / 2 }),
            });
          }
          doc.moveDown(gap / size);
          break;
        }
        case 'bullets':
          for (const item of block.items) {
            text(item.startsWith('☐') ? `[ ] ${item.slice(1).trim()}` : `•  ${item}`, { x: left + 0.3 * PT, w: width - 0.3 * PT });
            doc.moveDown(0.2);
          }
          break;
        case 'pageBreak':
          doc.addPage();
          break;
      }
    }

    // Consecutive page numbers, as the paper rule requires.
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const bottomMargin = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc.font(PDF_FONT).fontSize(10).text(
        `Page ${i - range.start + 1} of ${range.count}`,
        left,
        doc.page.height - (m.bottom * PT) / 2,
        { width, align: 'center', lineBreak: false },
      );
      doc.page.margins.bottom = bottomMargin;
    }
    doc.end();
  });
}
