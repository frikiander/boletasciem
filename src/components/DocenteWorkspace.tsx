import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  User,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ADAPTATION_SUBJECTS,
  COMPREHENSION_LEVELS,
  HOME_RECOMMENDATIONS,
  INTEGRALIDAD_AREAS,
  MATH_IMPROVEMENTS,
  MATH_STRENGTHS,
  READING_TYPES,
  SOCIOEMOTIONAL_IMPROVEMENTS,
  SOCIOEMOTIONAL_STRENGTHS,
  SPANISH_ADJECTIVES,
  WRITING_IMPROVEMENTS,
  WRITING_SKILLS,
} from '../data/pedagogicalCatalog';
import { generateSpanishWithOptionalAi } from '../services/aiGenerator';
import {
  evaluateSpanishCriteria,
  toCleanAcademicText,
} from '../services/commentGenerator';
import { exportToDocx, exportToPdf } from '../services/exporter';
import { inferGenderFromName } from '../services/importer';
import type {
  AdaptationType,
  AppSettings,
  CommentLength,
  Gender,
  Student,
  StudentSelections,
} from '../types';
import { ChipGroup } from './ChipGroup';

interface DocenteWorkspaceProps {
  student: Student;
  settings: AppSettings;
  onUpdateStudent: (updated: Student) => void;
}

const WIZARD_STEPS = [
  { id: 'perfil', label: '1. Perfil y AC' },
  { id: 'lengua', label: '2. Lengua' },
  { id: 'matematica', label: '3. Matemática' },
  { id: 'socio', label: '4. Convivencia' },
  { id: 'integralidad', label: '5. Integralidad' },
] as const;

type WizardStepId = (typeof WIZARD_STEPS)[number]['id'];

export function DocenteWorkspace({
  student,
  settings,
  onUpdateStudent,
}: DocenteWorkspaceProps) {
  const [activeWizardStep, setActiveWizardStep] = useState<WizardStepId>('perfil');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genBadge, setGenBadge] = useState<{
    source: 'gemini' | 'local';
    note?: string;
  } | null>(null);

  const hasName = student.name.trim().length >= 2;

  const criteria = useMemo(() => evaluateSpanishCriteria(student), [student]);
  const passedCriteria = criteria.filter((c) => c.passed).length;

  const updateSelections = (patch: Partial<StudentSelections>) => {
    onUpdateStudent({
      ...student,
      selections: { ...student.selections, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleChip = (field: keyof StudentSelections, value: string) => {
    const current = (student.selections[field] as string[]) || [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    updateSelections({ [field]: next });
  };

  const handleNameChange = (newName: string) => {
    const inferredGender =
      newName.trim().length >= 2 ? inferGenderFromName(newName) : student.gender;
    onUpdateStudent({
      ...student,
      name: newName,
      gender: inferredGender,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleGenerateSpanish = async (regenerate = false) => {
    setIsGenerating(true);
    try {
      const nextVariant = regenerate ? student.variantEs + 1 : student.variantEs;
      const candidate: Student = {
        ...student,
        variantEs: nextVariant,
        integrateSpecialists: true,
      };
      const result = await generateSpanishWithOptionalAi(
        candidate,
        student.lengthEs,
        settings.ai,
        regenerate
      );
      setGenBadge({ source: result.source, note: result.fallbackReason });
      onUpdateStudent({
        ...candidate,
        commentEs: result.text,
        status: 'borrador',
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLengthChange = async (length: CommentLength) => {
    const updated: Student = {
      ...student,
      lengthEs: length,
      integrateSpecialists: true,
      updatedAt: new Date().toISOString(),
    };
    onUpdateStudent(updated);

    if (student.commentEs.trim()) {
      setIsGenerating(true);
      try {
        const result = await generateSpanishWithOptionalAi(
          updated,
          length,
          settings.ai,
          false
        );
        setGenBadge({ source: result.source, note: result.fallbackReason });
        onUpdateStudent({
          ...updated,
          commentEs: result.text,
          updatedAt: new Date().toISOString(),
        });
      } finally {
        setIsGenerating(false);
      }
    }
  };

  const copyPlainText = async () => {
    const cleaned = toCleanAcademicText(student.commentEs);
    if (!cleaned) return;
    try {
      await navigator.clipboard.writeText(cleaned);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = cleaned;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const wordCount = student.commentEs.trim()
    ? student.commentEs.trim().split(/\s+/).length
    : 0;

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      {/* Step 1: Student Name Input Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <label
                htmlFor="student-name-input"
                className="mb-1 block text-xs font-bold text-slate-500"
              >
                Nombre del estudiante
              </label>
              <input
                id="student-name-input"
                type="text"
                autoFocus
                value={student.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Escribe el nombre y apellido del estudiante..."
                className="font-display w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-base font-bold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Gender toggle */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold text-slate-400">
                Concordancia
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                {(['F', 'M'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      onUpdateStudent({
                        ...student,
                        gender: g,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`rounded-lg px-3 py-1 transition ${
                      student.gender === g
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {g === 'F' ? 'Femenino' : 'Masculino'}
                  </button>
                ))}
              </div>
            </div>

            {/* Individual Word/PDF once name & comment exist */}
            {hasName && (
              <div className="flex items-center gap-1.5 self-end">
                <button
                  type="button"
                  onClick={() => exportToDocx([student], settings, student.name)}
                  disabled={!student.commentEs.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  title="Descargar Word individual (.docx)"
                >
                  <FileText className="h-3.5 w-3.5 text-blue-600" />
                  Word
                </button>
                <button
                  type="button"
                  onClick={() => exportToPdf([student], settings, student.name)}
                  disabled={!student.commentEs.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  title="Descargar PDF individual (.pdf)"
                >
                  <FileText className="h-3.5 w-3.5 text-rose-600" />
                  PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Progressive Disclosure: Show Wizard & Generator once the teacher enters the student's name */}
      {!hasName ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Wand2 className="h-6 w-6" />
          </div>
          <h2 className="font-display text-base font-bold text-slate-800">
            Escribe el nombre del estudiante para comenzar
          </h2>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            En cuanto ingreses el nombre arriba, aparecerá el panel de selección rápida por bloques y el generador de comentarios en español con concordancia automática.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* LEFT COLUMN: Interactive 5-Block Wizard */}
          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-6">
            <div className="border-b border-slate-200 px-4 py-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Selección Rápida por Bloques
                </h3>
                <span className="text-[11px] font-medium text-slate-500">
                  Haz clic en los chips para armar el perfil
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {WIZARD_STEPS.map((step) => {
                  const active = activeWizardStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveWizardStep(step.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {step.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 space-y-5 p-4">
              {activeWizardStep === 'perfil' && (
                <>
                  <ChipGroup
                    title="Adjetivos de perfil y personalidad"
                    subtitle="Selecciona 2 o 3 adjetivos (concordancia de género automática)"
                    maxHint={`${student.selections.adjectives.length} seleccionados`}
                    options={SPANISH_ADJECTIVES.map((a) => ({
                      value: a.id,
                      label: student.gender === 'F' ? a.f : a.m,
                    }))}
                    selected={student.selections.adjectives}
                    onToggle={(val) => toggleChip('adjectives', val)}
                    tone="indigo"
                  />

                  <div className="rounded-xl border border-purple-200/80 bg-purple-50/40 p-3.5">
                    <h4 className="text-xs font-bold text-purple-900">
                      Adaptación Curricular (Regla obligatoria si aplica)
                    </h4>
                    <p className="mt-0.5 text-[11px] text-purple-700/80">
                      Si se activa, el generador la integrará de forma natural y constructiva en el comentario final.
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'none', label: 'Ninguna' },
                          { id: 'below', label: 'Por debajo' },
                          { id: 'above', label: 'Por encima' },
                        ] as Array<{ id: AdaptationType; label: string }>
                      ).map((opt) => {
                        const isActive =
                          student.selections.adaptation === opt.id ||
                          (opt.id === 'below' &&
                            student.selections.adaptation === 'standard');
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateSelections({
                                adaptation: opt.id,
                                adaptationSubjects:
                                  opt.id === 'none'
                                    ? []
                                    : student.selections.adaptationSubjects?.length
                                      ? student.selections.adaptationSubjects
                                      : ['Todas las asignaturas'],
                              })
                            }
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                              isActive
                                ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                                : 'border-purple-200 bg-white text-purple-900 hover:bg-purple-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {student.selections.adaptation !== 'none' && (
                      <div className="mt-3 space-y-2.5">
                        <div>
                          <p className="mb-1.5 text-[11px] font-bold text-purple-900">
                            ¿En qué asignatura(s) aplica?
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {ADAPTATION_SUBJECTS.map((subj) => {
                              const current =
                                student.selections.adaptationSubjects || [];
                              const selected = current.includes(subj);
                              return (
                                <button
                                  key={subj}
                                  type="button"
                                  onClick={() => {
                                    if (subj === 'Todas las asignaturas') {
                                      updateSelections({
                                        adaptationSubjects: selected
                                          ? []
                                          : ['Todas las asignaturas'],
                                      });
                                    } else {
                                      const withoutAll = current.filter(
                                        (s) => s !== 'Todas las asignaturas'
                                      );
                                      const next = withoutAll.includes(subj)
                                        ? withoutAll.filter((s) => s !== subj)
                                        : [...withoutAll, subj];
                                      updateSelections({
                                        adaptationSubjects: next,
                                      });
                                    }
                                  }}
                                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                    selected
                                      ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                                      : 'border-purple-200 bg-white text-purple-900 hover:bg-purple-50'
                                  }`}
                                >
                                  {subj}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <input
                          type="text"
                          value={student.selections.adaptationNote}
                          onChange={(e) =>
                            updateSelections({ adaptationNote: e.target.value })
                          }
                          placeholder="Nota opcional sobre estrategias de adaptación (ej. consignas segmentadas, retos avanzados...)"
                          className="w-full rounded-lg border border-purple-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-purple-500"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeWizardStep === 'lengua' && (
                <>
                  <ChipGroup
                    title="Tipo y fluidez de lectura"
                    options={READING_TYPES}
                    selected={student.selections.readingTypes}
                    onToggle={(val) => toggleChip('readingTypes', val)}
                    tone="indigo"
                  />
                  <ChipGroup
                    title="Comprensión lectora y pensamiento crítico"
                    options={COMPREHENSION_LEVELS}
                    selected={student.selections.comprehensionLevels}
                    onToggle={(val) => toggleChip('comprehensionLevels', val)}
                    tone="emerald"
                  />
                  <ChipGroup
                    title="Fortalezas en escritura y producción de textos"
                    options={WRITING_SKILLS}
                    selected={student.selections.writingSkills}
                    onToggle={(val) => toggleChip('writingSkills', val)}
                    tone="indigo"
                  />
                  <ChipGroup
                    title="Aspectos a fortalecer en escritura (opcional)"
                    options={WRITING_IMPROVEMENTS}
                    selected={student.selections.writingImprovements}
                    onToggle={(val) => toggleChip('writingImprovements', val)}
                    tone="amber"
                  />
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-800">
                      Observación del Plan Lector / Literatura (opcional)
                    </label>
                    <input
                      type="text"
                      value={student.selections.planLectorHighlight}
                      onChange={(e) =>
                        updateSelections({ planLectorHighlight: e.target.value })
                      }
                      placeholder="Ej.: participó con entusiasmo en las tertulias literarias..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:bg-white"
                    />
                  </div>
                </>
              )}

              {activeWizardStep === 'matematica' && (
                <>
                  <ChipGroup
                    title="Fortalezas en Pensamiento Lógico-Matemático"
                    options={MATH_STRENGTHS}
                    selected={student.selections.mathStrengths}
                    onToggle={(val) => toggleChip('mathStrengths', val)}
                    tone="emerald"
                  />
                  <ChipGroup
                    title="Aspectos a reforzar en Matemática (opcional)"
                    options={MATH_IMPROVEMENTS}
                    selected={student.selections.mathImprovements}
                    onToggle={(val) => toggleChip('mathImprovements', val)}
                    tone="amber"
                  />
                </>
              )}

              {activeWizardStep === 'socio' && (
                <>
                  <ChipGroup
                    title="Fortalezas en convivencia y área socioemocional"
                    options={SOCIOEMOTIONAL_STRENGTHS}
                    selected={student.selections.socioemotionalStrengths}
                    onToggle={(val) => toggleChip('socioemotionalStrengths', val)}
                    tone="emerald"
                  />
                  <ChipGroup
                    title="Aspectos en acompañamiento socioemocional (opcional)"
                    options={SOCIOEMOTIONAL_IMPROVEMENTS}
                    selected={student.selections.socioemotionalImprovements}
                    onToggle={(val) => toggleChip('socioemotionalImprovements', val)}
                    tone="amber"
                  />
                </>
              )}

              {activeWizardStep === 'integralidad' && (
                <>
                  <ChipGroup
                    title="Áreas de Integralidad y proyectos destacados"
                    options={INTEGRALIDAD_AREAS}
                    selected={student.selections.integralidadAreas}
                    onToggle={(val) => toggleChip('integralidadAreas', val)}
                    tone="violet"
                  />

                  <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-3.5">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-violet-600" />
                        <label
                          htmlFor="specialist-note-input"
                          className="text-xs font-bold text-violet-950"
                        >
                          Comentario del especialista (pegar o escribir aquí)
                        </label>
                      </div>
                      {student.aporteIntegralidad.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStudent({
                              ...student,
                              aporteIntegralidad: '',
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          className="text-[11px] font-semibold text-violet-600 hover:text-violet-900"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>
                    <p className="mb-2 text-[11px] text-violet-800/80">
                      Copia y pega o redacta el aporte de los especialistas (Música, Teatro, Robótica, Estudiantina, Educación Financiera, Deportes, etc.). Se integrará de forma fluida al comentario final.
                    </p>
                    <textarea
                      id="specialist-note-input"
                      rows={4}
                      value={student.aporteIntegralidad}
                      onChange={(e) =>
                        onUpdateStudent({
                          ...student,
                          aporteIntegralidad: e.target.value,
                          integrateSpecialists: true,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      placeholder="Ej.: En Robótica y Tecnología sobresale por su ingenio para armar mecanismos y trabajar en equipo..."
                      className="w-full resize-y rounded-lg border border-violet-200 bg-white p-2.5 text-xs leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                    />
                  </div>

                  <ChipGroup
                    title="Recomendaciones concretas para el hogar"
                    options={HOME_RECOMMENDATIONS}
                    selected={student.selections.homeRecommendations}
                    onToggle={(val) => toggleChip('homeRecommendations', val)}
                    tone="indigo"
                  />
                </>
              )}
            </div>
          </section>

          {/* RIGHT COLUMN: Spanish Generator + 5-Criteria Checklist + 1-Click Copy */}
          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-base">🇪🇸</span>
                <h3 className="text-sm font-bold text-slate-900">
                  Comentario Docente (Español)
                </h3>
                {student.commentEs.trim() && (
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </div>

              <div className="flex items-center gap-1 text-[11px]">
                <span className="font-medium text-slate-500">Extensión:</span>
                {(['corto', 'estandar', 'detallado'] as CommentLength[]).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => handleLengthChange(len)}
                    className={`rounded-md px-2 py-1 font-semibold capitalize transition ${
                      student.lengthEs === len
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {len === 'estandar' ? 'Estándar' : len}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleGenerateSpanish(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {isGenerating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  {isGenerating
                    ? settings.ai?.useGemini
                      ? 'Redactando con Gemini...'
                      : 'Generando...'
                    : 'Generar comentario'}
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleGenerateSpanish(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-60"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerar con otra redacción
                </button>
              </div>

              <button
                type="button"
                onClick={copyPlainText}
                disabled={!student.commentEs.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar comentario</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-1 flex-col p-4">
              <textarea
                value={student.commentEs}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateStudent({
                    ...student,
                    commentEs: val,
                    status: val.trim() ? 'borrador' : 'pendiente',
                    updatedAt: new Date().toISOString(),
                  });
                }}
                rows={11}
                placeholder='Selecciona los chips en el panel izquierdo (incluyendo el aporte de Integralidad en el paso 5) y presiona "Generar comentario", o redacta directamente aquí...'
                className="w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 text-sm leading-relaxed text-slate-800 outline-none focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  {wordCount} palabras · {student.commentEs.length} caracteres
                </span>
                {genBadge ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      genBadge.source === 'gemini'
                        ? 'bg-violet-50 text-violet-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                    title={genBadge.note}
                  >
                    {genBadge.source === 'gemini'
                      ? '✨ Redactado con Gemini'
                      : genBadge.note
                        ? '⚡ Respaldo local automático'
                        : '⚡ Motor local'}
                  </span>
                ) : (
                  <span>Optimizado para pegar en texto plano limpio</span>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800">
                    Checklist Automático de los 5 Criterios Pedagógicos
                  </h4>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      passedCriteria === 5
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {passedCriteria}/5 cumplidos
                  </span>
                </div>
                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {criteria.map((c) => (
                    <li
                      key={c.id}
                      className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[11px] ${
                        c.passed
                          ? 'bg-emerald-50/80 text-emerald-800'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200/80'
                      }`}
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          c.passed ? 'text-emerald-600' : 'text-slate-300'
                        }`}
                      />
                      <div>
                        <p className="font-semibold">{c.label}</p>
                        <p className="text-[10px] opacity-80">{c.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
