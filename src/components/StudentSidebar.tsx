import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  FileEdit,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReviewStatus, Student } from '../types';

interface StudentSidebarProps {
  students: Student[];
  selectedStudentId: string | null;
  gradeFilter: string;
  onSelectStudent: (id: string) => void;
  onGradeFilterChange: (grade: string) => void;
  onOpenImport: (initialTab?: 'file' | 'paste' | 'single') => void;
  onMoveStudent: (id: string, direction: 'up' | 'down') => void;
  onDeleteStudent: (id: string) => void;
}

const STATUS_CONFIG: Record<
  ReviewStatus,
  { label: string; dot: string; badge: string; icon: typeof Clock }
> = {
  pendiente: {
    label: 'Pendiente',
    dot: 'bg-slate-300',
    badge: 'bg-slate-100 text-slate-600',
    icon: Clock,
  },
  borrador: {
    label: 'Borrador',
    dot: 'bg-amber-400',
    badge: 'bg-amber-50 text-amber-700',
    icon: FileEdit,
  },
  en_revision: {
    label: 'En Revisión',
    dot: 'bg-blue-500',
    badge: 'bg-blue-50 text-blue-700',
    icon: AlertCircle,
  },
  aprobado: {
    label: 'Aprobado',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
};

export function StudentSidebar({
  students,
  selectedStudentId,
  gradeFilter,
  onSelectStudent,
  onGradeFilterChange,
  onOpenImport,
  onMoveStudent,
  onDeleteStudent,
}: StudentSidebarProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const availableGrades = useMemo(() => {
    const set = new Set(students.map((s) => s.grade));
    return Array.from(set);
  }, [students]);

  const gradeScopedStudents = useMemo(() => {
    if (gradeFilter === 'ALL') return students;
    return students.filter((s) => s.grade === gradeFilter);
  }, [students, gradeFilter]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gradeScopedStudents.filter((s) => {
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q) ||
        String(s.numero).includes(q);
      const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [gradeScopedStudents, search, statusFilter]);

  const completedCount = useMemo(
    () =>
      gradeScopedStudents.filter(
        (s) => s.status === 'aprobado' || s.status === 'en_revision'
      ).length,
    [gradeScopedStudents]
  );

  const progressPct =
    gradeScopedStudents.length > 0
      ? Math.round((completedCount / gradeScopedStudents.length) * 100)
      : 0;

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-white lg:w-80 xl:w-84">
      {/* Header & Progress */}
      <div className="border-b border-slate-200 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Nómina Escolar</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onOpenImport('single')}
              title="Agregar estudiante"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Nuevo
            </button>
            <button
              type="button"
              onClick={() => onOpenImport('file')}
              title="Importar Excel / CSV / Pegar lista"
              className="inline-flex items-center rounded-lg border border-slate-200 p-1 text-slate-600 transition hover:bg-slate-100 hover:text-indigo-700"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-3 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200/70">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Avance del salón</span>
            <span className="font-bold text-indigo-700">
              {completedCount}/{gradeScopedStudents.length} ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar estudiante..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Filtrar por grado"
            value={gradeFilter}
            onChange={(e) => onGradeFilterChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-400"
          >
            <option value="ALL">Todos los grados ({students.length})</option>
            {availableGrades.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-400"
          >
            <option value="ALL">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="borrador">Borrador</option>
            <option value="en_revision">En Revisión</option>
            <option value="aprobado">Aprobado</option>
          </select>
        </div>
      </div>

      {/* Student List */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredStudents.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <Users className="mb-2 h-8 w-8 text-slate-300" />
            <p className="text-xs font-medium text-slate-500">
              No se encontraron estudiantes con este filtro.
            </p>
            <button
              type="button"
              onClick={() => onOpenImport('paste')}
              className="mt-3 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Cargar nómina rápida
            </button>
          </div>
        ) : (
          <ul className="space-y-1">
            {filteredStudents.map((student) => {
              const isSelected = student.id === selectedStudentId;
              const st = STATUS_CONFIG[student.status];
              return (
                <li
                  key={student.id}
                  className={`group relative rounded-xl border transition-all ${
                    isSelected
                      ? 'border-indigo-300 bg-indigo-50/70 shadow-xs'
                      : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectStudent(student.id)}
                    className="flex w-full items-start gap-2.5 p-2.5 text-left"
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {student.numero}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-slate-900">
                          {student.name}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {student.grade}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${st.badge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                        {student.selections.adaptation !== 'none' && (
                          <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700">
                            {student.selections.adaptation === 'above' ? 'AC+' : 'AC'}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Hover quick actions: reorder / delete */}
                  <div className="absolute top-1.5 right-1.5 hidden items-center gap-0.5 rounded-lg bg-white/95 p-0.5 shadow-xs ring-1 ring-slate-200 group-hover:flex">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveStudent(student.id, 'up');
                      }}
                      title="Subir en la lista"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveStudent(student.id, 'down');
                      }}
                      title="Bajar en la lista"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`¿Eliminar a ${student.name} de la nómina?`)) {
                          onDeleteStudent(student.id);
                        }
                      }}
                      title="Eliminar estudiante"
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
