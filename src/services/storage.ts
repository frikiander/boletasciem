import type { AppBackup, AppSettings, Student } from '../types';

const DB_NAME = 'boletaspro_edtech_db';
const DB_VERSION = 1;
const STORE_NAME = 'workspace_state';
const STATE_KEY = 'current_state';
const LS_FALLBACK_KEY = 'boletaspro_state_v1';

export interface PersistedState {
  settings: AppSettings;
  students: Student[];
  savedAt: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveWorkspaceState(state: PersistedState): Promise<void> {
  // 1. Synchronous localStorage mirror for instant boot & extra redundancy
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors on localStorage; IndexedDB handles larger payloads
  }

  // 2. Robust IndexedDB persistence
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback already written to localStorage
  }
}

export async function loadWorkspaceState(): Promise<PersistedState | null> {
  // Try IndexedDB first
  try {
    const db = await openDB();
    const result = await new Promise<PersistedState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PersistedState | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result && Array.isArray(result.students)) {
      return result;
    }
  } catch {
    // Fall through to localStorage
  }

  // Fallback to localStorage
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.students)) {
        return parsed;
      }
    }
  } catch {
    // Ignore parse errors
  }

  return null;
}

export function loadWorkspaceStateSync(): PersistedState | null {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.students)) {
        return parsed;
      }
    }
  } catch {
    // Ignore
  }
  return null;
}

export function buildBackupPayload(settings: AppSettings, students: Student[]): AppBackup {
  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings,
    students,
  };
}

export function parseBackupPayload(jsonText: string): AppBackup {
  const parsed = JSON.parse(jsonText) as Partial<AppBackup>;
  if (!parsed || !Array.isArray(parsed.students) || !parsed.settings) {
    throw new Error('El archivo de respaldo JSON no tiene el formato esperado de BoletasPro.');
  }
  return parsed as AppBackup;
}
