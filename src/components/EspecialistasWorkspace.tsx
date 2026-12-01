import { BookOpen, Sparkles, Trophy, Wand2 } from 'lucide-react';
import { INTEGRALIDAD_AREAS } from '../data/pedagogicalCatalog';
import { generateSpanishComment } from '../services/commentGenerator';
import type { Student } from '../types';
import { ChipGroup } from './ChipGroup';

interface EspecialistasWorkspaceProps {
  student: Student;
  allStudents: Student[];
  onSelectStudent: (id: string) => void;
  onUpdateStudent: (updated: Student) => void;
}

export function EspecialistasWorkspace({
  student,
  allStudents,
  onSelectStudent,
  onUpdateStudent,
}: EspecialistasWorkspaceProps) {
  const toggleArea = (area: string) => {
    const current = student.selections.integralidadAreas;
    const next = current.includes(area)
      ? current.filter((a) => a !== area)
      : [...current, area];
    onUpdateStudent({
      ...student,
      selections: { ...student.selections, integralidadAreas: next },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleIntegrateAndRefresh = () => {
    const updated: Student = {
      ...student,
      integrateSpecialists: true,
      updatedAt: new Date().toISOString(),
    };
    updated.commentEs = generateSpanishComment(updated, updated.lengthEs);
    onUpdateStudent(updated);
  };

  return (
    <div className="space-y-5 p-4 lg:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Bandeja de Especialistas — {student.name}
            </h2>
            <p className="text-xs text-slate-500">
              Registra aportes de Integralidad, Literatura / Plan Lector y Otras Áreas (ADP, Valores, Deportes).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleIntegrateAndRefresh}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-violet-700"
        >
          <Wand2 className="h-3.5 w-3.5" />
          Integrar aportes al comentario principal
        </button>
      </div>

      {/* Selected Student Specialist Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-3">
          <ChipGroup
            title="Áreas de Integralidad donde destaca o participa"
            subtitle="Música, Teatro, Robótica, Estudiantina, Educación Financiera, clubes o cierres de proyecto"
            options={INTEGRALIDAD_AREAS}
            selected={student.selections.integralidadAreas}
            onToggle={toggleArea}
            tone="violet"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-2 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-600" />
            <h3 className="text-xs font-bold text-slate-900">Aporte Integralidad</h3>
          </div>
          <p className="mb-2 text-[11px] text-slate-500">
            Fortalezas o aspectos de mejora en Música, Teatro, Robótica, Estudiantina, Educación Financiera, etc.
          </p>
          <textarea
            rows={5}
            value={student.aporteIntegralidad}
            onChange={(e) =>
              onUpdateStudent({
                ...student,
                aporteIntegralidad: e.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            placeholder="Ej.: en Robótica destaca por su creatividad para diseñar prototipos y apoyar a su equipo..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-violet-400 focus:bg-white"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-2 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-900">
              Comentario Literatura / Plan Lector
            </h3>
          </div>
          <p className="mb-2 text-[11px] text-slate-500">
            Observaciones sobre hábitos lectores, tertulias, comprensión o disfrute literario.
          </p>
          <textarea
            rows={5}
            value={student.comentarioLiteratura}
            onChange={(e) =>
              onUpdateStudent({
                ...student,
                comentarioLiteratura: e.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            placeholder="Ej.: muestra gran entusiasmo en el Plan Lector y comparte inferencias muy acertadas..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-indigo-400 focus:bg-white"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-2 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-900">
              Otras Áreas (ADP / Valores / Deportes)
            </h3>
          </div>
          <p className="mb-2 text-[11px] text-slate-500">
            Aportes puntuales de Educación Física, clubes deportivos, Valores o ADP.
          </p>
          <textarea
            rows={5}
            value={student.otrasAreas}
            onChange={(e) =>
              onUpdateStudent({
                ...student,
                otrasAreas: e.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            placeholder="Ej.: en ADP y Valores promueve el respeto y colabora con actitud positiva..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-emerald-400 focus:bg-white"
          />
        </div>
      </div>

      {/* Quick Classroom Specialist Overview Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-4 py-3">
          <h3 className="text-xs font-bold text-slate-900">
            Resumen rápido de aportes del salón ({allStudents.length} estudiantes)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Estudiante</th>
                <th className="px-4 py-2.5">Grado</th>
                <th className="px-4 py-2.5">Integralidad</th>
                <th className="px-4 py-2.5">Literatura</th>
                <th className="px-4 py-2.5">Otras Áreas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allStudents.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => onSelectStudent(s.id)}
                  className={`cursor-pointer transition ${
                    s.id === student.id ? 'bg-violet-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {s.numero}. {s.name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{s.grade}</td>
                  <td className="max-w-xs truncate px-4 py-2.5 text-slate-600">
                    {s.aporteIntegralidad || <span className="text-slate-300">—</span>}
                  </td>
                  <td className="max-w-xs truncate px-4 py-2.5 text-slate-600">
                    {s.comentarioLiteratura || <span className="text-slate-300">—</span>}
                  </td>
                  <td className="max-w-xs truncate px-4 py-2.5 text-slate-600">
                    {s.otrasAreas || <span className="text-slate-300">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
