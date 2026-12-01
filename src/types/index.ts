export type Gender = 'M' | 'F';

export type Lapso = 'I Lapso' | 'II Lapso' | 'III Lapso';

export type GradeLevel =
  | '1.º Grado'
  | '2.º Grado'
  | '3.º Grado'
  | '4.º Grado'
  | '5.º Grado'
  | '6.º Grado'
  | 'Transición a 1.º Año';

export type AdaptationType = 'none' | 'below' | 'above' | 'standard';

export type ReviewStatus = 'pendiente' | 'borrador' | 'en_revision' | 'aprobado';

export type CommentLength = 'corto' | 'estandar' | 'detallado';

export type LanguageTab = 'es' | 'en' | 'fr';

export type UserRole =
  | 'docente'
  | 'idiomas'
  | 'especialistas'
  | 'orientacion';

export interface StudentSelections {
  // Bloque 1: Perfil y Adaptación
  adjectives: string[];
  adaptation: AdaptationType;
  adaptationSubjects: string[];
  adaptationNote: string;

  // Bloque 2: Lengua y Literatura
  readingTypes: string[];
  comprehensionLevels: string[];
  writingSkills: string[];
  writingImprovements: string[];
  planLectorHighlight: string;

  // Bloque 3: Pensamiento Lógico-Matemático
  mathStrengths: string[];
  mathImprovements: string[];

  // Bloque 4: Convivencia y Socioemocional
  socioemotionalStrengths: string[];
  socioemotionalImprovements: string[];

  // Bloque 5: Integralidad y Cierre
  integralidadAreas: string[];
  homeRecommendations: string[];

  // Inglés
  englishStrengths: string[];
  englishAttitude: string[];
  englishNeedsSupport: string[];
  englishHomeTip: string;

  // Francés
  frenchProfile: string[];
  frenchSkills: string[];
  frenchImprovements: string[];
  frenchRecommendation: string;
}

export interface Student {
  id: string;
  numero: number;
  schoolYear: string;
  grade: GradeLevel;
  promocion: string;
  lapso: Lapso;
  name: string;
  gender: Gender;

  // Wizard selections
  selections: StudentSelections;

  // Specialist & additional columns (Comentarios Boletas.xlsx)
  aporteIntegralidad: string;
  comentarioLiteratura: string;
  otrasAreas: string;
  integrateSpecialists: boolean;

  // Generated / edited comments
  commentEs: string;
  commentEn: string;
  commentFr: string;

  // Length preferences & variant counters for regeneration diversity
  lengthEs: CommentLength;
  lengthEn: CommentLength;
  lengthFr: CommentLength;
  variantEs: number;
  variantEn: number;
  variantFr: number;

  // Review workflow & Orientation (internal/private)
  status: ReviewStatus;
  closedAt: string | null;
  entregaOrientacion: boolean;
  observacionesOrientacion: string;
  updatedAt: string;
}

export interface CriteriaItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export type GeminiModel = 'gemini-2.5-flash' | 'gemini-2.5-flash-lite';

export interface AiSettings {
  useGemini: boolean;
  apiKey: string;
  model: GeminiModel;
}

export interface AppSettings {
  schoolName: string;
  schoolYear: string;
  activeLapso: Lapso;
  activeRole: UserRole;
  selectedGradeFilter: string;
  ai?: AiSettings;
}

export interface AppBackup {
  version: string;
  exportedAt: string;
  settings: AppSettings;
  students: Student[];
}
