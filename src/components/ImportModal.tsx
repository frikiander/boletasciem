import {
  CheckCircle2,
  ClipboardPaste,
  FileSpreadsheet,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_PROMOCION_BY_GRADE,
  GRADE_LEVELS,
} from '../data/pedagogicalCatalog';
import {
  type ParsedStudentDraft,
  draftsToStudents,
  inferGenderFromName,
  parsePastedRoster,
  parseSpreadsheetFile,
} from '../services/importer';
import type { AppSettings, Gender, GradeLevel, Student } from '../types';

interface ImportModalProps {
  initialTab?: 'file' | 'paste' | 'single';
  settings: AppSettings;
  existingStudents: Student[];
  onClose: () => void;
  onImportStudents: (newStudents: Student[], replaceExisting: boolean) => void;
}

export function ImportModal({
  initialTab = 'file',
  settings,
  existingStudents,
  onClose,
  onImportStudents,
}: ImportModalProps) {
  const [tab, setTab] = useState<'file' | 'paste' | 'single'>(initialTab);
  const [targetGrade, setTargetGrade] = useState<GradeLevel>('4.º Grado');
  const [replaceExisting, setReplaceExisting] = useState(false);

  // Paste state
  const [pastedText, setPastedText] = useState('');
  const [previewDrafts, setPreviewDrafts] = useState<ParsedStudentDraft[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Single student state
  const [singleName, setSingleName] = useState('');
  const [singleGender, setSingleGender] = useState<Gender>('F');
  const [singleGrade, setSingleGrade] = useState<GradeLevel>('4.º Grado');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const drafts = await parseSpreadsheetFile(
        file,
        targetGrade,
        settings.activeLapso,
        settings.schoolYear
      );
      if (drafts.length === 0) {
        setErrorMsg(
          'No se detectaron estudiantes en el archivo. Verifica que exista una columna "Estudiante" o "Nombre".'
        );
        return;
      }
      setPreviewDrafts(drafts);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error al leer el archivo Excel/CSV.'
      );
    }
  };

  const handleParsePaste = () => {
    setErrorMsg(null);
    const drafts = parsePastedRoster(
      pastedText,
      targetGrade,
      settings.activeLapso,
      settings.schoolYear
    );
    if (drafts.length === 0) {
      setErrorMsg('Pega al menos un nombre de estudiante (uno por línea).');
      return;
    }
    setPreviewDrafts(drafts);
  };

  const handleConfirmPreview = () => {
    if (previewDrafts.length === 0) return;
    const base = replaceExisting ? [] : existingStudents;
    const created = draftsToStudents(previewDrafts, base);
    onImportStudents(created, replaceExisting);
    onClose();
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleName.trim()) return;
    const draft: ParsedStudentDraft = {
      name: singleName.trim(),
      gender: singleGender,
      grade: singleGrade,
      promocion: DEFAULT_PROMOCION_BY_GRADE[singleGrade],
      lapso: settings.activeLapso,
      schoolYear: settings.schoolYear,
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
    const created = draftsToStudents([draft], existingStudents);
    onImportStudents(created, false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Carga Rápida de Nómina de Estudiantes
            </h2>
            <p className="text-xs text-slate-500">
              Importa desde Excel (`Comentarios Boletas.xlsx` o CSV), pega el listado o agrega un estudiante.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-2">
          {[
            { id: 'file', label: 'Subir Excel / CSV', icon: FileSpreadsheet },
            { id: 'paste', label: 'Pegar Listado', icon: ClipboardPaste },
            { id: 'single', label: 'Agregar Individual', icon: UserPlus },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id as 'file' | 'paste' | 'single');
                  setPreviewDrafts([]);
                  setErrorMsg(null);
                }}
                className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {tab === 'file' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="text-xs font-semibold text-slate-700">
                  Grado por defecto (si el archivo no indica columna Grado):
                </label>
                <select
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(e.target.value as GradeLevel)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  {GRADE_LEVELS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-6 py-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50">
                <Upload className="mb-2 h-8 w-8 text-indigo-500" />
                <span className="text-sm font-semibold text-slate-800">
                  Selecciona un archivo `.xlsx`, `.xls` o `.csv`
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Detecta automáticamente pestañas por grado/promoción y todas las columnas de `Comentarios Boletas.xlsx`
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {tab === 'paste' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="text-xs font-semibold text-slate-700">
                  Asignar al grado:
                </label>
                <select
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(e.target.value as GradeLevel)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  {GRADE_LEVELS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={'Pega un estudiante por línea. Ejemplo:\n1. María Fernanda Pérez\n2. Andrés Felipe Gómez\n3. Sofía Valentina Díaz | F'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:bg-white"
              />

              <button
                type="button"
                onClick={handleParsePaste}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Previsualizar listado y detectar géneros
              </button>
            </div>
          )}

          {tab === 'single' && (
            <form onSubmit={handleAddSingle} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nombre completo del estudiante
                </label>
                <input
                  type="text"
                  required
                  value={singleName}
                  onChange={(e) => {
                    setSingleName(e.target.value);
                    if (e.target.value.trim().length > 2) {
                      setSingleGender(inferGenderFromName(e.target.value));
                    }
                  }}
                  placeholder="Ej.: Gabriel Alejandro Torres"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Grado / Promoción
                  </label>
                  <select
                    value={singleGrade}
                    onChange={(e) => setSingleGrade(e.target.value as GradeLevel)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800"
                  >
                    {GRADE_LEVELS.map((g) => (
                      <option key={g} value={g}>
                        {g} ({DEFAULT_PROMOCION_BY_GRADE[g]})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Género (concordancia automática)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['F', 'M'] as Gender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setSingleGender(g)}
                        className={`rounded-xl border py-2 text-xs font-semibold ${
                          singleGender === g
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {g === 'F' ? 'Femenino' : 'Masculino'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <UserPlus className="h-4 w-4" />
                  Agregar a la nómina
                </button>
              </div>
            </form>
          )}

          {/* Editable Preview Table for File / Paste */}
          {previewDrafts.length > 0 && (
            <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {previewDrafts.length} estudiantes listos para importar
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                  />
                  Reemplazar la nómina actual
                </label>
              </div>

              <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Estudiante</th>
                      <th className="px-3 py-2">Grado</th>
                      <th className="px-3 py-2">Género</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewDrafts.map((d, idx) => (
                      <tr key={`${d.name}-${idx}`}>
                        <td className="px-3 py-1.5 font-medium text-slate-900">
                          {d.name}
                        </td>
                        <td className="px-3 py-1.5 text-slate-600">{d.grade}</td>
                        <td className="px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...previewDrafts];
                              next[idx] = {
                                ...d,
                                gender: d.gender === 'F' ? 'M' : 'F',
                              };
                              setPreviewDrafts(next);
                            }}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-indigo-100 hover:text-indigo-700"
                          >
                            {d.gender === 'F' ? 'Femenino' : 'Masculino'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPreview}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Confirmar Importación ({previewDrafts.length})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
