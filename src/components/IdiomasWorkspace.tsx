import { Check, Copy, Languages, RefreshCw, Wand2 } from 'lucide-react';
import { useState } from 'react';
import {
  ENGLISH_ATTITUDE,
  ENGLISH_HOME_TIPS,
  ENGLISH_NEEDS_SUPPORT,
  ENGLISH_STRENGTHS_EARLY,
  ENGLISH_STRENGTHS_UPPER,
  FRENCH_IMPROVEMENTS,
  FRENCH_PROFILE,
  FRENCH_RECOMMENDATIONS,
  FRENCH_SKILLS,
  isEarlyPrimary,
} from '../data/pedagogicalCatalog';
import {
  generateEnglishComment,
  generateFrenchComment,
  toCleanAcademicText,
} from '../services/commentGenerator';
import type { CommentLength, Student, StudentSelections } from '../types';
import { ChipGroup } from './ChipGroup';

interface IdiomasWorkspaceProps {
  student: Student;
  onUpdateStudent: (updated: Student) => void;
}

export function IdiomasWorkspace({
  student,
  onUpdateStudent,
}: IdiomasWorkspaceProps) {
  const [copiedKey, setCopiedKey] = useState<'en' | 'fr' | null>(null);
  const early = isEarlyPrimary(student.grade);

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

  const copyClean = async (lang: 'en' | 'fr', text: string) => {
    const clean = toCleanAcademicText(text);
    if (!clean) return;
    await navigator.clipboard.writeText(clean).catch(() => {});
    setCopiedKey(lang);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-5 p-4 lg:p-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Languages className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Vista de Idiomas — {student.name}
            </h2>
            <p className="text-xs text-slate-500">
              {student.grade} · {early ? 'Nivel Inicial (Phonics / CVC Words)' : 'Nivel Avanzado (Grammar / Reading / Speaking)'}
              {student.selections.adaptation !== 'none' && (
                <span className="ml-2 rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
                  {student.selections.adaptation === 'above'
                    ? 'Higher Curriculum Adaptations'
                    : 'Curriculum Adaptations'}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Split Grid: English & French */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* ENGLISH PANEL */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h3 className="text-sm font-bold text-teal-800">
              🇬🇧 English Comment (3–5 sentences)
            </h3>
            <div className="flex items-center gap-1 text-[11px]">
              {(['corto', 'estandar', 'detallado'] as CommentLength[]).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => {
                    const updated = { ...student, lengthEn: len };
                    updated.commentEn = generateEnglishComment(updated, len);
                    onUpdateStudent(updated);
                  }}
                  className={`rounded px-2 py-0.5 font-semibold capitalize ${
                    student.lengthEn === len
                      ? 'bg-teal-100 text-teal-800'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {len === 'estandar' ? 'Estándar' : len}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 p-4">
            <ChipGroup
              title={
                early
                  ? 'Strengths (1st–2nd Grade: Phonics & CVC)'
                  : 'Strengths (3rd–6th Grade: Grammar, Reading & Speaking)'
              }
              options={early ? ENGLISH_STRENGTHS_EARLY : ENGLISH_STRENGTHS_UPPER}
              selected={student.selections.englishStrengths}
              onToggle={(v) => toggleChip('englishStrengths', v)}
              tone="emerald"
            />
            <ChipGroup
              title="Attitude, Instructions & English vs. Spanish Use"
              options={ENGLISH_ATTITUDE}
              selected={student.selections.englishAttitude}
              onToggle={(v) => toggleChip('englishAttitude', v)}
              tone="indigo"
            />
            <ChipGroup
              title="Next Term Goal"
              options={ENGLISH_NEEDS_SUPPORT}
              selected={student.selections.englishNeedsSupport}
              onToggle={(v) => toggleChip('englishNeedsSupport', v)}
              tone="amber"
            />
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                Practical Home Recommendation (&quot;At home...&quot;)
              </label>
              <select
                value={student.selections.englishHomeTip}
                onChange={(e) => updateSelections({ englishHomeTip: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              >
                <option value="">Seleccionar sugerencia para casa...</option>
                {ENGLISH_HOME_TIPS.map((tip) => (
                  <option key={tip} value={tip}>
                    At home, {tip}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateStudent({
                      ...student,
                      commentEn: generateEnglishComment(student, student.lengthEn),
                      status: student.status === 'pendiente' ? 'borrador' : student.status,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Generar Inglés
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextVar = student.variantEn + 1;
                    onUpdateStudent({
                      ...student,
                      variantEn: nextVar,
                      commentEn: generateEnglishComment(
                        { ...student, variantEn: nextVar },
                        student.lengthEn
                      ),
                      updatedAt: new Date().toISOString(),
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Otra redacción
                </button>
              </div>
              <button
                type="button"
                onClick={() => copyClean('en', student.commentEn)}
                disabled={!student.commentEn.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {copiedKey === 'en' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ¡Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>

            <textarea
              value={student.commentEn}
              onChange={(e) =>
                onUpdateStudent({
                  ...student,
                  commentEn: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              rows={6}
              placeholder="Generated English comment will appear here..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-800 outline-none focus:border-teal-400 focus:bg-white"
            />
          </div>
        </section>

        {/* FRENCH PANEL */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h3 className="text-sm font-bold text-violet-800">
              🇫🇷 Commentaire de Français (2–4 phrases)
            </h3>
            <div className="flex items-center gap-1 text-[11px]">
              {(['corto', 'estandar', 'detallado'] as CommentLength[]).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => {
                    const updated = { ...student, lengthFr: len };
                    updated.commentFr = generateFrenchComment(updated, len);
                    onUpdateStudent(updated);
                  }}
                  className={`rounded px-2 py-0.5 font-semibold capitalize ${
                    student.lengthFr === len
                      ? 'bg-violet-100 text-violet-800'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {len === 'estandar' ? 'Estándar' : len}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 p-4">
            <ChipGroup
              title="Profil attitudinal (accord de genre automatique)"
              options={FRENCH_PROFILE.map((p) => ({
                value: p.id,
                label: student.gender === 'F' ? p.f : p.m,
              }))}
              selected={student.selections.frenchProfile}
              onToggle={(v) => toggleChip('frenchProfile', v)}
              tone="violet"
            />
            <ChipGroup
              title="Vocabulaire, grammaire, oral et écrit"
              options={FRENCH_SKILLS}
              selected={student.selections.frenchSkills}
              onToggle={(v) => toggleChip('frenchSkills', v)}
              tone="emerald"
            />
            <ChipGroup
              title="Axes de progrès (optionnel)"
              options={FRENCH_IMPROVEMENTS}
              selected={student.selections.frenchImprovements}
              onToggle={(v) => toggleChip('frenchImprovements', v)}
              tone="amber"
            />
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                Recommandation (&quot;Je l&apos;encourage à...&quot; / &quot;Je lui recommande de...&quot;)
              </label>
              <select
                value={student.selections.frenchRecommendation}
                onChange={(e) =>
                  updateSelections({ frenchRecommendation: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-violet-500 focus:bg-white"
              >
                <option value="">Seleccionar recomendación en francés...</option>
                {FRENCH_RECOMMENDATIONS.map((rec) => (
                  <option key={rec} value={rec}>
                    {rec}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateStudent({
                      ...student,
                      commentFr: generateFrenchComment(student, student.lengthFr),
                      status: student.status === 'pendiente' ? 'borrador' : student.status,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Generar Francés
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextVar = student.variantFr + 1;
                    onUpdateStudent({
                      ...student,
                      variantFr: nextVar,
                      commentFr: generateFrenchComment(
                        { ...student, variantFr: nextVar },
                        student.lengthFr
                      ),
                      updatedAt: new Date().toISOString(),
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Otra redacción
                </button>
              </div>
              <button
                type="button"
                onClick={() => copyClean('fr', student.commentFr)}
                disabled={!student.commentFr.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {copiedKey === 'fr' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ¡Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>

            <textarea
              value={student.commentFr}
              onChange={(e) =>
                onUpdateStudent({
                  ...student,
                  commentFr: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              rows={6}
              placeholder="Le commentaire en français apparaîtra ici..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-800 outline-none focus:border-violet-400 focus:bg-white"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
