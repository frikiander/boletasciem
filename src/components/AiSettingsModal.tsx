import {
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_AI_SETTINGS,
  testGeminiConnection,
} from '../services/aiGenerator';
import type { AiSettings, GeminiModel } from '../types';

interface AiSettingsModalProps {
  aiSettings: AiSettings | undefined;
  onSave: (next: AiSettings) => void;
  onClose: () => void;
}

export function AiSettingsModal({
  aiSettings,
  onSave,
  onClose,
}: AiSettingsModalProps) {
  const [draft, setDraft] = useState<AiSettings>(
    aiSettings || DEFAULT_AI_SETTINGS
  );
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testGeminiConnection(draft);
    setTestResult(res);
    setTesting(false);
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Modo IA con Gemini (Opcional)
              </h2>
              <p className="text-xs text-slate-500">
                Con respaldo automático al motor local si falla la red o no hay clave.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Toggle switch */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5">
            <div>
              <p className="text-xs font-bold text-slate-900">
                Activar redacción avanzada con Google Gemini
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Genera redacciones aún más humanas y variadas. Si ocurre cualquier error, usa automáticamente el motor local sin interrupciones.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.useGemini}
              onClick={() =>
                setDraft((prev) => ({ ...prev, useGemini: !prev.useGemini }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                draft.useGemini ? 'bg-indigo-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                  draft.useGemini ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Model selector */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Modelo de Gemini
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'gemini-2.5-flash',
                    title: 'Gemini 2.5 Flash',
                    desc: 'Recomendado · Máxima calidad de redacción',
                  },
                  {
                    id: 'gemini-2.5-flash-lite',
                    title: 'Gemini 2.5 Flash-Lite',
                    desc: 'Ultrarrápido y muy económico',
                  },
                ] as Array<{ id: GeminiModel; title: string; desc: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, model: m.id }))}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    draft.model === m.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold">{m.title}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* API Key input (optional for local testing) */}
          <div>
            <label
              htmlFor="gemini-api-key"
              className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
            >
              <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
              API Key de Gemini (solo si usas la app en local)
            </label>
            <input
              id="gemini-api-key"
              type="password"
              value={draft.apiKey}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, apiKey: e.target.value }))
              }
              placeholder="AIzaSy... (déjalo vacío si configuraste GEMINI_API_KEY en Vercel)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
            />
            <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>
                Cuando hostees en <strong>Vercel</strong>, solo agrega la variable de entorno{' '}
                <code className="rounded bg-slate-200/70 px-1 font-mono text-[10px]">
                  GEMINI_API_KEY
                </code>{' '}
                y la plataforma usará automáticamente el endpoint seguro{' '}
                <code className="rounded bg-slate-200/70 px-1 font-mono text-[10px]">
                  /api/generate-comment
                </code>{' '}
                sin que ninguna docente tenga que ingresar clave.
              </span>
            </div>
          </div>

          {/* Test Connection */}
          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                testResult.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={testing}
              onClick={handleTest}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {testing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              )}
              Probar conexión
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Guardar ajustes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
