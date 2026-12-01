import type { GradeLevel, Lapso } from '../types';

export interface GenderedOption {
  id: string;
  label: string;
  m: string;
  f: string;
}

export const GRADE_LEVELS: GradeLevel[] = [
  '1.º Grado',
  '2.º Grado',
  '3.º Grado',
  '4.º Grado',
  '5.º Grado',
  '6.º Grado',
  'Transición a 1.º Año',
];

export const LAPSOS: Lapso[] = ['I Lapso', 'II Lapso', 'III Lapso'];

export const DEFAULT_PROMOCION_BY_GRADE: Record<GradeLevel, string> = {
  '1.º Grado': 'Promoción 2031',
  '2.º Grado': 'Promoción 2030',
  '3.º Grado': 'Promoción 2029',
  '4.º Grado': 'Promoción 2028',
  '5.º Grado': 'Promoción 2027',
  '6.º Grado': 'Promoción 2026',
  'Transición a 1.º Año': 'Promoción 2026 (Transición)',
};

export function isEarlyPrimary(grade: GradeLevel): boolean {
  return grade === '1.º Grado' || grade === '2.º Grado';
}

export const ADAPTATION_SUBJECTS = [
  'Todas las asignaturas',
  'Lengua y Literatura',
  'Matemática',
  'Ciencias Naturales',
  'Ciencias Sociales',
  'Inglés',
  'Francés',
];

// 1. Adjetivos de perfil y personalidad (con concordancia de género automática)
export const SPANISH_ADJECTIVES: GenderedOption[] = [
  { id: 'responsable', label: 'Responsable', m: 'responsable', f: 'responsable' },
  { id: 'participativo', label: 'Participativo/a', m: 'participativo', f: 'participativa' },
  { id: 'respetuoso', label: 'Respetuoso/a', m: 'respetuoso', f: 'respetuosa' },
  { id: 'creativo', label: 'Creativo/a', m: 'creativo', f: 'creativa' },
  { id: 'perseverante', label: 'Perseverante', m: 'perseverante', f: 'perseverante' },
  { id: 'colaborador', label: 'Colaborador/a', m: 'colaborador', f: 'colaboradora' },
  { id: 'autonomo', label: 'Autónomo/a', m: 'autónomo', f: 'autónoma' },
  { id: 'entusiasta', label: 'Entusiasta', m: 'entusiasta', f: 'entusiasta' },
  { id: 'reflexivo', label: 'Reflexivo/a', m: 'reflexivo', f: 'reflexiva' },
  { id: 'curioso', label: 'Curioso/a', m: 'curioso', f: 'curiosa' },
  { id: 'alegre', label: 'Alegre', m: 'alegre', f: 'alegre' },
  { id: 'carinoso', label: 'Cariñoso/a', m: 'cariñoso', f: 'cariñosa' },
  { id: 'organizado', label: 'Organizado/a', m: 'organizado', f: 'organizada' },
  { id: 'atento', label: 'Atento/a', m: 'atento', f: 'atenta' },
  { id: 'comprometido', label: 'Comprometido/a', m: 'comprometido', f: 'comprometida' },
];

// 2. Lengua y Literatura
export const READING_TYPES = [
  'Lectura fluida',
  'Lectura expresiva',
  'Lectura pausada',
  'Lectura silábica',
  'Lectura en proceso de consolidación',
  'Buena entonación y ritmo',
];

export const COMPREHENSION_LEVELS = [
  'Comprensión literal sólida',
  'Comprensión inferencial desarrollada',
  'Comprensión crítica y reflexiva',
  'Pensamiento crítico destacado',
  'Comprensión con apoyo guiado',
  'Identifica ideas principales con facilidad',
];

export const WRITING_SKILLS = [
  'Producción escrita coherente y cohesionada',
  'Creatividad en la redacción',
  'Buena organización de ideas',
  'Dominio de ortografía y puntuación',
  'Cuidado de aspectos formales de la escritura',
  'Caligrafía legible y prolija',
  'Buena grafomotricidad',
];

export const WRITING_IMPROVEMENTS = [
  'Reforzar ortografía y acentuación',
  'Cuidar aspectos formales y presentación',
  'Consolidar grafomotricidad y caligrafía',
  'Ampliar vocabulario y cohesión en párrafos',
  'Revisar sus producciones antes de entregar',
];

// 3. Pensamiento Lógico-Matemático
export const MATH_STRENGTHS = [
  'Manejo sólido de operaciones básicas',
  'Dominio de operaciones combinadas',
  'Comprensión de los conceptos del grado',
  'Agilidad en el cálculo mental y escrito',
  'Análisis y resolución efectiva de problemas',
  'Razonamiento lógico-matemático destacado',
  'Aplicación autónoma de estrategias matemáticas',
];

export const MATH_IMPROVEMENTS = [
  'Reforzar agilidad de cálculo y tablas',
  'Practicar lectura comprensiva de enunciados matemáticos',
  'Consolidar procedimientos paso a paso',
  'Ganar seguridad en operaciones combinadas',
  'Verificar resultados al finalizar ejercicios',
];

// 4. Convivencia y Área Socioemocional
export const SOCIOEMOTIONAL_STRENGTHS = [
  'Relación armónica con pares y docentes',
  'Excelentes habilidades sociales',
  'Disposición para el trabajo en equipo',
  'Empatía y solidaridad con sus compañeros',
  'Adecuada autorregulación emocional',
  'Cumplimiento constante de normas e instrucciones',
  'Liderazgo positivo en el aula',
];

export const SOCIOEMOTIONAL_IMPROVEMENTS = [
  'Fortalecer la autorregulación emocional',
  'Escuchar activamente y respetar turnos de palabra',
  'Seguir instrucciones con mayor atención',
  'Manejar la frustración de manera asertiva',
  'Regular sus tiempos de trabajo y conversación en clase',
];

// 5. Áreas de Integralidad y Cierre
export const INTEGRALIDAD_AREAS = [
  'Música',
  'Teatro',
  'Robótica y Tecnología',
  'Estudiantina',
  'Educación Financiera',
  'Clubes escolares',
  'Cierres de proyecto',
  'Deportes y Educación Física',
  'Artes Plásticas',
];

export const HOME_RECOMMENDATIONS = [
  'Mantener hábitos diarios de lectura recreativa en casa',
  'Reforzar cálculo mental y resolución de problemas cotidianos',
  'Fomentar rutinas de estudio organizadas y autónomas',
  'Practicar escritura y caligrafía con actividades breves',
  'Continuar el acompañamiento externo especializado',
  'Promover espacios de diálogo para fortalecer su seguridad',
  'Consolidar la revisión de tareas antes de cerrar su jornada',
];

// Inglés (diferenciado por nivel)
export const ENGLISH_STRENGTHS_EARLY = [
  'Strong phonics recognition and decoding skills',
  'Confidently blends and reads CVC words',
  'Expanding everyday vocabulary accurately',
  'Recognizes sight words and short sentences',
  'Clear pronunciation during oral routines',
  'Enjoys songs, stories, and interactive activities',
];

export const ENGLISH_STRENGTHS_UPPER = [
  'Solid grasp of grade-level grammar structures',
  'Strong reading comprehension and text analysis',
  'Expresses ideas clearly in written paragraphs',
  'Spontaneous and confident oral expression in English',
  'Rich vocabulary application in class discussions',
  'Accurate listening comprehension and task execution',
];

export const ENGLISH_ATTITUDE = [
  'Follows instructions attentively and respectfully',
  'Participates actively and enthusiastically in class',
  'Uses English naturally during class interactions',
  'Occasionally relies on Spanish when expressing complex ideas',
  'Works cooperatively with peers during group tasks',
  'Shows steady effort and positive disposition',
];

export const ENGLISH_NEEDS_SUPPORT = [
  'encouraging more spontaneous oral participation in English',
  'reinforcing spelling and sentence structure in writing',
  'building confidence when reading aloud',
  'reducing reliance on Spanish during daily classroom routines',
  'reviewing key grammar structures and verb tenses',
];

export const ENGLISH_HOME_TIPS = [
  'reading short English stories aloud for 10 minutes daily',
  'watching age-appropriate educational videos or cartoons in English',
  'practicing phonics and new vocabulary through fun games',
  'reviewing weekly vocabulary and speaking simple phrases together',
  'listening to English audiobooks and discussing the main ideas',
];

// Francés
export const FRENCH_PROFILE: GenderedOption[] = [
  { id: 'attentif', label: 'Atento/a (attentif/ve)', m: 'attentif', f: 'attentive' },
  { id: 'curieux', label: 'Curioso/a (curieux/se)', m: 'curieux', f: 'curieuse' },
  { id: 'motive', label: 'Motivado/a (motivé/e)', m: 'motivé', f: 'motivée' },
  { id: 'participatif', label: 'Participativo/a (participatif/ve)', m: 'participatif', f: 'participative' },
  { id: 'applique', label: 'Aplicado/a (appliqué/e)', m: 'appliqué', f: 'appliquée' },
  { id: 'serieux', label: 'Serio/a y constante (sérieux/se)', m: 'sérieux', f: 'sérieuse' },
  { id: 'enthousiaste', label: 'Entusiasta (enthousiaste)', m: 'enthousiaste', f: 'enthousiaste' },
];

export const FRENCH_SKILLS = [
  'bonne maîtrise du vocabulaire de base',
  'progrès constants en grammaire',
  'expression orale claire et assurée',
  'production écrite soignée et structurée',
  'bonne compréhension des consignes et des textes',
  'prononciation agréable et naturelle',
];

export const FRENCH_IMPROVEMENTS = [
  'enrichir son vocabulaire quotidien',
  'pratiquer davantage l’expression orale spontanée',
  'consolider les notions de grammaire et de conjugaison',
  'soigner l’orthographe dans ses productions écrites',
  'oser prendre la parole avec plus d’assurance en classe',
];

export const FRENCH_RECOMMENDATIONS = [
  'continuer à réviser le vocabulaire appris en classe à travers des activités ludiques',
  'écouter de courtes chansons ou histoires en français à la maison',
  'pratiquer régulièrement la lecture à voix haute pour gagner en fluidité',
  'participer encore plus activement aux échanges oraux en classe',
  'relire attentivement ses écrits afin de consolider l’orthographe',
];
