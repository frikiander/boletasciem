import { saveAs } from 'file-saver';
import {
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  exportToDocx,
  exportToExcel,
  exportToPdf,
} from '../services/exporter';
import { buildBackupPayload, parseBackupPayload } from '../services/storage';
import type { AppBackup, AppSettings, Student } from '../types';

interface ExportModalProps {
  students: Student[];
  selectedStudent: Student | null;
  settings: AppSettings;
  onClose: () => void;
  onRestoreBackup: (backup: AppBackup) => void;
}

export function ExportModal({
  students,
  selectedStudent,
  settings,
  onClose,
  onRestoreBackup,
}: ExportModalProps) {
  const [scope, setScope] = useState<'single' | 'all'>(
    selectedStudent ? 'single' : 'all'
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const targetStudents =
    scope === 'single' && selectedStudent ? [selectedStudent] : students;

  const targetLabel =
    scope === 'single' && selectedStudent
      ? selectedStudent.name
      : 'Comentarios_Guardados';

  const handleWord = async () => {
    if (targetStudents.length === 0) return;
    setBusy(true);
    try {
      await exportToDocx(targetStudents, settings, targetLabel);
      setMessage('Documento Word (.docx) descargado correctamente.');
    } finally {
      setBusy(false);
    }
  };

  const handlePdf = () => {
    if (targetStudents.length === 0) return;
    exportToPdf(targetStudents, settings, targetLabel);
    setMessage('Documento PDF (.pdf) generado correctamente.');
  };

  const handleExcel = () => {
    if (targetStudents.length === 0) return;
    exportToExcel(targetStudents, settings);
    setMessage('Archivo Excel (.xlsx) descargado correctamente.');
  };

  const handleExportJson = () => {
    const payload = buildBackupPayload(settings, students);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    saveAs(
      blob,
      `Respaldo_BoletasPro_${new Date().toISOString().slice(0, 10)}.json`
    );
    setMessage('Respaldo JSON exportado correctamente.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      onRestoreBackup(parsed);
      setMessage(
        `Respaldo restaurado con éxito (${parsed.students.length} estudiantes).`
      );
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : 'No se pudo leer el respaldo JSON.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Exportar Comentarios y Respaldo
            </h2>
            <p className="text-xs text-slate-500">
              Descarga en Word, PDF o Excel, o guarda un respaldo JSON de tus comentarios.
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

        <div className="space-y-5 p-5">
          {message && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              {message}
            </div>
          )}

          {/* Scope selector */}
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">
              ¿Qué deseas exportar?
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!selectedStudent}
                onClick={() => setScope('single')}
                className={`rounded-xl border p-3 text-left text-xs transition disabled:opacity-40 ${
                  scope === 'single'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="font-bold">Estudiante actual</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  {selectedStudent ? selectedStudent.name : 'Escribe un nombre primero'}
                </p>
              </button>

              <button
                type="button"
                disabled={students.length === 0}
                onClick={() => setScope('all')}
                className={`rounded-xl border p-3 text-left text-xs transition disabled:opacity-40 ${
                  scope === 'all'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="font-bold">Todos los guardados</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {students.length} estudiante{students.length === 1 ? '' : 's'}
                </p>
              </button>
            </div>
          </div>

          {/* 3 Export Format Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              disabled={busy || targetStudents.length === 0}
              onClick={handleWord}
              className="flex flex-col items-start gap-2 rounded-2xl border border-blue-200 bg-blue-50/40 p-4 text-left transition hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50"
            >
              <FileText className="h-6 w-6 text-blue-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">Word (.docx)</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Editable, Century Gothic, listo para copiar.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={busy || targetStudents.length === 0}
              onClick={handlePdf}
              className="flex flex-col items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50/40 p-4 text-left transition hover:border-rose-400 hover:bg-rose-50 disabled:opacity-50"
            >
              <FileText className="h-6 w-6 text-rose-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">PDF (.pdf)</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Maquetado limpio listo para archivo o impresión.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={busy || targetStudents.length === 0}
              onClick={handleExcel}
              className="flex flex-col items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 text-left transition hover:border-emerald-400 hover:bg-emerald-50 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-6 w-6 text-emerald-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">Excel (.xlsx)</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Tabla consolidada con comentarios e integralidad.
                </p>
              </div>
            </button>
          </div>

          {/* JSON Backup & Restore */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Database className="h-4 w-4 text-slate-600" />
              <h3 className="text-xs font-bold text-slate-800">
                Respaldo entre Dispositivos (.json)
              </h3>
            </div>
            <p className="mb-3 text-[11px] text-slate-500">
              Tus comentarios se guardan automáticamente en este navegador. Exporta un archivo `.json` si deseas respaldarlos o continuar en otra computadora.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar Respaldo (.json)
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                <Upload className="h-3.5 w-3.5" />
                Restaurar Respaldo (.json)
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
