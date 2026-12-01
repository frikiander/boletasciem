import { Clock, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { DocenteWorkspace } from './components/DocenteWorkspace';
import { ExportModal } from './components/ExportModal';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_SETTINGS,
  createEmptySelections,
} from './data/sampleClassroom';
import {
  loadWorkspaceState,
  loadWorkspaceStateSync,
  saveWorkspaceState,
} from './services/storage';
import type { AppBackup, AppSettings, Lapso, Student } from './types';

function formatRelativeSave(savedAtMs: number | null, nowMs: number): string {
  if (!savedAtMs) return 'Guardado automáticamente';
  const diffSec = Math.max(0, Math.floor((nowMs - savedAtMs) / 1000));
  if (diffSec < 10) return 'Guardado hace unos segundos';
  if (diffSec < 60) return `Guardado hace ${diffSec} s`;
  const mins = Math.floor(diffSec / 60);
  if (mins === 1) return 'Guardado hace 1 min';
  return `Guardado hace ${mins} min`;
}

function createBlankStudent(numero: number, settings: AppSettings): Student {
  return {
    id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    numero,
    schoolYear: settings.schoolYear,
    grade: '4.º Grado',
    promocion: '',
    lapso: settings.activeLapso,
    name: '',
    gender: 'F',
    selections: createEmptySelections(),
    aporteIntegralidad: '',
    comentarioLiteratura: '',
    otrasAreas: '',
    integrateSpecialists: true,
    commentEs: '',
    commentEn: '',
    commentFr: '',
    lengthEs: 'estandar',
    lengthEn: 'estandar',
    lengthFr: 'estandar',
    variantEs: 0,
    variantEn: 0,
    variantFr: 0,
    status: 'pendiente',
    closedAt: null,
    entregaOrientacion: false,
    observacionesOrientacion: '',
    updatedAt: new Date().toISOString(),
  };
}

export function App() {
  const initialSync = useMemo(() => loadWorkspaceStateSync(), []);

  const [settings, setSettings] = useState<AppSettings>(
    initialSync?.settings || DEFAULT_SETTINGS
  );

  // Start clean with a blank student ready to type, while preserving any previously saved students
  const [students, setStudents] = useState<Student[]>(() => {
    const savedNamed = (initialSync?.students || []).filter(
      (s) => s.name.trim().length > 0 && s.commentEs.trim().length > 0
    );
    const blank = createBlankStudent(savedNamed.length + 1, initialSync?.settings || DEFAULT_SETTINGS);
    return [blank, ...savedNamed];
  });

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    () => students[0].id
  );

  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedMs, setLastSavedMs] = useState<number | null>(
    initialSync?.savedAt ? new Date(initialSync.savedAt).getTime() : Date.now()
  );
  const [clockMs, setClockMs] = useState(Date.now());
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const hydratedRef = useRef(false);

  // Hydrate from IndexedDB if newer
  useEffect(() => {
    let mounted = true;
    loadWorkspaceState().then((persisted) => {
      if (!mounted) return;
      if (persisted && persisted.students.length > 0) {
        const persistedTime = new Date(persisted.savedAt).getTime();
        if (!initialSync || persistedTime > new Date(initialSync.savedAt).getTime()) {
          setSettings(persisted.settings);
          setStudents(persisted.students);
          setSelectedStudentId(persisted.students[0].id);
          setLastSavedMs(persistedTime);
        }
      }
      hydratedRef.current = true;
    });
    return () => {
      mounted = false;
    };
  }, [initialSync]);

  // Auto-save whenever students or settings change
  useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
    }
    setIsSaving(true);
    const timer = window.setTimeout(async () => {
      const savedAt = new Date().toISOString();
      // Persist only named students + current active draft
      const toPersist = students.filter(
        (s) => s.id === selectedStudentId || s.name.trim().length > 0
      );
      await saveWorkspaceState({ settings, students: toPersist, savedAt });
      setLastSavedMs(Date.now());
      setIsSaving(false);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [settings, students, selectedStudentId]);

  useEffect(() => {
    const interval = window.setInterval(() => setClockMs(Date.now()), 15000);
    return () => window.clearInterval(interval);
  }, []);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || students[0],
    [students, selectedStudentId]
  );

  const savedHistory = useMemo(
    () => students.filter((s) => s.name.trim().length > 0),
    [students]
  );

  const handleUpdateStudent = (updated: Student) => {
    setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleChangeLapso = (activeLapso: Lapso) => {
    setSettings((prev) => ({ ...prev, activeLapso }));
    setStudents((prev) => prev.map((s) => ({ ...s, lapso: activeLapso })));
  };

  const handleNewStudent = () => {
    // If current is already empty, keep focus on it
    if (selectedStudent && !selectedStudent.name.trim()) {
      return;
    }
    const nextNum = savedHistory.length + 1;
    const blank = createBlankStudent(nextNum, settings);
    setStudents((prev) => [blank, ...prev.filter((s) => s.name.trim().length > 0)]);
    setSelectedStudentId(blank.id);
  };

  const handleDeleteStudent = (id: string) => {
    setStudents((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const blank = createBlankStudent(1, settings);
        setSelectedStudentId(blank.id);
        return [blank];
      }
      if (selectedStudentId === id) {
        setSelectedStudentId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleRestoreBackup = (backup: AppBackup) => {
    setSettings(backup.settings);
    if (backup.students.length > 0) {
      setStudents(backup.students);
      setSelectedStudentId(backup.students[0].id);
    }
  };

  const saveStatusText = isSaving
    ? 'Guardando...'
    : formatRelativeSave(lastSavedMs, clockMs);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <TopBar
        settings={settings}
        saveStatusText={saveStatusText}
        isSaving={isSaving}
        onChangeLapso={handleChangeLapso}
        onNewStudent={handleNewStudent}
        onOpenAiSettings={() => setAiModalOpen(true)}
        onOpenExport={() => setExportModalOpen(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1">
        {/* Compact Recent / Saved Students Strip (only shown when there are saved students) */}
        {savedHistory.length > 0 && (
          <div className="px-4 pt-4 lg:px-6">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-2xs">
              <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <Clock className="h-3.5 w-3.5 text-indigo-500" />
                Guardados ({savedHistory.length}):
              </span>
              {savedHistory.map((s) => {
                const isActive = s.id === selectedStudent.id;
                return (
                  <div
                    key={s.id}
                    className={`group inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition ${
                      isActive
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(s.id)}
                      className="flex items-center gap-1.5"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          s.commentEs.trim() ? 'bg-emerald-500' : 'bg-amber-400'
                        }`}
                      />
                      <span>{s.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStudent(s.id)}
                      title="Eliminar del historial"
                      className="ml-0.5 rounded p-0.5 text-slate-400 opacity-60 hover:bg-rose-100 hover:text-rose-600 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <DocenteWorkspace
          student={selectedStudent}
          settings={settings}
          onUpdateStudent={handleUpdateStudent}
        />
      </main>

      {exportModalOpen && (
        <ExportModal
          students={savedHistory}
          selectedStudent={selectedStudent.name.trim() ? selectedStudent : null}
          settings={settings}
          onClose={() => setExportModalOpen(false)}
          onRestoreBackup={handleRestoreBackup}
        />
      )}

      {aiModalOpen && (
        <AiSettingsModal
          aiSettings={settings.ai}
          onSave={(nextAi) =>
            setSettings((prev) => ({ ...prev, ai: nextAi }))
          }
          onClose={() => setAiModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
