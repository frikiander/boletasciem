import {
  CheckCircle2,
  Cloud,
  Download,
  GraduationCap,
  Plus,
  Sparkles,
} from 'lucide-react';
import { LAPSOS } from '../data/pedagogicalCatalog';
import type { AppSettings, Lapso } from '../types';

interface TopBarProps {
  settings: AppSettings;
  saveStatusText: string;
  isSaving: boolean;
  onChangeLapso: (lapso: Lapso) => void;
  onNewStudent: () => void;
  onOpenAiSettings: () => void;
  onOpenExport: () => void;
}

export function TopBar({
  settings,
  saveStatusText,
  isSaving,
  onChangeLapso,
  onNewStudent,
  onOpenAiSettings,
  onOpenExport,
}: TopBarProps) {
  const geminiActive = Boolean(settings.ai?.useGemini);
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-base font-bold tracking-tight text-slate-900">
                BoletasPro
              </h1>
              <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 sm:inline-block">
                Docente Guía
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Generador Rápido de Comentarios de Boletas
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <select
            aria-label="Lapso escolar"
            value={settings.activeLapso}
            onChange={(e) => onChangeLapso(e.target.value as Lapso)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            {LAPSOS.map((lapso) => (
              <option key={lapso} value={lapso}>
                {lapso}
              </option>
            ))}
          </select>

          <div
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500 md:flex"
            title="Auto-guardado local automático"
          >
            {isSaving ? (
              <Cloud className="h-3.5 w-3.5 animate-pulse text-indigo-500" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            )}
            <span>{saveStatusText}</span>
          </div>

          <button
            type="button"
            onClick={onOpenAiSettings}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              geminiActive
                ? 'border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
            }`}
            title="Configurar Modo IA Gemini con respaldo automático local"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{geminiActive ? 'IA: Gemini' : 'IA: Local'}</span>
          </button>

          <button
            type="button"
            onClick={onNewStudent}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nuevo estudiante</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Exportar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
