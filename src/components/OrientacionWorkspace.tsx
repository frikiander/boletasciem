import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { evaluateSpanishCriteria } from '../services/commentGenerator';
import type { ReviewStatus, Student } from '../types';

interface OrientacionWorkspaceProps {
  student: Student;
  allStudents: Student[];
  onSelectStudent: (id: string) => void;
  onUpdateStudent: (updated: Student) => void;
}

const STATUS_BADGE: Record<ReviewStatus, { label: string; cls: string }> = {
  pendiente: { label: 'Pendiente', cls: 'bg-slate-100 text-slate-600' },
  borrador: { label: 'Borrador', cls: 'bg-amber-50 text-amber-700' },
  en_revision: { label: 'En Revisión', cls: 'bg-blue-50 text-blue-700' },
  aprobado: { label: 'Aprobado / Cerrado', cls: 'bg-emerald-50 text-emerald-700' },
};

export function OrientacionWorkspace({
  student,
  allStudents,
  onSelectStudent,
  onUpdateStudent,
}: OrientacionWorkspaceProps) {
  const [tableFilter, setTableFilter] = useState<
    'ALL' | 'en_revision' | 'orientacion' | 'adaptacion'
  >('ALL');

  const stats = useMemo(() => {
    return {
      total: allStudents.length,
      pendiente: allStudents.filter((s) => s.status === 'pendiente').length,
      borrador: allStudents.filter((s) => s.status === 'borrador').length,
      en_revision: allStudents.filter((s) => s.status === 'en_revision').length,
      aprobado: allStudents.filter((s) => s.status === 'aprobado').length,
      orientacion: allStudents.filter((s) => s.entregaOrientacion).length,
    };
  }, [allStudents]);

  const filteredList = useMemo(() => {
    if (tableFilter === 'en_revision') {
      return allStudents.filter((s) => s.status === 'en_revision');
    }
    if (tableFilter === 'orientacion') {
      return allStudents.filter((s) => s.entregaOrientacion);
    }
    if (tableFilter === 'adaptacion') {
      return allStudents.filter((s) => s.selections.adaptation !== 'none');
    }
    return allStudents;
  }, [allStudents, tableFilter]);

  const criteria = useMemo(() => evaluateSpanishCriteria(student), [student]);

  const approveAndClose = () => {
    onUpdateStudent({
      ...student,
      status: 'aprobado',
      closedAt: new Date().toLocaleString('es-VE'),
      updatedAt: new Date().toISOString(),
    });
  };

  const returnToDraft = () => {
    onUpdateStudent({
      ...student,
      status: 'borrador',
      closedAt: null,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5 p-4 lg:p-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Nómina', val: stats.total, color: 'text-slate-900 bg-white' },
          { label: 'Pendientes', val: stats.pendiente, color: 'text-slate-600 bg-slate-50' },
          { label: 'Borradores', val: stats.borrador, color: 'text-amber-700 bg-amber-50/70' },
          { label: 'En Revisión', val: stats.en_revision, color: 'text-blue-700 bg-blue-50/70' },
          { label: 'Aprobados', val: stats.aprobado, color: 'text-emerald-700 bg-emerald-50/70' },
          { label: 'Con Orientación', val: stats.orientacion, color: 'text-rose-700 bg-rose-50/70' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-2xl border border-slate-200/80 p-3.5 shadow-xs ${kpi.color}`}
          >
            <p className="text-[11px] font-semibold opacity-80">{kpi.label}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{kpi.val}</p>
          </div>
        ))}
      </div>

      {/* Selected Student Review & Internal Orientation Control */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Comment Inspection & Final Adjustment */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Revisión: {student.name}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {student.grade} · {student.promocion} ·{' '}
                {student.closedAt ? `Cerrado el ${student.closedAt}` : 'Sin cierre definitivo'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={returnToDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Devolver a Borrador
              </button>
              <button
                type="button"
                onClick={approveAndClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Aprobar y Cerrar
              </button>
            </div>
          </div>

          {/* Criteria pills */}
          <div className="flex flex-wrap gap-1.5">
            {criteria.map((c) => (
              <span
                key={c.id}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  c.passed
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {c.label}
              </span>
            ))}
          </div>

          {/* Editable comments for coordinator adjustment */}
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                🇪🇸 Comentario Docente (Español)
              </label>
              <textarea
                rows={5}
                value={student.commentEs}
                onChange={(e) =>
                  onUpdateStudent({
                    ...student,
                    commentEs: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-indigo-400 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-teal-800">
                  🇬🇧 Comentario Inglés
                </label>
                <textarea
                  rows={4}
                  value={student.commentEn}
                  onChange={(e) =>
                    onUpdateStudent({
                      ...student,
                      commentEn: e.target.value,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 p-2.5 text-xs leading-relaxed text-slate-800 outline-none focus:border-teal-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-violet-800">
                  🇫🇷 Comentario Francés
                </label>
                <textarea
                  rows={4}
                  value={student.commentFr}
                  onChange={(e) =>
                    onUpdateStudent({
                      ...student,
                      commentFr: e.target.value,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 p-2.5 text-xs leading-relaxed text-slate-800 outline-none focus:border-violet-400 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right: Internal Orientation Control (Private / Non-exportable to public comment) */}
        <section className="flex flex-col gap-4 rounded-2xl border border-rose-200/80 bg-rose-50/30 p-4 shadow-xs xl:col-span-5">
          <div className="flex items-center justify-between border-b border-rose-200/60 pb-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-rose-600" />
              <h3 className="text-sm font-bold text-rose-950">
                Control Interno de Orientación
              </h3>
            </div>
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
              Privado · No público
            </span>
          </div>

          {/* Switch: Entrega con Orientación */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-white p-3.5">
            <div>
              <p className="text-xs font-bold text-slate-900">
                Requiere Entrega con Orientación
              </p>
              <p className="text-[11px] text-slate-500">
                Marca al estudiante para entrega presencial acompañada por el departamento de Orientación.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={student.entregaOrientacion}
              onClick={() =>
                onUpdateStudent({
                  ...student,
                  entregaOrientacion: !student.entregaOrientacion,
                  updatedAt: new Date().toISOString(),
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                student.entregaOrientacion ? 'bg-rose-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                  student.entregaOrientacion ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Private Observations & Appointments */}
          <div className="flex-1">
            <label className="mb-1.5 block text-xs font-bold text-slate-800">
              Citas / Orientación / Observaciones Internas
            </label>
            <textarea
              rows={7}
              value={student.observacionesOrientacion}
              onChange={(e) =>
                onUpdateStudent({
                  ...student,
                  observacionesOrientacion: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="Anotaciones confidenciales de Orientación, citas con representantes o especialistas externos (no se copian al comentario público de la boleta)..."
              className="w-full rounded-xl border border-rose-200 bg-white p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div className="rounded-xl bg-white/80 p-3 text-[11px] text-slate-600 ring-1 ring-rose-100">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Clock className="h-3.5 w-3.5 text-indigo-600" />
              Registro de Cierre
            </div>
            <p className="mt-1">
              Estado actual: <strong>{STATUS_BADGE[student.status].label}</strong>
              <br />
              Fecha/Hora de cierre: <strong>{student.closedAt || 'Pendiente de aprobación'}</strong>
            </p>
          </div>
        </section>
      </div>

      {/* Classroom Review Queue Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <h3 className="text-xs font-bold text-slate-900">
            Bandeja de Revisión y Cierre
          </h3>
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'ALL', label: 'Todos' },
                { id: 'en_revision', label: 'En Revisión' },
                { id: 'orientacion', label: 'Entrega con Orientación' },
                { id: 'adaptacion', label: 'Con Adaptación Curricular' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTableFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  tableFilter === f.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Estudiante</th>
                <th className="px-4 py-2.5">Grado</th>
                <th className="px-4 py-2.5">Estado</th>
                <th className="px-4 py-2.5">Entrega Orientación</th>
                <th className="px-4 py-2.5">Fecha/Hora de Cierre</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => onSelectStudent(s.id)}
                  className={`cursor-pointer transition ${
                    s.id === student.id ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {s.numero}. {s.name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{s.grade}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[s.status].cls}`}
                    >
                      {STATUS_BADGE[s.status].label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {s.entregaOrientacion ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                        <AlertTriangle className="h-3.5 w-3.5" /> Sí
                      </span>
                    ) : (
                      <span className="text-slate-400">No</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {s.closedAt || '—'}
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
