import { accountForEmployee, canAccessPage, demoAccounts, employeeForId, workspaceForRole } from './workspaces.js';

// The educational build defaults to demo mode. Disable it before connecting a real identity provider.
export const DEMO_MODE = import.meta.env?.VITE_MENTORUP_DEMO_MODE !== 'false';
export const SESSION_KEY = 'mentorup-demo-session-v1';
export const DEMO_PASSWORD = 'MentorUpDemo!';

// Replace this adapter with the bank's approved identity provider. Browser storage
// and client-side checks provide no security boundary for real employee data.
export function validateSession(value) {
  if (!DEMO_MODE || !value || typeof value !== 'object') return null;
  const account = accountForEmployee(value.employeeId);
  if (!account || !employeeForId(account.employeeId) || !account.roles.includes(value.role) || !workspaceForRole(value.role)) return null;
  return { employeeId: account.employeeId, role: value.role };
}
export function restoreSession(storage) {
  try { return validateSession(JSON.parse(storage.getItem(SESSION_KEY) || 'null')); } catch { return null; }
}
export function persistSession(session, storage) {
  const valid = validateSession(session);
  if (!valid) return false;
  try { storage.setItem(SESSION_KEY, JSON.stringify(valid)); return true; } catch { return false; }
}
export function signInDemo(employeeId) {
  const account = accountForEmployee(employeeId);
  return account ? validateSession({ employeeId, role: account.defaultRole }) : null;
}
export function signInCredentials(username, password) {
  const account = demoAccounts.find(item => item.username === username.trim().toLowerCase());
  return account && password === DEMO_PASSWORD ? signInDemo(account.employeeId) : null;
}
export function activateRole(session, role) {
  const valid = validateSession(session);
  return valid ? validateSession({ employeeId: valid.employeeId, role }) : null;
}
export function signOut(storage) {
  try { storage.removeItem(SESSION_KEY); } catch { /* Storage may be disabled. */ }
}
export function permittedPage(session, page) {
  const valid = validateSession(session);
  return !!valid && canAccessPage(workspaceForRole(valid.role), page);
}
