import { SPANISH_ADJECTIVES } from '../data/pedagogicalCatalog';
import type { AiSettings, CommentLength, Student } from '../types';
import { generateSpanishComment } from './commentGenerator';

export interface GenerationResult {
  text: string;
  source: 'gemini' | 'local';
  fallbackReason?: string;
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  useGemini: false,
  apiKey: '',
  model: 'gemini-2.5-flash',
};

function buildPedagogicalPrompt(
  student: Student,
  length: CommentLength,
  previousDraft?: string
): string {
  const sel = student.selections;
  const genderLabel = student.gender === 'F' ? 'Femenino (ella / niña / estudiante)' : 'Masculino (él / niño / estudiante)';

  const adjLabels = sel.adjectives.map((id) => {
    const found = SPANISH_ADJECTIVES.find((a) => a.id === id);
    if (!found) return id;
    return student.gender === 'F' ? found.f : found.m;
  });

  const adaptSubjects =
    sel.adaptationSubjects && sel.adaptationSubjects.length > 0
      ? sel.adaptationSubjects.join(', ')
      : 'Todas las asignaturas';

  const adaptationDescription =
    sel.adaptation === 'none'
      ? 'Ninguna'
      : sel.adaptation === 'above'
        ? `Por encima de las competencias del grado (Asignaturas: ${adaptSubjects})${sel.adaptationNote ? `. Nota: ${sel.adaptationNote}` : ''}`
        : `Por debajo de las competencias del grado (Asignaturas: ${adaptSubjects})${sel.adaptationNote ? `. Nota: ${sel.adaptationNote}` : ''}`;

  const lengthRule =
    length === 'corto'
      ? 'CORTO: exactamente 1 párrafo ágil y conciso de 80 a 110 palabras.'
      : length === 'detallado'
        ? 'DETALLADO: 3 párrafos fluidos de 180 a 220 palabras en total.'
        : 'ESTÁNDAR: 2 párrafos cohesivos de 125 a 165 palabras en total.';

  return [
    'Eres una docente guía especialista en educación primaria con excelente redacción pedagógica en español.',
    'Redacta el comentario de boleta escolar para el estudiante indicado cumpliendo ESTRICTAMENTE estas reglas:',
    '- Tono cálido, profesional, humano y formativo (español natural, cero errores ortográficos).',
    '- Concordancia de género impecable según el género indicado.',
    '- NO uses listas, viñetas, encabezados ni asteriscos. Devuelve SOLO el texto del comentario en párrafos limpios.',
    '- Evita repetir la conjunción "y" en exceso; utiliza conectores variados (asimismo, además, por otra parte, junto con, de igual manera).',
    '- Cubre obligatoriamente estos 5 bloques de forma fluida y natural:',
    '  1) Perfil y personalidad (2–3 adjetivos). Si hay Adaptación Curricular, menciónala de forma natural, constructiva y respetuosa indicando si es por debajo o por encima de las competencias del grado y en qué asignatura(s).',
    '  2) Lengua y Literatura (lectura, comprensión, escritura y Plan Lector si aplica).',
    '  3) Pensamiento Lógico-Matemático.',
    '  4) Convivencia y área socioemocional.',
    '  5) Áreas de Integralidad (integrando de forma fluida y natural el comentario del especialista si fue suministrado), recomendación concreta para casa (sin repetir "en casa" dos veces) y frase motivadora de cierre.',
    `- EXTENSIÓN REQUERIDA: ${lengthRule}`,
    '',
    'DATOS DEL ESTUDIANTE:',
    `- Nombre: ${student.name}`,
    `- Género: ${genderLabel}`,
    `- Lapso: ${student.lapso}`,
    `- Adjetivos de perfil: ${adjLabels.join(', ') || 'responsable, participativo/a, respetuoso/a'}`,
    `- Adaptación Curricular: ${adaptationDescription}`,
    `- Lectura: ${sel.readingTypes.join(', ') || 'acorde al grado'}`,
    `- Comprensión lectora: ${sel.comprehensionLevels.join(', ') || 'adecuada'}`,
    `- Fortalezas en escritura: ${sel.writingSkills.join(', ') || 'organizada y acorde al grado'}`,
    sel.writingImprovements.length > 0
      ? `- Aspectos a fortalecer en escritura: ${sel.writingImprovements.join(', ')}`
      : '',
    sel.planLectorHighlight.trim()
      ? `- Plan Lector: ${sel.planLectorHighlight.trim()}`
      : '',
    `- Fortalezas en Matemática: ${sel.mathStrengths.join(', ') || 'manejo adecuado de los conceptos del grado'}`,
    sel.mathImprovements.length > 0
      ? `- Aspectos a reforzar en Matemática: ${sel.mathImprovements.join(', ')}`
      : '',
    `- Convivencia y socioemocional: ${sel.socioemotionalStrengths.join(', ') || 'trato respetuoso y cumplimiento de normas'}`,
    sel.socioemotionalImprovements.length > 0
      ? `- Acompañamiento socioemocional: ${sel.socioemotionalImprovements.join(', ')}`
      : '',
    `- Áreas de Integralidad seleccionadas: ${sel.integralidadAreas.join(', ') || 'actividades de Integralidad'}`,
    student.aporteIntegralidad.trim()
      ? `- Comentario del especialista a integrar fluidamente: "${student.aporteIntegralidad.trim()}"`
      : '',
    `- Recomendaciones para el hogar: ${sel.homeRecommendations.join(', ') || 'mantener hábitos diarios de lectura y estudio'}`,
    previousDraft
      ? `\nIMPORTANTE (REGENERACIÓN): Ya existe este borrador previo. Redacta una versión COMPLETAMENTE NUEVA con distinta estructura de oraciones y conectores diferentes:\n"${previousDraft}"`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

async function callServerlessEndpoint(
  prompt: string,
  model: string
): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    const res = await fetch('/api/generate-comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, model }),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    return data.text?.trim() || null;
  } catch {
    return null;
  }
}

async function callGeminiDirect(
  prompt: string,
  apiKey: string,
  model: string
): Promise<string> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 18000);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.78,
        topP: 0.92,
        maxOutputTokens: 700,
      },
    }),
    signal: controller.signal,
  });
  window.clearTimeout(timeout);

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API (${res.status}): ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Gemini no devolvió texto.');
  }
  return text;
}

/**
 * Genera el comentario en Español usando Gemini (si está activado) con respaldo
 * automático e inmediato al motor local si falla la red, la clave o la cuota.
 */
export async function generateSpanishWithOptionalAi(
  student: Student,
  length: CommentLength,
  aiSettings: AiSettings | undefined,
  regenerate = false
): Promise<GenerationResult> {
  const config = aiSettings || DEFAULT_AI_SETTINGS;
  const fallbackLocal = (reason?: string): GenerationResult => ({
    text: generateSpanishComment(student, length),
    source: 'local',
    fallbackReason: reason,
  });

  if (!config.useGemini) {
    return fallbackLocal();
  }

  const prompt = buildPedagogicalPrompt(
    student,
    length,
    regenerate && student.commentEs.trim() ? student.commentEs.trim() : undefined
  );

  // 1. Intenta primero el endpoint serverless seguro (/api/generate-comment) si está desplegado en Vercel/hosting
  const proxyText = await callServerlessEndpoint(prompt, config.model);
  if (proxyText) {
    return { text: proxyText, source: 'gemini' };
  }

  // 2. Si no hay proxy serverless (ej. uso local), usa la API Key configurada o VITE_GEMINI_API_KEY
  const envKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) || '';
  const effectiveKey = config.apiKey.trim() || envKey.trim();

  if (!effectiveKey) {
    return fallbackLocal(
      'No hay clave de Gemini configurada; se usó el motor local automáticamente.'
    );
  }

  try {
    const text = await callGeminiDirect(prompt, effectiveKey, config.model);
    return { text, source: 'gemini' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error de conexión con Gemini';
    return fallbackLocal(`Respaldo local activado (${msg}).`);
  }
}

export async function testGeminiConnection(
  aiSettings: AiSettings
): Promise<{ ok: boolean; message: string }> {
  const testPrompt =
    'Responde únicamente con la frase: Conexión exitosa con Gemini.';

  const proxyText = await callServerlessEndpoint(testPrompt, aiSettings.model);
  if (proxyText) {
    return {
      ok: true,
      message: 'Conectado correctamente mediante servidor seguro (/api/generate-comment).',
    };
  }

  const envKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) || '';
  const effectiveKey = aiSettings.apiKey.trim() || envKey.trim();
  if (!effectiveKey) {
    return {
      ok: false,
      message:
        'Ingresa tu API Key de Google AI Studio o configura GEMINI_API_KEY en tu servidor (Vercel).',
    };
  }

  try {
    await callGeminiDirect(testPrompt, effectiveKey, aiSettings.model);
    return {
      ok: true,
      message: `Conexión exitosa con ${aiSettings.model}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con la API de Gemini.',
    };
  }
}
