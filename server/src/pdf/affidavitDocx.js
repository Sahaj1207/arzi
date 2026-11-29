// An affidavit (beta) as a Word file, so a notary can edit it before printing.
// Same layout as the PDF: the top third left blank for the stamp paper's header,
// the affidavit in its own language, the deponent's signature line, and a box for
// the notary's seal. Only the affidavit (no read-back, no consent record).
import { AlignmentType, BorderStyle, Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
import { familyFor, kindFromDocKind } from '@arzi/shared';

const MM = 56.7; // twips per millimetre
// Word fonts: Nirmala UI covers Devanagari and Telugu on Windows; others substitute.
const FONT = { en: 'Times New Roman', hi: 'Nirmala UI', mr: 'Nirmala UI', te: 'Nirmala UI' };

export async function affidavitDocx(doc) {
  const family = familyFor(kindFromDocKind(doc.kind));
  const l = doc.documentLanguage ?? 'en';
  const a = family.affidavit[l] ?? family.affidavit.en;
  const font = FONT[l] ?? FONT.en;
  const run = (text, opts = {}) => new TextRun({ text, font, size: 24, ...opts }); // 12 pt
  const para = (children, opts = {}) => new Paragraph({ children, spacing: { after: 160, line: 360 }, ...opts });

  const children = [
    // About a third of an A4 page left blank for the stamp paper's header.
    new Paragraph({ children: [], spacing: { before: Math.round(82 * MM) } }),
  ];
  const blocks = doc.version.notice.split(/\n{2,}/);
  blocks.forEach((b, i) => {
    const lines = b.split('\n');
    if (i === 0) {
      children.push(para([run(lines[0], { bold: true, size: 32 })], { alignment: AlignmentType.CENTER, spacing: { after: 60 } }));
      if (lines[1]) children.push(para([run(lines[1])], { alignment: AlignmentType.CENTER, spacing: { after: 280 } }));
      return;
    }
    if (b.trim() === a.deponent) {
      children.push(para([run('______________________')], { alignment: AlignmentType.RIGHT, spacing: { before: 480, after: 0 } }));
      children.push(para([run(a.deponent, { bold: true })], { alignment: AlignmentType.RIGHT }));
      return;
    }
    if (lines[0] === a.verificationTitle) {
      children.push(para([run(lines[0], { bold: true })], { alignment: AlignmentType.CENTER, spacing: { before: 240, after: 120 } }));
      children.push(para([run(lines.slice(1).join(' '))], { alignment: AlignmentType.JUSTIFIED }));
      return;
    }
    const runs = lines.flatMap((line, j) => (j ? [run(line, { break: 1 })] : [run(line)]));
    children.push(para(runs, { alignment: AlignmentType.JUSTIFIED }));
  });

  // A bordered box for the notary's seal and signature.
  const dashed = { style: BorderStyle.DASHED, size: 6, color: '888888' };
  children.push(
    new Table({
      width: { size: Math.round(62 * MM), type: WidthType.DXA },
      rows: [
        new TableRow({
          height: { value: Math.round(42 * MM), rule: 'atLeast' },
          children: [
            new TableCell({
              borders: { top: dashed, bottom: dashed, left: dashed, right: dashed },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(a.notarySpace, { size: 18, color: '777777' })] })],
            }),
          ],
        }),
      ],
    }),
  );

  const file = new Document({
    creator: 'Arzi (beta template, pending review by a notary or advocate)',
    title: `${a.title} ${a.subtitle}`,
    sections: [{ properties: { page: { size: { width: Math.round(210 * MM), height: Math.round(297 * MM) }, margin: { top: Math.round(18 * MM), bottom: Math.round(18 * MM), left: Math.round(20 * MM), right: Math.round(20 * MM) } } }, children }],
  });
  return Packer.toBuffer(file);
}
