import {
  FRENCH_PROFILE,
  SPANISH_ADJECTIVES,
  isEarlyPrimary,
} from '../data/pedagogicalCatalog';
import type {
  CommentLength,
  CriteriaItem,
  Gender,
  Student,
} from '../types';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick<T>(arr: T[], seed: number, offset = 0): T {
  return arr[(seed + offset) % arr.length];
}

function getFirstName(fullName: string): string {
  const cleaned = fullName.trim();
  if (!cleaned) return 'El estudiante';
  if (cleaned.includes(',')) {
    const afterComma = cleaned.split(',')[1]?.trim() || cleaned;
    return afterComma.split(/\s+/)[0] || cleaned;
  }
  return cleaned.split(/\s+/)[0];
}

function joinList(items: string[], conj: string): string {
  const clean = items.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) return '';
  if (clean.length === 1) return clean[0];
  if (clean.length === 2) return `${clean[0]} ${conj} ${clean[1]}`;
  return `${clean.slice(0, -1).join(', ')} ${conj} ${clean[clean.length - 1]}`;
}

function joinSpanish(items: string[]): string {
  const clean = items.map((s) => s.trim()).filter(Boolean);
  if (clean.length <= 1) return clean[0] || '';
  const last = clean[clean.length - 1];
  const conj = /^(i|hi|í)/i.test(last) ? 'e' : 'y';
  return joinList(clean, conj);
}

/**
 * Une cláusulas en español evitando la acumulación repetitiva de "y".
 * Si algún elemento ya contiene " y " o " e ", usa conectores naturales como
 * ", así como " o ", además de ".
 */
function joinNaturalClauses(items: string[], seed: number): string {
  const clean = items.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) return '';
  if (clean.length === 1) return clean[0];

  const hasInternalY = clean.some((item) => /\s(y|e)\s/i.test(item));
  const altConnector = pick([', así como ', ', además de ', ' junto con '], seed, 11);

  if (clean.length === 2) {
    if (hasInternalY) {
      return `${clean[0]}${altConnector}${clean[1]}`;
    }
    return joinSpanish(clean);
  }

  const head = clean.slice(0, -1).join(', ');
  const tail = clean[clean.length - 1];
  if (hasInternalY) {
    return `${head}${altConnector}${tail}`;
  }
  const conj = /^(i|hi|í)/i.test(tail) ? 'e' : 'y';
  return `${head} ${conj} ${tail}`;
}

function lowercaseFirst(str: string): string {
  if (!str) return '';
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function resolveSpanishAdjectives(ids: string[], gender: Gender): string[] {
  return ids.map((id) => {
    const found = SPANISH_ADJECTIVES.find(
      (a) => a.id === id || a.label.toLowerCase() === id.toLowerCase()
    );
    if (found) return gender === 'F' ? found.f : found.m;
    return id.toLowerCase();
  });
}

function resolveFrenchAdjectives(ids: string[], gender: Gender): string[] {
  return ids.map((id) => {
    const found = FRENCH_PROFILE.find(
      (a) => a.id === id || a.label.toLowerCase() === id.toLowerCase()
    );
    if (found) return gender === 'F' ? found.f : found.m;
    return id.toLowerCase();
  });
}

/**
 * Fusiona los chips de lectura sin repetir la palabra "lectura"
 * Ej.: ["Lectura fluida", "Lectura expresiva"] -> "una lectura fluida y expresiva"
 */
function composeReadingPhrase(readingTypes: string[]): string {
  if (readingTypes.length === 0) return 'una lectura fluida';

  const adjectives: string[] = [];
  const extras: string[] = [];

  for (const raw of readingTypes) {
    const low = raw.toLowerCase();
    if (low === 'lectura fluida') adjectives.push('fluida');
    else if (low === 'lectura expresiva') adjectives.push('expresiva');
    else if (low === 'lectura pausada') adjectives.push('pausada');
    else if (low === 'lectura silábica') adjectives.push('silábica');
    else if (low === 'lectura en proceso de consolidación') {
      extras.push('en proceso de consolidación');
    } else if (low === 'buena entonación y ritmo') {
      extras.push('con buena entonación y ritmo');
    } else {
      extras.push(lowercaseFirst(raw));
    }
  }

  if (adjectives.length > 0 && extras.length > 0) {
    return `una lectura ${joinSpanish(adjectives)}, ${extras.join(', ')}`;
  }
  if (adjectives.length > 0) {
    return `una lectura ${joinSpanish(adjectives)}`;
  }
  return `una lectura ${extras.join(', ')}`;
}

/**
 * Fusiona los chips de comprensión lectora sin sonar mecánico
 */
function composeComprehensionPhrase(levels: string[], shortMode: boolean): string {
  if (levels.length === 0) return 'una adecuada comprensión lectora';
  const picked = shortMode ? levels.slice(0, 2) : levels;

  const compAdjs: string[] = [];
  const extras: string[] = [];

  for (const raw of picked) {
    const low = raw.toLowerCase();
    if (low.includes('literal')) compAdjs.push('literal');
    else if (low.includes('inferencial')) compAdjs.push('inferencial');
    else if (low.includes('crítica')) compAdjs.push('crítica');
    else if (low.includes('pensamiento crítico')) {
      extras.push('un notable pensamiento crítico');
    } else if (low.includes('apoyo guiado')) {
      extras.push('comprensión lectora con apoyo guiado');
    } else if (low.includes('ideas principales')) {
      extras.push('facilidad para identificar ideas principales');
    } else {
      extras.push(lowercaseFirst(raw));
    }
  }

  if (compAdjs.length > 0 && extras.length > 0) {
    return `comprensión ${joinSpanish(compAdjs)} acompañada de ${extras[0]}`;
  }
  if (compAdjs.length > 0) {
    return `una sólida comprensión ${joinSpanish(compAdjs)}`;
  }
  return extras[0];
}

/**
 * Fusiona los chips de escritura sin repetir "producción escrita" ni acumular "y"
 */
function composeWritingPhrase(skills: string[], shortMode: boolean, seed: number): string {
  if (skills.length === 0) return 'redacta textos organizados y acordes al grado';

  const mapped = (shortMode ? skills.slice(0, 2) : skills).map((raw) => {
    const low = raw.toLowerCase();
    if (low.includes('coherente')) return 'coherencia y cohesión';
    if (low.includes('creatividad')) return 'creatividad al redactar';
    if (low.includes('organización')) return 'buena organización de ideas';
    if (low.includes('ortografía')) return 'adecuado uso de la ortografía';
    if (low.includes('aspectos formales')) return 'cuidado en los aspectos formales';
    if (low.includes('caligrafía')) return 'una caligrafía legible';
    if (low.includes('grafomotricidad')) return 'buena grafomotricidad';
    return lowercaseFirst(raw);
  });

  const joined = joinNaturalClauses(mapped, seed);
  return pick(
    [
      `Sus escritos destacan por su ${joined}.`,
      `Al redactar, demuestra ${joined}.`,
      `En sus producciones escritas refleja ${joined}.`,
    ],
    seed,
    4
  );
}

/**
 * Fusiona los chips de matemática de forma limpia y natural
 */
function composeMathPhrase(strengths: string[], shortMode: boolean, seed: number): string {
  if (strengths.length === 0) {
    return 'En Matemática, maneja adecuadamente las operaciones y los conceptos del grado.';
  }

  const mapped = (shortMode ? strengths.slice(0, 2) : strengths).map((raw) => {
    const low = raw.toLowerCase();
    if (low.includes('operaciones básicas')) return 'las operaciones básicas';
    if (low.includes('operaciones combinadas')) return 'las operaciones combinadas';
    if (low.includes('conceptos del grado')) return 'los conceptos del grado';
    if (low.includes('cálculo')) return 'agilidad en el cálculo';
    if (low.includes('resolución')) return 'la resolución de problemas';
    if (low.includes('razonamiento')) return 'un destacado razonamiento lógico';
    if (low.includes('estrategias')) return 'el uso autónomo de estrategias matemáticas';
    return lowercaseFirst(raw);
  });

  const joined = joinNaturalClauses(mapped, seed + 1);
  return pick(
    [
      `En Matemática, domina ${joined}.`,
      `En el área lógico-matemática, evidencia soltura en ${joined}.`,
      `Respecto a Matemática, ha consolidado ${joined}.`,
    ],
    seed,
    5
  );
}

/**
 * Fusiona los chips socioemocionales sin encadenar demasiados "y"
 */
function composeSocioPhrase(strengths: string[], shortMode: boolean, seed: number): string {
  if (strengths.length === 0) {
    return 'En la convivencia diaria, mantiene un trato respetuoso con compañeros y docentes, cumpliendo las normas del aula.';
  }

  const mapped = (shortMode ? strengths.slice(0, 2) : strengths).map((raw) => {
    const low = raw.toLowerCase();
    if (low.includes('relación armónica')) return 'una relación armónica con sus compañeros y docentes';
    if (low.includes('habilidades sociales')) return 'excelentes habilidades sociales';
    if (low.includes('trabajo en equipo')) return 'disposición para el trabajo en equipo';
    if (low.includes('empatía')) return 'su empatía con el grupo';
    if (low.includes('autorregulación')) return 'una adecuada autorregulación emocional';
    if (low.includes('normas')) return 'el cumplimiento constante de las normas';
    if (low.includes('liderazgo')) return 'su liderazgo positivo en el aula';
    return lowercaseFirst(raw);
  });

  const joined = joinNaturalClauses(mapped, seed + 2);
  return pick(
    [
      `En la convivencia escolar, destaca por ${joined}.`,
      `En el ámbito socioemocional, refleja ${joined}.`,
      `A nivel grupal, mantiene ${joined}.`,
    ],
    seed,
    7
  );
}

/**
 * Limpia frases de recomendación para no repetir "en casa" dos veces
 */
function composeHomeRecPhrase(recs: string[], shortMode: boolean, seed: number): string {
  if (recs.length === 0) {
    return 'mantener rutinas constantes de lectura y estudio';
  }
  const cleaned = (shortMode ? recs.slice(0, 1) : recs.slice(0, 2)).map((r) =>
    lowercaseFirst(r)
      .replace(/\s+en casa\b/gi, '')
      .replace(/\s+desde el hogar\b/gi, '')
      .trim()
  );
  return joinNaturalClauses(cleaned, seed + 3);
}

/**
 * 1. GENERADOR DE COMENTARIO DOCENTE (ESPAÑOL)
 * Garantiza los 5 bloques pedagógicos obligatorios, concordancia de género,
 * mención natural de adaptación curricular si aplica, redacción fluida sin exceso de "y",
 * e integración natural del comentario del especialista en Integralidad.
 */
export function generateSpanishComment(
  student: Student,
  length: CommentLength = student.lengthEs,
  variantOffset = 0
): string {
  const firstName = getFirstName(student.name);
  const g = student.gender;
  const seed = hashString(student.id + student.name) + student.variantEs + variantOffset;
  const sel = student.selections;
  const shortMode = length === 'corto';

  const unUna = g === 'F' ? 'una' : 'un';
  const ninoNina = g === 'F' ? 'niña' : 'niño';
  const motivadoA = g === 'F' ? 'motivada' : 'motivado';
  const seguroA = g === 'F' ? 'segura' : 'seguro';

  // --- BLOQUE 1: Perfil, personalidad y Adaptación Curricular ---
  const adjList = resolveSpanishAdjectives(
    sel.adjectives.length > 0
      ? sel.adjectives.slice(0, shortMode ? 2 : 3)
      : ['responsable', 'participativo', 'respetuoso'],
    g
  );
  const adjText = joinSpanish(adjList);

  const openings = shortMode
    ? [
        `${firstName} es ${unUna} estudiante ${adjText}, que mostró gran disposición durante este ${student.lapso}.`,
        `Durante este ${student.lapso}, ${firstName} se mostró ${adjText}, evidenciando un valioso crecimiento escolar.`,
        `${firstName} se caracteriza por ser ${unUna} ${ninoNina} ${adjText}, siempre ${motivadoA} con las actividades del grado.`,
      ]
    : [
        `${firstName} es ${unUna} estudiante ${adjText}, que durante este ${student.lapso} demostró una actitud muy positiva hacia sus aprendizajes.`,
        `Durante este ${student.lapso}, ${firstName} se destacó por ser ${unUna} ${ninoNina} ${adjText}, evidenciando un valioso crecimiento escolar.`,
        `${firstName} se caracteriza por ser ${unUna} estudiante ${adjText}, manteniéndose ${motivadoA} ante los retos del grado.`,
        `En el transcurso del ${student.lapso}, ${firstName} se mostró ${adjText}, aportando entusiasmo a la dinámica diaria del aula.`,
      ];
  let block1 = pick(openings, seed, 1);

  const adaptSubjects = sel.adaptationSubjects || [];
  const hasAllSubjects =
    adaptSubjects.length === 0 ||
    adaptSubjects.includes('Todas las asignaturas');
  const subjectScopePhrase = hasAllSubjects
    ? 'de manera general en sus asignaturas'
    : adaptSubjects.length === 1
      ? `en el área de ${adaptSubjects[0]}`
      : `en las áreas de ${joinNaturalClauses(adaptSubjects, seed + 7)}`;

  if (sel.adaptation === 'below' || sel.adaptation === 'standard') {
    const adaptPhrases = [
      `Mediante su adaptación curricular por debajo de las competencias del grado (${subjectScopePhrase}), ha consolidado avances significativos a su propio ritmo, respondiendo muy bien a las estrategias propuestas.`,
      `Con el acompañamiento de su adaptación curricular por debajo de las competencias del grado, aplicada ${subjectScopePhrase}, ha logrado progresos constantes durante este lapso.`,
      `Gracias a su adaptación curricular ajustada por debajo de las competencias del grado ${subjectScopePhrase}, evidencia logros positivos junto con mayor confianza al abordar los retos escolares.`,
    ];
    block1 += ' ' + pick(adaptPhrases, seed, 2);
    if (sel.adaptationNote.trim() && !shortMode) {
      block1 += ` ${sel.adaptationNote.trim().replace(/\.$/, '')}.`;
    }
  } else if (sel.adaptation === 'above') {
    const adaptAbovePhrases = [
      `A través de su adaptación curricular por encima de las competencias del grado (${subjectScopePhrase}), asume desafíos académicos complejos con notable solvencia.`,
      `Trabajando con adaptación curricular por encima de las competencias del grado ${subjectScopePhrase}, demuestra una destacada capacidad de profundización ante retos enriquecidos.`,
      `Su adaptación curricular por encima de las competencias del grado, aplicada ${subjectScopePhrase}, le permite explorar contenidos avanzados con pensamiento ágil.`,
    ];
    block1 += ' ' + pick(adaptAbovePhrases, seed, 2);
    if (sel.adaptationNote.trim() && !shortMode) {
      block1 += ` ${sel.adaptationNote.trim().replace(/\.$/, '')}.`;
    }
  }

  // --- BLOQUE 2: Lengua y Literatura ---
  const reading = composeReadingPhrase(sel.readingTypes);
  const comprehension = composeComprehensionPhrase(sel.comprehensionLevels, shortMode);

  const langIntros = [
    `En Lengua y Literatura, presenta ${reading}, lo cual favorece ${comprehension}.`,
    `En Lengua y Literatura, destaca por ${reading}, demostrando ${comprehension}.`,
    `Respecto a Lengua y Literatura, evidencia ${reading} junto con ${comprehension}.`,
  ];
  let block2 = pick(langIntros, seed, 3) + ' ' + composeWritingPhrase(sel.writingSkills, shortMode, seed);

  if (sel.writingImprovements.length > 0 && !shortMode) {
    const imp = joinNaturalClauses(sel.writingImprovements.slice(0, 2).map(lowercaseFirst), seed + 4);
    block2 += ` Como aspecto a fortalecer, conviene ${imp}.`;
  }

  const planLectorText = sel.planLectorHighlight.trim();
  if (planLectorText && !shortMode) {
    block2 += ` En el Plan Lector, ${lowercaseFirst(planLectorText.replace(/\.$/, ''))}.`;
  }

  // --- BLOQUE 3: Pensamiento Lógico-Matemático ---
  let block3 = composeMathPhrase(sel.mathStrengths, shortMode, seed);

  if (sel.mathImprovements.length > 0) {
    const mImp = joinNaturalClauses(
      sel.mathImprovements.slice(0, shortMode ? 1 : 2).map(lowercaseFirst),
      seed + 5
    );
    const mathImpConnectors = [
      `Se le anima a ${mImp} para afianzar su seguridad.`,
      `Continuar practicando cómo ${mImp} le permitirá ganar mayor agilidad.`,
      `Para el próximo lapso, será provechoso ${mImp}.`,
    ];
    block3 += ' ' + pick(mathImpConnectors, seed, 6);
  }

  // --- BLOQUE 4: Convivencia y Área Socioemocional ---
  let block4 = composeSocioPhrase(sel.socioemotionalStrengths, shortMode, seed);

  if (sel.socioemotionalImprovements.length > 0) {
    const sImp = joinNaturalClauses(
      sel.socioemotionalImprovements.slice(0, shortMode ? 1 : 2).map(lowercaseFirst),
      seed + 6
    );
    block4 += ` Seguimos acompañándole para ${sImp}.`;
  }

  // --- BLOQUE 5: Áreas de Integralidad y Cierre ---
  const areas =
    sel.integralidadAreas.length > 0
      ? joinSpanish(sel.integralidadAreas.slice(0, shortMode ? 2 : 3))
      : 'las áreas de Integralidad';

  const rawSpecialist = student.aporteIntegralidad.trim();
  let block5 = '';

  if (rawSpecialist) {
    const cleanedNote = rawSpecialist
      .replace(/\r?\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[.]+$/, '')
      .trim();

    const startsWithEn = /^en\s/i.test(cleanedNote);
    const startsLikeFullClause =
      /^(durante\s|el\s|la\s|destaca|sobresale|muestra|demuestra|participa|evidencia|disfruta|logra|presenta|ha\s|se\s)/i.test(
        cleanedNote
      ) || cleanedNote.toLowerCase().startsWith(firstName.toLowerCase());

    if (startsWithEn) {
      // Evita "En Integralidad, ... en Teatro..."
      block5 = pick(
        [
          `En cuanto a Integralidad, ${lowercaseFirst(cleanedNote)}.`,
          `Respecto a las áreas de Integralidad, ${lowercaseFirst(cleanedNote)}.`,
        ],
        seed,
        8
      );
    } else if (startsLikeFullClause) {
      block5 = pick(
        [
          `En las áreas de Integralidad, ${lowercaseFirst(cleanedNote)}.`,
          `En Integralidad, los especialistas señalan que ${lowercaseFirst(cleanedNote)}.`,
        ],
        seed,
        8
      );
    } else {
      block5 = `En ${areas}, los especialistas destacan ${lowercaseFirst(cleanedNote)}.`;
    }
  } else {
    const integIntros = [
      `En ${areas}, participa con entusiasmo, enriqueciendo su formación integral.`,
      `Asimismo, en las actividades de ${areas} demuestra creatividad junto con excelente disposición.`,
      `En los espacios de ${areas}, aprovecha las oportunidades para expresar sus talentos.`,
    ];
    block5 = pick(integIntros, seed, 8);
  }

  const homeRecs = composeHomeRecPhrase(sel.homeRecommendations, shortMode, seed);

  const homeClosings = [
    `Desde casa, recomendamos ${homeRecs}. ¡Felicitaciones por tus logros, ${firstName}! Sigue avanzando con esa alegría.`,
    `Para potenciar sus avances en el hogar, sugerimos ${homeRecs}. ¡Excelente trabajo, ${firstName}, confiamos en todo lo que seguirás logrando!`,
    `En casa, será muy valioso ${homeRecs}. ¡Adelante, ${firstName}, estamos muy orgullosos de tu esfuerzo!`,
  ];
  const shortClosings = [
    `En casa, sugerimos ${homeRecs}. ¡Felicitaciones, ${firstName}, sigue adelante con entusiasmo!`,
    `Desde el hogar, recomendamos ${homeRecs}. ¡Muy buen trabajo, ${firstName}!`,
  ];

  block5 += ' ' + (shortMode ? pick(shortClosings, seed, 9) : pick(homeClosings, seed, 9));

  if (shortMode) {
    return `${block1} ${block2} ${block3} ${block4} ${block5}`.replace(/\s+/g, ' ').trim();
  }

  if (length === 'detallado') {
    const extraReflection = `Al cierre de este ${student.lapso}, ${firstName} se proyecta más ${seguroA} en sus capacidades, con bases firmes para afrontar los retos del siguiente período.`;
    return `${block1}\n\n${block2} ${block3}\n\n${block4} ${block5} ${extraReflection}`
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  // Estándar: 2 párrafos cohesivos bien estructurados
  return `${block1} ${block2} ${block3}\n\n${block4} ${block5}`
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * 2. GENERADOR DE COMENTARIO DE INGLÉS (ENGLISH)
 */
export function generateEnglishComment(
  student: Student,
  length: CommentLength = student.lengthEn,
  variantOffset = 0
): string {
  const firstName = getFirstName(student.name);
  const g = student.gender;
  const heShe = g === 'F' ? 'she' : 'he';
  const HeShe = g === 'F' ? 'She' : 'He';
  const hisHer = g === 'F' ? 'her' : 'his';
  const seed = hashString(student.id + 'en') + student.variantEn + variantOffset;
  const sel = student.selections;
  const early = isEarlyPrimary(student.grade);

  const defaultStrength = early
    ? 'solid progress in phonics and decoding CVC words'
    : 'steady growth in grammar, reading comprehension, and oral expression';
  const strengthsText =
    sel.englishStrengths.length > 0
      ? joinList(
          sel.englishStrengths.slice(0, length === 'corto' ? 1 : 2).map(lowercaseFirst),
          'and'
        )
      : defaultStrength;

  const s1Options = [
    `${firstName} has had a very positive term in English, demonstrating ${strengthsText}.`,
    `Throughout this term, ${firstName} has shown meaningful progress in English, standing out for ${strengthsText}.`,
    `${firstName} continues to grow confidently in English class, evidencing ${strengthsText}.`,
  ];
  const sentences: string[] = [pick(s1Options, seed, 1)];

  if (sel.adaptation === 'standard') {
    const adaptEn = [
      `Working with curriculum adaptations, ${heShe} has achieved steady milestones and responded enthusiastically to tailored learning strategies.`,
      `Through ${hisHer} curriculum adaptations, ${firstName} has consolidated key language skills at a comfortable and productive pace.`,
    ];
    sentences.push(pick(adaptEn, seed, 2));
  } else if (sel.adaptation === 'above') {
    const adaptAboveEn = [
      `Working with higher curriculum adaptations, ${heShe} consistently tackles enriched language tasks with impressive fluency and critical thinking.`,
      `Through higher curriculum adaptations, ${firstName} engages successfully with advanced reading and writing challenges.`,
    ];
    sentences.push(pick(adaptAboveEn, seed, 2));
  }

  const attText =
    sel.englishAttitude.length > 0
      ? joinList(sel.englishAttitude.slice(0, 2).map(lowercaseFirst), 'and')
      : 'follows instructions respectfully and participates actively in daily routines';
  const sAttOptions = [
    `In class, ${heShe} ${attText}.`,
    `${HeShe} maintains a wonderful attitude during lessons, as ${heShe} ${attText}.`,
    `During classroom interactions, ${firstName} ${attText}.`,
  ];
  sentences.push(pick(sAttOptions, seed, 3));

  if (length !== 'corto') {
    const goalText =
      sel.englishNeedsSupport.length > 0
        ? joinList(sel.englishNeedsSupport.slice(0, 2), 'and')
        : early
          ? 'building fluency when blending new words and speaking short phrases'
          : 'strengthening spontaneous oral expression and written accuracy';
    const goalOptions = [
      `For the upcoming term, our goal is to continue ${goalText}.`,
      `Moving forward, we will focus on ${goalText} to further boost ${hisHer} confidence.`,
    ];
    sentences.push(pick(goalOptions, seed, 4));
  }

  const homeTip = sel.englishHomeTip.trim()
    ? lowercaseFirst(sel.englishHomeTip.trim().replace(/\.$/, ''))
    : early
      ? 'practicing phonics and reading short illustrated stories aloud together'
      : 'reading English books and watching short educational videos in English';

  const homeOptions = [
    `At home, we encourage ${homeTip} to reinforce daily exposure to the language.`,
    `At home, ${homeTip} will greatly support ${hisHer} continued progress. Keep up the great work, ${firstName}!`,
  ];
  sentences.push(pick(homeOptions, seed, 5));

  return sentences.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * 3. GENERADOR DE COMENTARIO DE FRANCÉS (FRANÇAIS)
 */
export function generateFrenchComment(
  student: Student,
  length: CommentLength = student.lengthFr,
  variantOffset = 0
): string {
  const firstName = getFirstName(student.name);
  const g = student.gender;
  const ilElle = g === 'F' ? 'elle' : 'il';
  const IlElle = g === 'F' ? 'Elle' : 'Il';
  const unUne = g === 'F' ? 'une' : 'un';
  const seed = hashString(student.id + 'fr') + student.variantFr + variantOffset;
  const sel = student.selections;

  const profileAdjs = resolveFrenchAdjectives(
    sel.frenchProfile.length > 0 ? sel.frenchProfile.slice(0, 2) : ['attentif', 'motive'],
    g
  );
  const profileText = joinList(profileAdjs, 'et');

  const s1Options = [
    `${firstName} est ${unUne} élève ${profileText} qui montre de beaux progrès en français ce trimestre.`,
    `Ce trimestre, ${firstName} s’est montré${g === 'F' ? 'e' : ''} ${profileText}, faisant preuve d’une attitude très positive en cours de français.`,
    `${firstName} démontre une belle motivation en classe de français et se distingue comme ${unUne} élève ${profileText}.`,
  ];
  const sentences: string[] = [pick(s1Options, seed, 1)];

  const skillsText =
    sel.frenchSkills.length > 0
      ? joinList(sel.frenchSkills.slice(0, length === 'corto' ? 1 : 2), 'et')
      : 'une bonne maîtrise du vocabulaire et des progrès constants à l’oral comme à l’écrit';

  const s2Options = [
    `${IlElle} fait preuve d’une ${skillsText.replace(/^(une |un |des )/, '')}.`,
    `Ses acquis reflètent ${skillsText}, ce qui lui permet de suivre les activités avec aisance.`,
  ];
  if (length !== 'corto' || sel.frenchSkills.length > 0) {
    sentences.push(pick(s2Options, seed, 2));
  }

  if (length === 'detallado' && sel.frenchImprovements.length > 0) {
    const impFr = joinList(sel.frenchImprovements.slice(0, 2), 'et');
    sentences.push(`Pour continuer à progresser, ${ilElle} gagnerait à ${impFr}.`);
  }

  const rec = sel.frenchRecommendation.trim()
    ? lowercaseFirst(sel.frenchRecommendation.trim().replace(/\.$/, ''))
    : 'continuer à pratiquer le vocabulaire et l’expression orale avec confiance';

  const sRecOptions = [
    `Je l’encourage à ${rec}. Bravo pour tes efforts, ${firstName} !`,
    `Je lui recommande de ${rec} afin de consolider ses beaux acquis.`,
  ];
  sentences.push(pick(sRecOptions, seed, 3));

  return sentences.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Checklist automático de los 5 criterios pedagógicos para el Comentario Docente (Español)
 */
export function evaluateSpanishCriteria(student: Student): CriteriaItem[] {
  const text = (student.commentEs || '').toLowerCase();
  const firstName = getFirstName(student.name).toLowerCase();

  const hasProfile =
    text.length > 40 &&
    (text.includes(firstName) ||
      /(responsable|participativ|respetuos|creativ|perseverante|colaborador|autónom|entusiasta|reflexiv|curios|alegre|atent|comprometid|organizad)/.test(
        text
      ));

  const needsAdaptation = student.selections.adaptation !== 'none';
  const mentionsAdaptation = /(adaptaci[oó]n curricular|adaptaciones curriculares|por encima|propio ritmo)/.test(
    text
  );

  const hasLanguage = /(lengua|literatura|lectura|comprensi[oó]n|escrit|redact|ortograf|caligraf|plan lector|producci[oó]n escrita)/.test(
    text
  );

  const hasMath = /(matem[aá]tic|l[oó]gico|operaciones|c[aá]lculo|problemas|num[eé]ric|razonamiento)/.test(
    text
  );

  const hasSocio = /(convivencia|socioemocional|grupal|compa[ñn]er|pares|equipo|empat[ií]a|autorregulaci[oó]n|normas|instrucciones|respeto|liderazgo)/.test(
    text
  );

  const hasIntegralidadAndClose =
    /(integralidad|m[uú]sica|teatro|rob[oó]tica|tecnolog[ií]a|estudiantina|financiera|clubes|proyecto|deportes|artes|especialistas)/.test(
      text
    ) &&
    /(casa|hogar|recomend|suger|acompa[ñn]amiento|felicitaciones|adelante|orgullos|excelente trabajo|buen trabajo)/.test(
      text
    );

  return [
    {
      id: 'perfil',
      label: needsAdaptation
        ? '1. Perfil, personalidad y adaptación curricular'
        : '1. Perfil y personalidad',
      passed: needsAdaptation ? hasProfile && mentionsAdaptation : hasProfile,
      detail:
        needsAdaptation && !mentionsAdaptation
          ? 'Falta mencionar la adaptación curricular seleccionada'
          : hasProfile
            ? 'Incluye adjetivos y perfil personalizado'
            : 'Inicia con 2–3 adjetivos de desempeño y personalidad',
    },
    {
      id: 'lengua',
      label: '2. Lengua y Literatura',
      passed: hasLanguage,
      detail: hasLanguage
        ? 'Cubre lectura, comprensión y escritura'
        : 'Agrega observaciones de lectura, comprensión y escritura',
    },
    {
      id: 'matematica',
      label: '3. Pensamiento Lógico-Matemático',
      passed: hasMath,
      detail: hasMath
        ? 'Incluye desempeño en operaciones y problemas'
        : 'Incluye cálculo, conceptos del grado o resolución de problemas',
    },
    {
      id: 'socioemocional',
      label: '4. Convivencia y socioemocional',
      passed: hasSocio,
      detail: hasSocio
        ? 'Aborda relación con pares, normas o autorregulación'
        : 'Incluye convivencia, empatía, normas o autorregulación',
    },
    {
      id: 'integralidad',
      label: '5. Integralidad, recomendaciones y cierre',
      passed: hasIntegralidadAndClose,
      detail: hasIntegralidadAndClose
        ? 'Integra áreas de Integralidad, recomendación y cierre motivador'
        : 'Incluye áreas de Integralidad, consejo para el hogar y frase motivadora',
    },
  ];
}

/**
 * Limpieza de texto plano para copiado en 1 clic a plataformas académicas
 */
export function toCleanAcademicText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, ' ')
    .replace(/\n/g, ' ')
    .trim();
}
