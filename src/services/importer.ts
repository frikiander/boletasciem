import * as XLSX from 'xlsx';
import {
  DEFAULT_PROMOCION_BY_GRADE,
  GRADE_LEVELS,
} from '../data/pedagogicalCatalog';
import { createEmptySelections } from '../data/sampleClassroom';
import type { Gender, GradeLevel, Lapso, ReviewStatus, Student } from '../types';

const FEMALE_NAME_EXCEPTIONS = new Set([
  'carmen', 'raquel', 'isabel', 'marisol', 'belen', 'belén', 'ester', 'esther',
  'ruth', 'noemi', 'noemí', 'abigail', 'jazmin', 'jazmín', 'astrid', 'ingrid',
  'miriam', 'beatriz', 'ines', 'inés', 'mercedes', 'pilar', 'rocio', 'rocío',
  'consuelo', 'amparo', 'luz', 'flor', 'sol', 'celeste', 'irene', 'guadalupe',
  'nicole', 'michelle', 'stephanie', 'valerie', 'chloe', 'zoe', 'emily', 'ashley',
]);

const MALE_NAME_EXCEPTIONS = new Set([
  'luca', 'joshua', 'noah', 'elijah', 'ezra', 'borja', 'josue', 'josué',
  'matias', 'matías', 'tomas', 'tomás', 'lucas', 'nicolas', 'nicolás',
  'andres', 'andrés', 'carlos', 'luis', 'jose', 'josé', 'gabriel', 'daniel',
  'miguel', 'rafael', 'samuel', 'angel', 'ángel', 'diego', 'mateo', 'santiago',
  'sebastian', 'sebastián', 'alejandro', 'david', 'juan', 'pedro', 'pablo',
]);

export function inferGenderFromName(fullName: string): Gender {
  const cleaned = fullName.trim();
  if (!cleaned) return 'M';

  // Extract likely first name (supports "Apellido, Nombre" and "Nombre Apellido")
  const firstPart = cleaned.includes(',')
    ? (cleaned.split(',')[1] || cleaned).trim().split(/\s+/)[0]
    : cleaned.split(/\s+/)[0];

  const normalized = (firstPart || '').toLowerCase();
  if (FEMALE_NAME_EXCEPTIONS.has(normalized)) return 'F';
  if (MALE_NAME_EXCEPTIONS.has(normalized)) return 'M';
  if (normalized.endsWith('a')) return 'F';
  return 'M';
}

export function normalizeGrade(raw: string | undefined, fallback: GradeLevel): GradeLevel {
  if (!raw) return fallback;
  const s = raw.toLowerCase();
  if (s.includes('transici') || s.includes('1.º año') || s.includes('1er año') || s.includes('1 año')) {
    return 'Transición a 1.º Año';
  }
  if (s.includes('6')) return '6.º Grado';
  if (s.includes('5')) return '5.º Grado';
  if (s.includes('4')) return '4.º Grado';
  if (s.includes('3')) return '3.º Grado';
  if (s.includes('2')) return '2.º Grado';
  if (s.includes('1')) return '1.º Grado';
  const exact = GRADE_LEVELS.find((g) => g.toLowerCase() === s.trim());
  return exact || fallback;
}

function normalizeLapso(raw: string | undefined, fallback: Lapso): Lapso {
  if (!raw) return fallback;
  const s = raw.toLowerCase();
  if (s.includes('iii') || s.includes('3')) return 'III Lapso';
  if (s.includes('ii') || s.includes('2')) return 'II Lapso';
  if (s.includes('i') || s.includes('1')) return 'I Lapso';
  return fallback;
}

function normalizeStatus(raw: string | undefined, hasComments: boolean): ReviewStatus {
  if (!raw) return hasComments ? 'borrador' : 'pendiente';
  const s = raw.toLowerCase();
  if (s.includes('aprob') || s.includes('cerrad') || s.includes('listo')) return 'aprobado';
  if (s.includes('revisi')) return 'en_revision';
  if (s.includes('borrad') || s.includes('proceso')) return 'borrador';
  return hasComments ? 'borrador' : 'pendiente';
}

function normalizeGender(raw: string | undefined, name: string): Gender {
  if (!raw) return inferGenderFromName(name);
  const s = raw.trim().toLowerCase();
  if (s.startsWith('f') || s.includes('niña') || s.includes('mujer') || s.includes('femen')) {
    return 'F';
  }
  if (s.startsWith('m') || s.includes('niño') || s.includes('hombre') || s.includes('mascul')) {
    return 'M';
  }
  return inferGenderFromName(name);
}

function findColumn(row: Record<string, unknown>, patterns: RegExp[]): string {
  const keys = Object.keys(row);
  for (const pattern of patterns) {
    const match = keys.find((k) => pattern.test(k.toLowerCase().trim()));
    if (match && row[match] !== undefined && row[match] !== null) {
      return String(row[match]).trim();
    }
  }
  return '';
}

export interface ParsedStudentDraft {
  name: string;
  gender: Gender;
  grade: GradeLevel;
  promocion: string;
  lapso: Lapso;
  schoolYear: string;
  commentEs: string;
  commentEn: string;
  commentFr: string;
  aporteIntegralidad: string;
  comentarioLiteratura: string;
  otrasAreas: string;
  observacionesOrientacion: string;
  entregaOrientacion: boolean;
  status: ReviewStatus;
  closedAt: string | null;
}

/**
 * Parse Excel (.xlsx/.xls) or CSV file supporting both simple rosters and full Comentarios Boletas.xlsx
 */
export async function parseSpreadsheetFile(
  file: File,
  defaultGrade: GradeLevel,
  defaultLapso: Lapso,
  defaultSchoolYear: string
): Promise<ParsedStudentDraft[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const results: ParsedStudentDraft[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    if (rows.length === 0) continue;

    const sheetGrade = normalizeGrade(sheetName, defaultGrade);

    for (const row of rows) {
      const name = findColumn(row, [
        /^estudiante/,
        /^nombre/,
        /alumno/,
        /apellidos?\s*y\s*nombres?/,
        /^student/,
      ]);
      if (!name || name.length < 2) continue;

      const rawGrade = findColumn(row, [/^grado/, /^nivel/, /^curso/, /^sal[oó]n/]);
      const grade = normalizeGrade(rawGrade, sheetGrade);

      const rawPromo = findColumn(row, [/promoci[oó]n/, /^promo/]);
      const promocion = rawPromo || DEFAULT_PROMOCION_BY_GRADE[grade];

      const rawGender = findColumn(row, [/^g[eé]nero/, /^sexo/, /^gender/]);
      const gender = normalizeGender(rawGender, name);

      const rawLapso = findColumn(row, [/^lapso/, /per[ií]odo/, /trimestre/]);
      const lapso = normalizeLapso(rawLapso, defaultLapso);

      const schoolYear =
        findColumn(row, [/a[ñn]o\s*escolar/, /ciclo/]) || defaultSchoolYear;

      const commentEs = findColumn(row, [
        /comentario\s*docente/,
        /comentario\s*espa[ñn]ol/,
        /espa[ñn]ol/,
      ]);
      const commentEn = findColumn(row, [/comentario\s*ingl[eé]s/, /ingl[eé]s/, /english/]);
      const commentFr = findColumn(row, [/comentario\s*franc[eé]s/, /franc[eé]s/, /fran[cç]ais/]);
      const aporteIntegralidad = findColumn(row, [/integralidad/]);
      const comentarioLiteratura = findColumn(row, [/literatura/, /plan\s*lector/]);
      const otrasAreas = findColumn(row, [/otras\s*[aá]reas/, /adp/, /valores/]);
      const observacionesOrientacion = findColumn(row, [/citas/, /observaciones/]);

      const rawEntrega = findColumn(row, [/entrega\s*con\s*orientaci[oó]n/, /orientaci[oó]n\s*\(s/]);
      const entregaOrientacion = /^(s[ií]|yes|true|1|x)$/i.test(rawEntrega);

      const rawStatus = findColumn(row, [/estado\s*de\s*revisi[oó]n/, /^estado/]);
      const status = normalizeStatus(
        rawStatus,
        Boolean(commentEs || commentEn || commentFr)
      );

      const closedAt =
        findColumn(row, [/fecha.*cierre/, /cierre/]) ||
        (status === 'aprobado' ? new Date().toLocaleString('es-VE') : null);

      results.push({
        name,
        gender,
        grade,
        promocion,
        lapso,
        schoolYear,
        commentEs,
        commentEn,
        commentFr,
        aporteIntegralidad,
        comentarioLiteratura,
        otrasAreas,
        observacionesOrientacion,
        entregaOrientacion,
        status,
        closedAt,
      });
    }
  }

  return results;
}

/**
 * Parse pasted plain text list (one student per line, optionally "Nombre | F" or "Nombre, M")
 */
export function parsePastedRoster(
  rawText: string,
  grade: GradeLevel,
  lapso: Lapso,
  schoolYear: string
): ParsedStudentDraft[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return lines.map((line) => {
    // Strip leading numbering like "1.", "01 -", "1)"
    const withoutNum = line.replace(/^\d+[\.\)\-\s]+/, '').trim();
    // Check optional trailing gender marker like "; F" or "| M" or "\tF"
    let name = withoutNum;
    let explicitGender: string | undefined;

    const splitMatch = withoutNum.match(/^(.+?)[\t;|]\s*(M|F|Masculino|Femenino)$/i);
    if (splitMatch) {
      name = splitMatch[1].trim();
      explicitGender = splitMatch[2].trim();
    }

    return {
      name,
      gender: normalizeGender(explicitGender, name),
      grade,
      promocion: DEFAULT_PROMOCION_BY_GRADE[grade],
      lapso,
      schoolYear,
      commentEs: '',
      commentEn: '',
      commentFr: '',
      aporteIntegralidad: '',
      comentarioLiteratura: '',
      otrasAreas: '',
      observacionesOrientacion: '',
      entregaOrientacion: false,
      status: 'pendiente',
      closedAt: null,
    };
  });
}

export function draftsToStudents(
  drafts: ParsedStudentDraft[],
  existingStudents: Student[]
): Student[] {
  const now = new Date().toISOString();
  const countByGrade = new Map<string, number>();

  for (const s of existingStudents) {
    countByGrade.set(s.grade, Math.max(countByGrade.get(s.grade) || 0, s.numero));
  }

  return drafts.map((d, idx) => {
    const nextNum = (countByGrade.get(d.grade) || 0) + 1;
    countByGrade.set(d.grade, nextNum);

    return {
      id: `stu-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      numero: nextNum,
      schoolYear: d.schoolYear,
      grade: d.grade,
      promocion: d.promocion || DEFAULT_PROMOCION_BY_GRADE[d.grade],
      lapso: d.lapso,
      name: d.name,
      gender: d.gender,
      selections: createEmptySelections(),
      aporteIntegralidad: d.aporteIntegralidad,
      comentarioLiteratura: d.comentarioLiteratura,
      otrasAreas: d.otrasAreas,
      integrateSpecialists: Boolean(d.aporteIntegralidad || d.comentarioLiteratura),
      commentEs: d.commentEs,
      commentEn: d.commentEn,
      commentFr: d.commentFr,
      lengthEs: 'estandar',
      lengthEn: 'estandar',
      lengthFr: 'estandar',
      variantEs: 0,
      variantEn: 0,
      variantFr: 0,
      status: d.status,
      closedAt: d.closedAt,
      entregaOrientacion: d.entregaOrientacion,
      observacionesOrientacion: d.observacionesOrientacion,
      updatedAt: now,
    };
  });
}
