import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  TextRun,
} from 'docx';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import type { AppSettings, Student } from '../types';

function sanitizeFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * 1. EXPORTACIÓN A WORD (.docx) — Individual o consolidado (Español · Docente Guía)
 */
export async function exportToDocx(
  students: Student[],
  settings: AppSettings,
  titleLabel: string
): Promise<void> {
  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'COMENTARIOS DE BOLETAS ESCOLARES',
          font: 'Century Gothic',
          size: 26,
          bold: true,
          color: '1E3A8A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 280 },
      children: [
        new TextRun({
          text: `${settings.activeLapso} · Año Escolar ${settings.schoolYear}`,
          font: 'Century Gothic',
          size: 20,
          color: '475569',
        }),
      ],
    }),
  ];

  students.forEach((student, index) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: index === 0 ? 100 : 300, after: 100 },
        shading: { type: ShadingType.CLEAR, fill: 'EEF2FF' },
        border: {
          bottom: { color: '4F46E5', style: BorderStyle.SINGLE, size: 8 },
        },
        children: [
          new TextRun({
            text: `  ${index + 1}. ${student.name}  `,
            font: 'Century Gothic',
            size: 24,
            bold: true,
            color: '1E1B4B',
          }),
          new TextRun({
            text: `(${student.lapso || settings.activeLapso})`,
            font: 'Century Gothic',
            size: 18,
            color: '4338CA',
          }),
        ],
      })
    );

    const bodyText = student.commentEs || '[Sin comentario generado aún]';
    const paragraphs = bodyText.split(/\n+/).filter((p) => p.trim().length > 0);
    paragraphs.forEach((pText) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 100, line: 276 },
          children: [
            new TextRun({
              text: pText.trim(),
              font: 'Century Gothic',
              size: 20,
              color: '1E293B',
            }),
          ],
        })
      );
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `Comentarios_Boletas_${sanitizeFilename(titleLabel)}_${sanitizeFilename(settings.activeLapso)}.docx`;
  saveAs(blob, fileName);
}

/**
 * 2. EXPORTACIÓN A PDF (.pdf) — Maquetado limpio (Español · Docente Guía)
 */
export function exportToPdf(
  students: Student[],
  settings: AppSettings,
  titleLabel: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  doc.setFillColor(30, 58, 138);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Comentarios de Boletas Escolares', margin, 11.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${settings.activeLapso} · Año Escolar ${settings.schoolYear}`,
    margin,
    18.5
  );
  doc.setTextColor(30, 41, 59);
  y = 34;

  students.forEach((student, idx) => {
    if (idx > 0) {
      ensureSpace(32);
      y += 4;
    }

    doc.setFillColor(238, 242, 255);
    doc.roundedRect(margin, y, maxWidth, 10, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 27, 75);
    doc.text(`${idx + 1}. ${student.name}`, margin + 3, y + 6.5);
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    const body = student.commentEs || 'Sin comentario registrado.';
    const lines = doc.splitTextToSize(body.replace(/\n+/g, '\n'), maxWidth) as string[];
    lines.forEach((line) => {
      ensureSpace(5);
      doc.text(line, margin, y);
      y += 4.6;
    });
    y += 3;

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 4;
  });

  const fileName = `Comentarios_Boletas_${sanitizeFilename(titleLabel)}_${sanitizeFilename(settings.activeLapso)}.pdf`;
  doc.save(fileName);
}

/**
 * 3. EXPORTACIÓN A EXCEL (.xlsx) — Tabla consolidada limpia (sin grados)
 */
export function exportToExcel(students: Student[], settings: AppSettings): void {
  const wb = XLSX.utils.book_new();
  const rows = students.map((s, idx) => ({
    'N.º': idx + 1,
    Lapso: s.lapso || settings.activeLapso,
    Estudiante: s.name,
    'Comentario Docente (Español)': s.commentEs,
    'Aporte Integralidad': s.aporteIntegralidad,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 28 },
    { wch: 80 },
    { wch: 45 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Comentarios Boletas');
  const fileName = `Comentarios_Boletas_${sanitizeFilename(settings.activeLapso)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
