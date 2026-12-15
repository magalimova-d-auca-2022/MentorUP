import { validateSession } from './auth.js';

const KEY = 'mentorup-demo-preferences-v1';
export function readPreferences(session, storage) {
  const valid = validateSession(session);
  if (!valid) return {};
  try { return JSON.parse(storage.getItem(KEY) || '{}')[valid.employeeId] || {}; } catch { return {}; }
}
export function saveLanguagePreference(session, language, storage) {
  const valid = validateSession(session);
  if (!valid || !['ru', 'en'].includes(language)) return false;
  try {
    const all = JSON.parse(storage.getItem(KEY) || '{}');
    storage.setItem(KEY, JSON.stringify({ ...all, [valid.employeeId]: { ...all[valid.employeeId], language } }));
    return true;
  } catch { return false; }
}
